import crypto from 'node:crypto';
import {
  adminAuth,
  adminDb,
  firebaseAdminConfigError,
  firebaseAdminEnv,
  isFirebaseAdminConfigured,
} from './firebaseAdmin';
import {
  INITIAL_CARELINK_DEVICES,
  INITIAL_DEVICE_TELEMETRY,
  INITIAL_EMERGENCY_EVENTS,
  INITIAL_PATIENTS,
  findPatientByAadhaarOrMobile,
} from './mockDatabase';
import {
  ApprovedDeviceConfig,
  CareLinkDevice,
  DeviceAuthLog,
  DeviceCommand,
  DeviceTelemetry,
  EmergencyEvent,
  EventLifecycleStatus,
  ParentDeviceType,
  PatientProfile,
  RevocableQrTokenMeta,
} from './types';

function assertPersistentBackendReady(): void {
  if (
    !isFirebaseAdminConfigured &&
    (firebaseAdminEnv === 'production' ||
      firebaseAdminEnv === 'staging' ||
      process.env.VERCEL_ENV === 'production')
  ) {
    throw new Error(
      firebaseAdminConfigError ||
        `Service misconfiguration: Persistent Firebase Admin backend is required in ${firebaseAdminEnv}.`
    );
  }
}

export interface StoredDeviceCredential {
  deviceId: string;
  credentialHash: string;
  tokenPrefix: string;
  status: 'ACTIVE' | 'ROTATED' | 'REVOKED';
  issuedAt: string;
  rotatedAt?: string;
  revokedAt?: string;
  issuedByUid: string;
}

interface StoredQrToken {
  tokenHash: string;
  tokenPrefix: string;
  patientId: string;
  status: 'ACTIVE' | 'REVOKED';
  createdAt: string;
  revokedAt?: string;
}

interface RuntimeServerStore {
  devices: Map<string, CareLinkDevice>;
  credentials: Map<string, StoredDeviceCredential>;
  telemetry: DeviceTelemetry[];
  events: EmergencyEvent[];
  eventKeys: Set<string>;
  commands: DeviceCommand[];
  authLogs: DeviceAuthLog[];
  qrTokens: Map<string, StoredQrToken>;
  rateLimits: Map<string, number>;
}

const DEFAULT_CONFIG: ApprovedDeviceConfig = {
  configurationVersion: 1,
  fallThresholdG: 2.45,
  immobilityMs: 2000,
  telemetryIntervalMs: 3000,
  sosHoldMs: 500,
  buzzerEnabled: true,
  hrMinBpm: 45,
  hrMaxBpm: 150,
  spo2MinPercent: 90,
  updatedAt: '2026-10-31T00:00:00.000Z',
};

function getDevicePepper(): string {
  const raw = (process.env.DEVICE_TOKEN_PEPPER || '').trim();
  if (raw.length >= 16) return raw;
  if (firebaseAdminEnv === 'development' && process.env.VERCEL_ENV !== 'production') {
    return raw || 'medisync-carelink-dev-server-pepper-v2';
  }
  throw new Error(
    'CONFIGURATION ERROR: DEVICE_TOKEN_PEPPER (>= 16 chars) is required in staging/production.'
  );
}

function getQrPepper(): string {
  const raw = (process.env.QR_TOKEN_PEPPER || '').trim();
  if (raw.length >= 16) return raw;
  if (firebaseAdminEnv === 'development' && process.env.VERCEL_ENV !== 'production') {
    return raw || process.env.DEVICE_TOKEN_PEPPER?.trim() || 'medisync-carelink-dev-server-pepper-v2';
  }
  throw new Error(
    'CONFIGURATION ERROR: QR_TOKEN_PEPPER (>= 16 chars) is required in staging/production.'
  );
}

export function hashDeviceSecret(rawSecret: string): string {
  return crypto.createHmac('sha256', getDevicePepper()).update(rawSecret).digest('hex');
}

export function hashQrSecret(rawToken: string): string {
  return crypto.createHmac('sha256', getQrPepper()).update(rawToken).digest('hex');
}

export function generateRawDeviceSecret(): string {
  return `clk_${crypto.randomBytes(24).toString('base64url')}`;
}

export function generateRawQrToken(): string {
  return `qr_${crypto.randomBytes(20).toString('base64url')}`;
}

