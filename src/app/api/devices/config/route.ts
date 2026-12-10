import { NextResponse } from 'next/server';
import {
  authenticateDeviceBearer,
  authenticateDashboardUser,
  canActorAccessPatient,
  getStore,
  listAllDevicesWithStatus,
  persistDeviceToBackend,
  recordDeviceAuthLog,
} from '@/lib/deviceAuth';
import { adminDb, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';
import { DeviceCommand } from '@/lib/types';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  try {
    const authResult = await authenticateDeviceBearer(req, {
      endpoint: '/api/devices/config',
    });
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { device } = authResult;
    // Strict Section 10 / 30.5 scope: ONLY device parameters returned — ZERO patient PHI
    return NextResponse.json({
      success: true,
      deviceId: device.id,
      configurationVersion: device.configurationVersion || 1,
      config: device.approvedConfig || {
        configurationVersion: 1,
        fallThresholdG: 2.45,
        immobilityMs: 2000,
        telemetryIntervalMs: 3000,
        sosHoldMs: 500,
        buzzerEnabled: true,
        hrMinBpm: 45,
        hrMaxBpm: 150,
        spo2MinPercent: 90,
        updatedAt: device.registeredAt,
      },
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Error retrieving config.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor || !['ADMIN', 'DOCTOR', 'PATIENT'].includes(actor.role)) {
      return NextResponse.json({ error: 'Unauthorized: Dashboard credentials required.' }, { status: 401 });
    }

    const body = await req.json();
    const {
      deviceId,
      fallThresholdG,
      telemetryIntervalMs,
      buzzerEnabled,
      hrMinBpm,
      hrMaxBpm,
      spo2MinPercent,
    } = body as {
      deviceId?: string;
      fallThresholdG?: number;
      telemetryIntervalMs?: number;
      buzzerEnabled?: boolean;
      hrMinBpm?: number;
      hrMaxBpm?: number;
      spo2MinPercent?: number;
    };

    if (!deviceId) {
      return NextResponse.json({ error: 'deviceId is required.' }, { status: 400 });
    }

    const allDevs = await listAllDevicesWithStatus();
    const device = allDevs.find((d) => d.id.toUpperCase() === deviceId.trim().toUpperCase());
    if (!device) {
      return NextResponse.json({ error: 'CareLink device not found.' }, { status: 404 });
    }
    if (isFirebaseAdminConfigured && actor.role !== 'ADMIN') {
      const access = await canActorAccessPatient(device.patientId, actor);
      if (!access.allowed) {
        return NextResponse.json(
          { error: 'Forbidden: Not authorized to modify this device config.' },
          { status: 403 }
        );
      }
    }
    const store = getStore();

    const prev = device.approvedConfig;
    const nextVersion = (device.configurationVersion ?? 1) + 1;
    const now = new Date().toISOString();

    device.configurationVersion = nextVersion;
    device.approvedConfig = {
      configurationVersion: nextVersion,
      fallThresholdG:
        typeof fallThresholdG === 'number' && fallThresholdG >= 1.5 && fallThresholdG <= 6
          ? fallThresholdG
          : prev?.fallThresholdG ?? 2.45,
      immobilityMs: prev?.immobilityMs ?? 2000,
      telemetryIntervalMs:
        typeof telemetryIntervalMs === 'number' && telemetryIntervalMs >= 1000 && telemetryIntervalMs <= 60000
          ? Math.round(telemetryIntervalMs)
          : prev?.telemetryIntervalMs ?? 3000,
      sosHoldMs: prev?.sosHoldMs ?? 500,
      buzzerEnabled: typeof buzzerEnabled === 'boolean' ? buzzerEnabled : prev?.buzzerEnabled ?? true,
      hrMinBpm: typeof hrMinBpm === 'number' ? hrMinBpm : prev?.hrMinBpm ?? 45,
      hrMaxBpm: typeof hrMaxBpm === 'number' ? hrMaxBpm : prev?.hrMaxBpm ?? 150,
      spo2MinPercent: typeof spo2MinPercent === 'number' ? spo2MinPercent : prev?.spo2MinPercent ?? 90,
      updatedAt: now,
    };

    await persistDeviceToBackend(device);

    const cmd: DeviceCommand = {
      id: `cmd-${Date.now()}`,
      deviceId: device.id,
      commandType: 'UPDATE_CONFIG',
      payload: { configurationVersion: nextVersion },
      status: 'PENDING',
      issuedBy: actor.uid,
      createdAt: now,
    };
    store.commands.unshift(cmd);

    if (isFirebaseAdminConfigured && adminDb) {
      adminDb.collection('deviceCommands').doc(cmd.id).set(cmd).catch(() => {});
    }

    await recordDeviceAuthLog({
      deviceId: device.id,
      endpoint: '/api/devices/config',
      outcome: 'SUCCESS',
      reason: `Configuration v${nextVersion} approved by ${actor.uid}`,
    });

    return NextResponse.json({
      success: true,
      device,
      config: device.approvedConfig,
      queuedCommandId: cmd.id,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Error updating device config.' }, { status: 500 });
  }
}