function timingSafeHexMatch(hexA: string, hexB: string): boolean {
  try {
    const a = Buffer.from(hexA, 'hex');
    const b = Buffer.from(hexB, 'hex');
    return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

declare global {
  var __medisyncServerStore: RuntimeServerStore | undefined;
}

function initStore(): RuntimeServerStore {
  if (globalThis.__medisyncServerStore) {
    return globalThis.__medisyncServerStore;
  }

  const devices = new Map<string, CareLinkDevice>();
  for (const dev of INITIAL_CARELINK_DEVICES) {
    devices.set(dev.id.toUpperCase(), {
      ...dev,
      registrationStatus: 'ACTIVE',
      connectionStatus: dev.status === 'OFFLINE' ? 'OFFLINE' : 'ONLINE',
      lastSeen: dev.lastHeartbeat,
      credentialPrefix: 'unprovisioned',
      configurationVersion: 1,
      approvedConfig: { ...DEFAULT_CONFIG },
      hardwareSpecs: {
        mcu: 'Espressif ESP32-WROOM-32D',
        pulseOximeter: dev.hardwareSpecs?.pulseOximeter || 'Maxim MAX30102 Optical PPG',
        motionSensor: dev.hardwareSpecs?.motionSensor || 'InvenSense MPU6050 6-Axis IMU',
        display: dev.hardwareSpecs?.display || '0.96" SSD1306 OLED (128x64 I2C)',
        battery: '3.7V 320mAh Li-Po (Prototype CAD Spec)',
        charging: 'USB-C Li-Po Charging Board',
        hasPhysicalSos: dev.hardwareSpecs?.hasPhysicalSos ?? true,
        hasBuzzer: dev.hardwareSpecs?.hasBuzzer ?? true,
      },
    });
  }

  const store: RuntimeServerStore = {
    devices,
    credentials: new Map<string, StoredDeviceCredential>(),
    telemetry: INITIAL_DEVICE_TELEMETRY.map((t) => ({
      ...t,
      source: 'MAX30102',
      qualityStatus: 'valid',
      simulationStatus: 'SIMULATED',
    })),
    events: INITIAL_EMERGENCY_EVENTS.map((e) => ({
      ...e,
      simulationStatus: 'SIMULATED',
      stateHistory: [
        {
          status: e.status as EventLifecycleStatus,
          timestamp: e.timestamp,
          actor: 'Initial Seed Record',
          note: 'Historical demo emergency incident',
        },
      ],
    })),
    eventKeys: new Set<string>(INITIAL_EMERGENCY_EVENTS.map((e) => e.id)),
    commands: [],
    authLogs: [],
    qrTokens: new Map<string, StoredQrToken>(),
    rateLimits: new Map<string, number>(),
  };

  globalThis.__medisyncServerStore = store;
  return store;
}

export function getStore(): RuntimeServerStore {
  return initStore();
}

export async function recordDeviceAuthLog(entry: Omit<DeviceAuthLog, 'id' | 'timestamp'>): Promise<DeviceAuthLog> {
  const store = getStore();
  const full: DeviceAuthLog = {
    id: `auth-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  store.authLogs.unshift(full);
  if (store.authLogs.length > 200) store.authLogs.pop();

  if (isFirebaseAdminConfigured && adminDb) {
    try {
      await adminDb.collection('deviceAuthLogs').doc(full.id).set(full);
    } catch (err) {
      console.warn('[MediSync] Failed writing auth log to Firestore:', err);
    }
  }
  return full;
}

async function loadDeviceFromBackend(deviceId: string): Promise<CareLinkDevice | null> {
  const id = deviceId.trim().toUpperCase();
  const store = getStore();

  // Always read authoritative Firestore state FIRST when Admin SDK / Emulator is configured
  if (isFirebaseAdminConfigured && adminDb) {
    try {
      const snap = await adminDb.collection('devices').doc(id).get();
      if (snap.exists) {
        const data = snap.data() as CareLinkDevice;
        store.devices.set(id, data);
        return data;
      }
    } catch (err) {
      console.warn('[MediSync] Failed loading device from Firestore:', err);
    }
  }

  return store.devices.get(id) || null;
}

async function loadCredentialFromBackend(deviceId: string): Promise<StoredDeviceCredential | null> {
  const id = deviceId.trim().toUpperCase();
  const store = getStore();

  // Always check authoritative Firestore keystore FIRST so revocations take immediate effect
  if (isFirebaseAdminConfigured && adminDb) {
    try {
      const snap = await adminDb.collection('deviceCredentials').doc(id).get();
      if (snap.exists) {
        const data = snap.data() as StoredDeviceCredential;
        store.credentials.set(id, data);
        return data;
      }
    } catch (err) {
      console.warn('[MediSync] Failed loading device credential from Firestore:', err);
    }
  }

  return store.credentials.get(id) || null;
}

export async function persistDeviceToBackend(device: CareLinkDevice): Promise<void> {
  const store = getStore();
  const id = device.id.trim().toUpperCase();
  store.devices.set(id, device);

  if (isFirebaseAdminConfigured && adminDb) {
    try {
      await adminDb.collection('devices').doc(id).set(device, { merge: true });
    } catch (err) {
      console.warn('[MediSync] Failed persisting device to Firestore:', err);
    }
  }
}

export async function persistCredentialToBackend(cred: StoredDeviceCredential): Promise<void> {
  const store = getStore();
  const id = cred.deviceId.trim().toUpperCase();
  store.credentials.set(id, cred);

  if (isFirebaseAdminConfigured && adminDb) {
    try {
      await adminDb.collection('deviceCredentials').doc(id).set(cred, { merge: true });
    } catch (err) {
      console.warn('[MediSync] Failed persisting credential to Firestore:', err);
    }
  }
}

export interface SessionActor {
  uid: string;
  role: 'ADMIN' | 'DOCTOR' | 'HOSPITAL' | 'CAREGIVER' | 'PATIENT' | 'CAMP_WORKER' | 'PARENT_DEVICE' | 'EMERGENCY_AGENT';
  email?: string;
  verified?: boolean;
  orgId?: string;
}

/**
 * Shared Firebase Admin SDK patient authorization helper (server-side counterpart to firestore.rules).
 */
export async function canActorAccessPatient(
  patientId: string,
  actor: SessionActor | null,
  options?: { requireCaregiverVitalScope?: boolean }
): Promise<{ exists: boolean; allowed: boolean; patientData?: Record<string, unknown> }> {
  if (!actor || !adminDb) return { exists: false, allowed: false };
  const cleanId = patientId.replace('#', '').trim().toUpperCase();
  const patSnap = await adminDb.collection('patients').doc(cleanId).get();
  if (!patSnap.exists) return { exists: false, allowed: false };

  const patData = patSnap.data() as Record<string, unknown>;
  if (actor.role === 'ADMIN') {
    return { exists: true, allowed: true, patientData: patData };
  }

  const guardians = Array.isArray(patData.guardianUids) ? (patData.guardianUids as string[]) : [];
  if (patData.ownerUid === actor.uid || guardians.includes(actor.uid)) {
    return { exists: true, allowed: true, patientData: patData };
  }

  if (actor.role === 'DOCTOR' || actor.role === 'HOSPITAL') {
    if (!actor.verified) return { exists: true, allowed: false, patientData: patData };
    const dSnap = await adminDb.collection('doctorAssignments').doc(`${cleanId}_${actor.uid}`).get();
    if (dSnap.exists && dSnap.data()?.status === 'ACTIVE') {
      return { exists: true, allowed: true, patientData: patData };
    }
    if (actor.role === 'HOSPITAL' && actor.orgId) {
      const hSnap = await adminDb
        .collection('hospitalAssignments')
        .doc(`${cleanId}_${actor.orgId}`)
        .get();
      if (hSnap.exists && hSnap.data()?.status === 'ACTIVE') {
        return { exists: true, allowed: true, patientData: patData };
      }
    }
  }

  if (actor.role === 'CAREGIVER') {
    const cgSnap = await adminDb
      .collection('patients')
      .doc(cleanId)
      .collection('authorizedCaregivers')
      .doc(actor.uid)
      .get();
    const cg = cgSnap.data() as
      | { status?: string; activeHandheldIds?: string[]; permissions?: { viewVitals?: boolean } }
      | undefined;
    const isActive =
      cgSnap.exists &&
      cg?.status === 'ACTIVE' &&
      Array.isArray(cg?.activeHandheldIds) &&
      cg.activeHandheldIds.length > 0;
    if (isActive) {
      if (options?.requireCaregiverVitalScope && cg?.permissions?.viewVitals === false) {
        return { exists: true, allowed: false, patientData: patData };
      }
      return { exists: true, allowed: true, patientData: patData };
    }
  }

  return { exists: true, allowed: false, patientData: patData };
}

/**
 * Validates either a Firebase Admin verified ID token (when Admin SDK / Emulator is active)
 * or explicit authenticated dashboard headers strictly in non-production local dev fallback.
 */
export async function authenticateDashboardUser(req: Request): Promise<SessionActor | null> {
  assertPersistentBackendReady();
  const authHeader = req.headers.get('authorization') || '';
  if (isFirebaseAdminConfigured && adminAuth && authHeader.startsWith('Bearer ')) {
    const idToken = authHeader.slice(7).trim();
    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      // Privileged authority strictly uses server-signed Custom Claims — NEVER trusts arbitrary user doc role writes
      const claimRole = decoded.role as SessionActor['role'] | undefined;
      return {
        uid: decoded.uid,
        role: claimRole || 'PATIENT',
        email: decoded.email,
        verified: decoded.verified === true,
        orgId: typeof decoded.orgId === 'string' ? decoded.orgId : undefined,
      };
    } catch {
      return null;
    }
  }

  // Fallback ONLY for local development mode (blocked whenever Admin/Emulator, staging, or production is active)
  if (
    firebaseAdminEnv === 'development' &&
    !isFirebaseAdminConfigured &&
    process.env.VERCEL_ENV !== 'production'
  ) {
    const headerUid = req.headers.get('x-medisync-uid');
    const headerRole = req.headers.get('x-medisync-role') as SessionActor['role'] | null;
    if (
      headerUid &&
      headerRole &&
      ['ADMIN', 'DOCTOR', 'HOSPITAL', 'CAREGIVER', 'PATIENT', 'CAMP_WORKER'].includes(headerRole)
    ) {
      return { uid: headerUid, role: headerRole, verified: true };
    }
  }

  return null;
}

export async function provisionDeviceCredential(params: {
  deviceId: string;
  patientId: string;
  deviceType?: ParentDeviceType;
  macAddress?: string;
  firmwareVersion?: string;
  platform?: 'android' | 'ios' | 'web';
  installationId?: string;
  appVersion?: string;
  pairedBy: string;
  issuedByUid: string;
}): Promise<{ device: CareLinkDevice; rawToken: string }> {
  assertPersistentBackendReady();
  const id = params.deviceId.trim().toUpperCase();
  const cleanPatientId = params.patientId.trim();
  const deviceType: ParentDeviceType = params.deviceType || 'ESP32_HARDWARE';
  const now = new Date().toISOString();
  const rawToken =
    deviceType === 'SMARTPHONE_VIRTUAL'
      ? `clv_${crypto.randomBytes(24).toString('base64url')}`
      : generateRawDeviceSecret();
  const tokenHash = hashDeviceSecret(rawToken);
  const tokenPrefix = rawToken.slice(0, 12);

  const existing = await loadDeviceFromBackend(id);
  if (existing && existing.registrationStatus !== 'REVOKED') {
    const dupErr = new Error(
      `Device ID "${id}" is already registered in the database. Duplicate device IDs are not permitted.`
    ) as Error & { statusCode?: number };
    dupErr.statusCode = 409;
    throw dupErr;
  }

  const device: CareLinkDevice = {
    id,
    patientId: cleanPatientId,
    deviceType,
    deviceModel:
      existing?.deviceModel ||
      (deviceType === 'SMARTPHONE_VIRTUAL'
        ? 'CareLink Virtual Smartphone Node'
        : 'CareLink Assist V1 (ESP32-WROOM-32D)'),
    macAddress:
      deviceType === 'SMARTPHONE_VIRTUAL'
        ? params.macAddress || existing?.macAddress || null
        : params.macAddress || existing?.macAddress || '24:6F:28:B4:9A:12',
    firmwareVersion:
      deviceType === 'SMARTPHONE_VIRTUAL'
        ? null
        : params.firmwareVersion || existing?.firmwareVersion || 'v2.5.0-carelink',
    platform: deviceType === 'SMARTPHONE_VIRTUAL' ? params.platform || 'android' : null,
    installationId:
      deviceType === 'SMARTPHONE_VIRTUAL' ? params.installationId || existing?.installationId || null : null,
    appVersion:
      deviceType === 'SMARTPHONE_VIRTUAL' ? params.appVersion || existing?.appVersion || '1.0.0' : null,
    batteryLevel: existing?.batteryLevel ?? 100,
    isCharging: existing?.isCharging ?? false,
    status: 'OFFLINE',
    registrationStatus: 'ACTIVE',
    connectionStatus: 'OFFLINE',
    lastHeartbeat: existing?.lastHeartbeat || now,
    lastSeen: existing?.lastSeen || now,
    registeredAt: existing?.registeredAt || now,
    pairedBy: params.pairedBy,
    credentialPrefix: tokenPrefix,
    configurationVersion: (existing?.configurationVersion ?? 0) + 1,
    approvedConfig: existing?.approvedConfig || { ...DEFAULT_CONFIG, updatedAt: now },
    hardwareSpecs:
      deviceType === 'SMARTPHONE_VIRTUAL'
        ? undefined
        : existing?.hardwareSpecs || {
            mcu: 'Espressif ESP32-WROOM-32D (Wi-Fi + BLE)',
            pulseOximeter: 'Maxim MAX30102 Optical PPG',
            motionSensor: 'InvenSense MPU6050 6-Axis IMU',
            display: '0.96" SSD1306 OLED (128x64 I2C)',
            battery: '3.7V 320mAh Li-Po (Prototype CAD Spec)',
            charging: 'USB-C Li-Po Charging Board',
            hasPhysicalSos: true,
            hasBuzzer: true,
          },
  };

  const cred: StoredDeviceCredential = {
    deviceId: id,
    credentialHash: tokenHash,
    tokenPrefix,
    status: 'ACTIVE',
    issuedAt: now,
    issuedByUid: params.issuedByUid,
  };

  await persistDeviceToBackend(device);
  await persistCredentialToBackend(cred);
  await recordDeviceAuthLog({
    deviceId: id,
    endpoint: '/api/devices/register',
    outcome: 'CREDENTIAL_PROVISIONED',
    reason: `Credential provisioned (${tokenPrefix}...) linked to ${cleanPatientId}`,
  });

  return { device, rawToken };
}

/**
 * Idempotent, transactional provisioning for SMARTPHONE_VIRTUAL CareLink devices.
 * Deduplicates by (platform + installationId) so repeated app launches, retries,
 * or concurrent calls never create duplicate device records.
 */
export async function provisionSmartphoneVirtualDevice(params: {
  patientId: string;
  installationId: string;
  platform?: 'android' | 'ios' | 'web';
  appVersion?: string;
  pairedBy: string;
  issuedByUid: string;
}): Promise<{ device: CareLinkDevice; rawToken: string | null; reused: boolean }> {
  assertPersistentBackendReady();
  const cleanPatientId = params.patientId.trim();
  const cleanInstallationId = params.installationId.trim();
  const platform = params.platform || 'android';
  const now = new Date().toISOString();
  const installationKey = `${platform}:${cleanInstallationId}`;
  const installationDocId = crypto
    .createHash('sha256')
    .update(installationKey)
    .digest('hex');

  if (adminDb) {
    const indexRef = adminDb.collection('deviceInstallations').doc(installationDocId);
    const result = await adminDb.runTransaction(async (tx) => {
      const indexSnap = await tx.get(indexRef);
      if (indexSnap.exists) {
        const mappedDeviceId = String(indexSnap.data()?.deviceId || '');
        if (mappedDeviceId) {
          const devRef = adminDb!.collection('devices').doc(mappedDeviceId);
          const devSnap = await tx.get(devRef);
          if (devSnap.exists) {
            const existing = devSnap.data() as CareLinkDevice;
            if (existing.registrationStatus === 'REVOKED') {
              const err = new Error(
                'This smartphone installation has been revoked. Explicit reactivation or replacement is required.'
              ) as Error & { statusCode?: number };
              err.statusCode = 403;
              throw err;
            }
            if (existing.patientId !== cleanPatientId) {
              const err = new Error(
                'This phone installation is already linked to another patient. Explicit ownership transfer is required.'
              ) as Error & { statusCode?: number };
              err.statusCode = 409;
              throw err;
            }
            return { device: existing, rawToken: null, reused: true };
          }
        }
      }

      const shortHash = crypto
        .createHash('sha256')
        .update(installationKey)
        .digest('hex')
        .slice(0, 16)
        .toUpperCase();
      const deviceId = `CL-PHONE-${shortHash}`;
      const destDevRef = adminDb!.collection('devices').doc(deviceId);
      const destDevSnap = await tx.get(destDevRef);
      if (destDevSnap.exists && destDevSnap.data()?.patientId !== cleanPatientId) {
        const err = new Error(
          'Device ID collision detected with another patient.'
        ) as Error & { statusCode?: number };
        err.statusCode = 409;
        throw err;
      }
      const rawToken = `clv_${crypto.randomBytes(24).toString('base64url')}`;
      const tokenHash = hashDeviceSecret(rawToken);
      const tokenPrefix = rawToken.slice(0, 12);

      const device: CareLinkDevice = {
        id: deviceId,
        patientId: cleanPatientId,
        deviceType: 'SMARTPHONE_VIRTUAL',
        deviceModel: 'CareLink Virtual Smartphone Node',
        macAddress: null,
        firmwareVersion: null,
        platform,
        installationId: cleanInstallationId,
        appVersion: params.appVersion || '1.0.0',
        batteryLevel: 100,
        isCharging: false,
        status: 'OFFLINE',
        registrationStatus: 'ACTIVE',
        connectionStatus: 'OFFLINE',
        lastHeartbeat: now,
        lastSeen: now,
        registeredAt: now,
        pairedBy: params.pairedBy,
        credentialPrefix: tokenPrefix,
        configurationVersion: 1,
        approvedConfig: { ...DEFAULT_CONFIG, updatedAt: now },
      };

      const cred: StoredDeviceCredential = {
        deviceId,
        credentialHash: tokenHash,
        tokenPrefix,
        status: 'ACTIVE',
        issuedAt: now,
        issuedByUid: params.issuedByUid,
      };

      tx.set(adminDb!.collection('devices').doc(deviceId), device);
      tx.set(adminDb!.collection('deviceCredentials').doc(deviceId), cred);
      tx.set(indexRef, {
        deviceId,
        patientId: cleanPatientId,
        platform,
        installationId: cleanInstallationId,
        updatedAt: now,
      });

      return { device, rawToken, reused: false };
    });

    await recordDeviceAuthLog({
      deviceId: result.device.id,
      endpoint: '/api/devices/smartphone/provision',
      outcome: result.reused ? 'SUCCESS' : 'CREDENTIAL_PROVISIONED',
      reason: result.reused
        ? `Reused existing SMARTPHONE_VIRTUAL device for ${cleanPatientId}`
        : `Provisioned SMARTPHONE_VIRTUAL device (${result.device.credentialPrefix}...) for ${cleanPatientId}`,
    });

    return result;
  }

  // Fallback for local/non-admin environments
  const shortHash = crypto
    .createHash('sha256')
    .update(installationKey)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
  const deviceId = `CL-PHONE-${shortHash}`;
  const existing = await loadDeviceFromBackend(deviceId);
  if (existing) {
    if (existing.registrationStatus === 'REVOKED') {
      const err = new Error('Device revoked') as Error & { statusCode?: number };
      err.statusCode = 403;
      throw err;
    }
    if (existing.patientId !== cleanPatientId) {
      const err = new Error('Installation belongs to another patient') as Error & { statusCode?: number };
      err.statusCode = 409;
      throw err;
    }
    return { device: existing, rawToken: null, reused: true };
  }

  const provisioned = await provisionDeviceCredential({
    deviceId,
    patientId: cleanPatientId,
    deviceType: 'SMARTPHONE_VIRTUAL',
    platform,
    installationId: cleanInstallationId,
    appVersion: params.appVersion,
    pairedBy: params.pairedBy,
    issuedByUid: params.issuedByUid,
  });
  return { device: provisioned.device, rawToken: provisioned.rawToken, reused: false };
}

export async function rotateDeviceCredential(deviceId: string, actorUid: string): Promise<{ device: CareLinkDevice; rawToken: string } | null> {
  const id = deviceId.trim().toUpperCase();
  const device = await loadDeviceFromBackend(id);
  if (!device) return null;

  const now = new Date().toISOString();
  const rawToken = generateRawDeviceSecret();
  const tokenHash = hashDeviceSecret(rawToken);
  const tokenPrefix = rawToken.slice(0, 12);

  device.registrationStatus = 'ACTIVE';
  device.credentialPrefix = tokenPrefix;
  device.configurationVersion = (device.configurationVersion ?? 1) + 1;

  const cred: StoredDeviceCredential = {
    deviceId: id,
    credentialHash: tokenHash,
    tokenPrefix,
    status: 'ACTIVE',
    issuedAt: now,
    rotatedAt: now,
    issuedByUid: actorUid,
  };

  await persistDeviceToBackend(device);
  await persistCredentialToBackend(cred);
  await recordDeviceAuthLog({
    deviceId: id,
    endpoint: '/api/devices/credentials/rotate',
    outcome: 'CREDENTIAL_ROTATED',
    reason: `Credential rotated to ${tokenPrefix}... by ${actorUid}`,
  });

  return { device, rawToken };
}


export async function revokeDeviceCredential(deviceId: string, actorUid: string): Promise<CareLinkDevice | null> {
  const id = deviceId.trim().toUpperCase();
  const device = await loadDeviceFromBackend(id);
  if (!device) return null;

  const now = new Date().toISOString();
  device.registrationStatus = 'REVOKED';
  device.status = 'OFFLINE';
  device.connectionStatus = 'OFFLINE';

  const existingCred = await loadCredentialFromBackend(id);
  const revokedCred: StoredDeviceCredential = {
    deviceId: id,
    credentialHash: existingCred?.credentialHash || 'REVOKED',
    tokenPrefix: existingCred?.tokenPrefix || device.credentialPrefix || 'REVOKED',
    status: 'REVOKED',
    issuedAt: existingCred?.issuedAt || now,
    revokedAt: now,
    issuedByUid: actorUid,
  };

  await persistDeviceToBackend(device);
  await persistCredentialToBackend(revokedCred);
  await recordDeviceAuthLog({
    deviceId: id,
    endpoint: '/api/devices/credentials/revoke',
    outcome: 'REVOKED',
    reason: `Credential revoked by ${actorUid}; hardware requests locked out`,
  });

  return device;
}

export type DeviceAuthResult =
  | { ok: true; device: CareLinkDevice; credential: StoredDeviceCredential }
  | { ok: false; status: number; error: string };

/**
 * Per-device Bearer authentication for ESP32 endpoints.
 * Resolves hash from Firestore/keystore, rejects REVOKED / DEACTIVATED devices,
 * enforces per-device & patient isolation, and logs every failure.
 */
export async function authenticateDeviceBearer(
  req: Request,
  options: {
    claimedDeviceId?: string;
    claimedPatientId?: string;
    endpoint: string;
    rateLimitMs?: number;
  }
): Promise<DeviceAuthResult> {
  const authHeader = req.headers.get('authorization') || '';
  const queryDeviceId = new URL(req.url).searchParams.get('deviceId');
  const rawDeviceId = (options.claimedDeviceId || queryDeviceId || req.headers.get('x-device-id') || '').trim().toUpperCase();

  if (!authHeader.startsWith('Bearer ')) {
    await recordDeviceAuthLog({
      deviceId: rawDeviceId || 'UNKNOWN',
      endpoint: options.endpoint,
      outcome: 'INVALID_TOKEN',
      reason: 'Missing Authorization: Bearer DEVICE_ACCESS_TOKEN header',
    });
    return {
      ok: false,
      status: 401,
      error: 'Unauthorized: Authorization: Bearer <DEVICE_ACCESS_TOKEN> header is required.',
    };
  }

  const rawToken = authHeader.slice(7).trim();
  if (!rawToken || rawToken.length < 16) {
    await recordDeviceAuthLog({
      deviceId: rawDeviceId || 'UNKNOWN',
      endpoint: options.endpoint,
      outcome: 'INVALID_TOKEN',
      reason: 'Malformed or short Bearer token',
    });
    return { ok: false, status: 401, error: 'Unauthorized: Invalid device credential format.' };
  }

  const candidateHash = hashDeviceSecret(rawToken);
  const store = getStore();

  let matchedCred: StoredDeviceCredential | null = null;
  if (rawDeviceId) {
    matchedCred = await loadCredentialFromBackend(rawDeviceId);
    if (matchedCred && !timingSafeHexMatch(candidateHash, matchedCred.credentialHash)) {
      matchedCred = null;
    }
  }
  // If unclaimed or claimed deviceId did not match, check hash across keystore/Firestore so scope violations return 403 SCOPE_DENIED
  if (!matchedCred) {
    for (const c of store.credentials.values()) {
      if (timingSafeHexMatch(candidateHash, c.credentialHash)) {
        matchedCred = c;
        break;
      }
    }
    if (!matchedCred && isFirebaseAdminConfigured && adminDb) {
      try {
        const snap = await adminDb
          .collection('deviceCredentials')
          .where('credentialHash', '==', candidateHash)
          .limit(1)
          .get();
        if (!snap.empty) {
          matchedCred = snap.docs[0].data() as StoredDeviceCredential;
          store.credentials.set(matchedCred.deviceId.toUpperCase(), matchedCred);
        }
      } catch (err) {
        console.warn('[MediSync] Failed querying credential hash:', err);
      }
    }
  }

  if (!matchedCred) {
    await recordDeviceAuthLog({
      deviceId: rawDeviceId || 'UNKNOWN',
      endpoint: options.endpoint,
      outcome: 'INVALID_TOKEN',
      reason: 'Token hash did not match any active provisioned credential',
    });
    return { ok: false, status: 401, error: 'Unauthorized: Invalid or unprovisioned device token.' };
  }

  const device = await loadDeviceFromBackend(matchedCred.deviceId);
  if (!device) {
    return { ok: false, status: 401, error: 'Unauthorized: Associated CareLink device record missing.' };
  }

  if (matchedCred.status === 'REVOKED' || device.registrationStatus === 'REVOKED') {
    await recordDeviceAuthLog({
      deviceId: device.id,
      endpoint: options.endpoint,
      outcome: 'REVOKED',
      reason: 'Attempted API request using a REVOKED device credential',
    });
    return { ok: false, status: 403, error: 'Forbidden: This device credential has been REVOKED by an administrator.' };
  }

  if (device.registrationStatus === 'DEACTIVATED') {
    await recordDeviceAuthLog({
      deviceId: device.id,
      endpoint: options.endpoint,
      outcome: 'DEACTIVATED',
      reason: 'Attempted API request while device is DEACTIVATED',
    });
    return { ok: false, status: 403, error: 'Forbidden: Device is currently DEACTIVATED.' };
  }

  // Enforce strict per-device scope
  if (rawDeviceId && rawDeviceId !== device.id.toUpperCase()) {
    await recordDeviceAuthLog({
      deviceId: device.id,
      endpoint: options.endpoint,
      outcome: 'SCOPE_DENIED',
      reason: `Token belonging to ${device.id} attempted to access device ${rawDeviceId}`,
    });
    return { ok: false, status: 403, error: 'Forbidden: Device token scope does not match claimed deviceId.' };
  }

  // Enforce strict patient isolation
  if (
    options.claimedPatientId &&
    options.claimedPatientId.replace('#', '').trim().toUpperCase() !==
      device.patientId.replace('#', '').trim().toUpperCase()
  ) {
    await recordDeviceAuthLog({
      deviceId: device.id,
      endpoint: options.endpoint,
      outcome: 'SCOPE_DENIED',
      reason: `Device ${device.id} (bound to ${device.patientId}) attempted access for ${options.claimedPatientId}`,
    });
    return {
      ok: false,
      status: 403,
      error: 'Forbidden: Device is restricted exclusively to its associated patient profile.',
    };
  }

  // Rate limiting
  if (options.rateLimitMs && options.rateLimitMs > 0) {
    const key = `${device.id}:${options.endpoint}`;
    const last = store.rateLimits.get(key) || 0;
    const now = Date.now();
    if (now - last < options.rateLimitMs) {
      return {
        ok: false,
        status: 429,
        error: `Rate limit exceeded: Wait at least ${options.rateLimitMs}ms between ${options.endpoint} calls.`,
      };
    }
    store.rateLimits.set(key, now);
  }

  return { ok: true, device, credential: matchedCred };
}

/**
 * Automatic Medical Context Retrieval (Master README Section 10)
 * Fetches strictly emergency-relevant attributes from backend store without leaking full PHI to ESP32.
 */
export async function resolveEmergencyMedicalContext(patientId: string): Promise<EmergencyEvent['medicalContextSnapshot'] & { patientName?: string }> {
  const cleanId = patientId.replace('#', '').trim();
  let patient: PatientProfile | undefined;

  if (isFirebaseAdminConfigured && adminDb) {
    try {
      const snap = await adminDb.collection('patients').doc(cleanId).get();
      if (snap.exists) {
        patient = snap.data() as PatientProfile;
      }
    } catch {
      // fallback below
    }
  }

  if (!patient) {
    patient = findPatientByAadhaarOrMobile(cleanId) || INITIAL_PATIENTS.find((p) => p.id.replace('#', '') === cleanId);
  }

  if (!patient) {
    return {
      patientName: 'Registered CareLink Citizen',
      bloodGroup: 'Unverified',
      allergies: [],
      conditions: [],
      implants: [],
      primaryContact: 'Pending emergency contact lookup',
    };
  }

  return {
    patientName: patient.fullName,
    bloodGroup: patient.bloodGroup,
    allergies: patient.allergies.map((a) => `${a.allergen} (${a.severity})`),
    conditions: patient.existingConditions,
    implants: patient.surgeriesAndImplants,
    primaryContact: patient.emergencyContacts[0]
      ? `${patient.emergencyContacts[0].name} (${patient.emergencyContacts[0].phone})`
      : 'None listed',
  };
}

export async function issueRevocableQrToken(patientId: string): Promise<{ rawToken: string; meta: RevocableQrTokenMeta }> {
  const cleanPatientId = patientId.replace('#', '').trim();
  const rawToken = generateRawQrToken();
  const tokenHash = hashQrSecret(rawToken);
  const now = new Date().toISOString();
  const store = getStore();

  // Revoke previous active QR tokens for this patient cleanly
  for (const [k, v] of store.qrTokens.entries()) {
    if (v.patientId === cleanPatientId && v.status === 'ACTIVE') {
      store.qrTokens.set(k, { ...v, status: 'REVOKED', revokedAt: now });
      if (isFirebaseAdminConfigured && adminDb) {
        adminDb.collection('qrTokens').doc(k).set({ status: 'REVOKED', revokedAt: now }, { merge: true }).catch(() => {});
      }
    }
  }

  const record: StoredQrToken = {
    tokenHash,
    tokenPrefix: rawToken.slice(0, 10),
    patientId: cleanPatientId,
    status: 'ACTIVE',
    createdAt: now,
  };
  store.qrTokens.set(tokenHash, record);

  if (isFirebaseAdminConfigured && adminDb) {
    try {
      await adminDb.collection('qrTokens').doc(tokenHash).set(record);
    } catch (err) {
      console.warn('[MediSync] Failed persisting QR token hash:', err);
    }
  }

  return {
    rawToken,
    meta: {
      tokenPrefix: record.tokenPrefix,
      patientId: record.patientId,
      status: record.status,
      createdAt: record.createdAt,
    },
  };
}

export async function verifyQrAccessToken(patientId: string, rawToken: string | null): Promise<{ valid: boolean; revoked: boolean }> {
  if (!rawToken) return { valid: false, revoked: false };
  const cleanPatientId = patientId.replace('#', '').trim();

  // Support legacy local token fallback ONLY if no active rotated token hash exists for this patient
  const tokenHash = hashQrSecret(rawToken);
  const store = getStore();
  let rec = store.qrTokens.get(tokenHash);

  if (!rec && isFirebaseAdminConfigured && adminDb) {
    try {
      const snap = await adminDb.collection('qrTokens').doc(tokenHash).get();
      if (snap.exists) {
        rec = snap.data() as StoredQrToken;
        store.qrTokens.set(tokenHash, rec);
      }
    } catch {
      // ignore
    }
  }

  if (rec) {
    if (rec.patientId !== cleanPatientId) return { valid: false, revoked: false };
    if (rec.status === 'REVOKED') return { valid: false, revoked: true };
    return { valid: true, revoked: false };
  }

  // Allow default demo token if user hasn't rotated QR yet
  const hasRotatedAny = Array.from(store.qrTokens.values()).some((t) => t.patientId === cleanPatientId);
  if (!hasRotatedAny && rawToken.startsWith(`CL-REV-${cleanPatientId}-`)) {
    return { valid: true, revoked: false };
  }

  return { valid: false, revoked: true };
}

export async function listAllDevicesWithStatus(): Promise<CareLinkDevice[]> {
  const store = getStore();
  if (isFirebaseAdminConfigured && adminDb) {
    try {
      const snap = await adminDb.collection('devices').get();
      snap.forEach((doc: { data: () => unknown }) => {
        const d = doc.data() as CareLinkDevice;
        store.devices.set(d.id.toUpperCase(), d);
      });
    } catch {
      // ignore
    }
  }
  return Array.from(store.devices.values());
}

export function getAuthLogs(deviceId?: string): DeviceAuthLog[] {
  const store = getStore();
  return deviceId
    ? store.authLogs.filter((l) => l.deviceId.toUpperCase() === deviceId.toUpperCase())
    : store.authLogs;
}
