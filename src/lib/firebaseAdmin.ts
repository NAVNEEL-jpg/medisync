import { initializeApp, getApps, getApp, cert, applicationDefault, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth, Auth } from 'firebase-admin/auth';

/**
 * Production project identifier kept strictly as a non-production blocklist and explicit
 * production validation target — NEVER as a silent fallback in staging or development.
 */
export const PRODUCTION_FIREBASE_PROJECT_ID = 'medsync-66689';

export type FirebaseAdminEnvironment = 'development' | 'staging' | 'production';
export type FirebaseAdminCredentialMode =
  | 'EMULATOR'
  | 'SERVICE_ACCOUNT'
  | 'ADC'
  | 'BLOCKED'
  | 'UNCONFIGURED';

export interface ResolvedFirebaseAdminConfig {
  adminEnv: FirebaseAdminEnvironment;
  projectId: string | null;
  clientEmail?: string;
  privateKey?: string;
  isEmulatorActive: boolean;
  hasExplicitCert: boolean;
  hasAdc: boolean;
  isConfigured: boolean;
  credentialMode: FirebaseAdminCredentialMode;
  configError: string | null;
}

function isExactProductionProject(projectId: string): boolean {
  return projectId.trim().toLowerCase() === PRODUCTION_FIREBASE_PROJECT_ID;
}

function serviceAccountTargetsProduction(clientEmail?: string): boolean {
  return Boolean(
    clientEmail &&
      clientEmail
        .trim()
        .toLowerCase()
        .endsWith(`@${PRODUCTION_FIREBASE_PROJECT_ID}.iam.gserviceaccount.com`)
  );
}

function extractProjectFromServiceAccount(clientEmail?: string): string | null {
  if (!clientEmail) return null;
  const match = clientEmail.trim().match(/@([a-z0-9-]+)\.iam\.gserviceaccount\.com$/i);
  return match ? match[1] : null;
}

function isPlaceholderValue(value?: string): boolean {
  if (!value) return true;
  const lower = value.trim().toLowerCase();
  return (
    lower.includes('your-') ||
    lower.includes('your_') ||
    lower.includes('your_private_key_here') ||
    lower.includes('your_staging_private_key') ||
    lower.includes('xxxxx') ||
    lower.includes('placeholder') ||
    lower.includes('replace_with')
  );
}

export function resolveFirebaseAdminEnvironment(
  env: Record<string, string | undefined> = process.env
): FirebaseAdminEnvironment {
  const explicitAppEnv = (env.APP_ENV || env.NEXT_PUBLIC_APP_ENV || '').trim().toLowerCase();
  const vercelEnv = (env.VERCEL_ENV || '').trim().toLowerCase();

  if (explicitAppEnv === 'staging') return 'staging';
  if (explicitAppEnv === 'development') return 'development';
  if (explicitAppEnv === 'production') return 'production';
  if (vercelEnv === 'production') return 'production';
  if (vercelEnv === 'preview') return 'staging';
  return 'development';
}

export function resolveFirebaseAdminConfig(
  env: Record<string, string | undefined> = process.env
): ResolvedFirebaseAdminConfig {
  const adminEnv = resolveFirebaseAdminEnvironment(env);
  const rawProjectId = (env.FIREBASE_PROJECT_ID || '').trim();
  const rawPublicProjectId = (env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '').trim();
  const configuredProjectId = rawProjectId || rawPublicProjectId;
  const clientEmail = (env.FIREBASE_CLIENT_EMAIL || '').trim() || undefined;
  const privateKey = env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  const isEmulatorActive = Boolean(
    adminEnv === 'development' &&
      (env.FIRESTORE_EMULATOR_HOST || env.FIREBASE_AUTH_EMULATOR_HOST)
  );

  const hasExplicitCert = Boolean(
    clientEmail &&
      privateKey &&
      !isPlaceholderValue(clientEmail) &&
      !isPlaceholderValue(privateKey)
  );
  const hasAdc = Boolean(env.GOOGLE_APPLICATION_CREDENTIALS || env.K_SERVICE);

  // Guardrail 1: Non-production environments must NEVER silently or accidentally target medsync-66689.
  if (
    adminEnv !== 'production' &&
    (isExactProductionProject(configuredProjectId) || serviceAccountTargetsProduction(clientEmail))
  ) {
    return {
      adminEnv,
      projectId: null,
      clientEmail,
      privateKey,
      isEmulatorActive,
      hasExplicitCert,
      hasAdc,
      isConfigured: false,
      credentialMode: 'BLOCKED',
      configError: `SECURITY BLOCK: "${adminEnv}" environment cannot target production Firebase project "${PRODUCTION_FIREBASE_PROJECT_ID}". Configure staging FIREBASE_PROJECT_ID and service-account credentials instead.`,
    };
  }

  // Guardrail 2: Development emulator mode uses explicit non-production ID or isolated demo emulator project.
  if (isEmulatorActive) {
    const emulatorProjectId = !isPlaceholderValue(configuredProjectId)
      ? configuredProjectId
      : 'demo-medisync-carelink-emulator';
    return {
      adminEnv,
      projectId: emulatorProjectId,
      clientEmail,
      privateKey,
      isEmulatorActive: true,
      hasExplicitCert,
      hasAdc,
      isConfigured: true,
      credentialMode: 'EMULATOR',
      configError: null,
    };
  }

  // Guardrail 3: Dedicated staging environment requires valid non-production project ID and Admin credentials.
  if (adminEnv === 'staging') {
    if (isPlaceholderValue(configuredProjectId) || (!hasExplicitCert && !hasAdc)) {
      return {
        adminEnv,
        projectId: null,
        clientEmail,
        privateKey,
        isEmulatorActive: false,
        hasExplicitCert,
        hasAdc,
        isConfigured: false,
        credentialMode: 'UNCONFIGURED',
        configError: `STAGING CONFIGURATION ERROR: Dedicated Firebase Admin SDK credentials are missing or invalid (requires staging FIREBASE_PROJECT_ID and service-account FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY or ADC). Fallback to "${PRODUCTION_FIREBASE_PROJECT_ID}" is disabled.`,
      };
    }

    return {
      adminEnv,
      projectId: configuredProjectId,
      clientEmail,
      privateKey,
      isEmulatorActive: false,
      hasExplicitCert,
      hasAdc,
      isConfigured: true,
      credentialMode: hasExplicitCert ? 'SERVICE_ACCOUNT' : 'ADC',
      configError: null,
    };
  }

  // Guardrail 4: Production requires explicit production environment AND valid Admin credentials.
  if (adminEnv === 'production') {
    if (!hasExplicitCert && !hasAdc) {
      return {
        adminEnv,
        projectId: null,
        clientEmail,
        privateKey,
        isEmulatorActive: false,
        hasExplicitCert: false,
        hasAdc: false,
        isConfigured: false,
        credentialMode: 'UNCONFIGURED',
        configError:
          'PRODUCTION CONFIGURATION ERROR: Persistent Firebase Admin credentials (service account or ADC) are missing.',
      };
    }

    const derivedEmailProject = hasExplicitCert
      ? extractProjectFromServiceAccount(clientEmail)
      : null;
    const explicitProductionProject = !isPlaceholderValue(configuredProjectId)
      ? configuredProjectId
      : derivedEmailProject ||
        (hasAdc || env.VERCEL_ENV === 'production' ? PRODUCTION_FIREBASE_PROJECT_ID : '');

    if (!explicitProductionProject) {
      return {
        adminEnv,
        projectId: null,
        clientEmail,
        privateKey,
        isEmulatorActive: false,
        hasExplicitCert,
        hasAdc,
        isConfigured: false,
        credentialMode: 'UNCONFIGURED',
        configError:
          'PRODUCTION CONFIGURATION ERROR: Production FIREBASE_PROJECT_ID could not be determined from environment or credentials.',
      };
    }

    return {
      adminEnv,
      projectId: explicitProductionProject,
      clientEmail,
      privateKey,
      isEmulatorActive: false,
      hasExplicitCert,
      hasAdc,
      isConfigured: true,
      credentialMode: hasExplicitCert ? 'SERVICE_ACCOUNT' : 'ADC',
      configError: null,
    };
  }

  // Guardrail 5: Local development without emulators may initialize only with explicit non-production credentials.
  if ((hasExplicitCert || hasAdc) && !isPlaceholderValue(configuredProjectId)) {
    return {
      adminEnv,
      projectId: configuredProjectId,
      clientEmail,
      privateKey,
      isEmulatorActive: false,
      hasExplicitCert,
      hasAdc,
      isConfigured: true,
      credentialMode: hasExplicitCert ? 'SERVICE_ACCOUNT' : 'ADC',
      configError: null,
    };
  }

  return {
    adminEnv,
    projectId: null,
    clientEmail,
    privateKey,
    isEmulatorActive: false,
    hasExplicitCert,
    hasAdc,
    isConfigured: false,
    credentialMode: 'UNCONFIGURED',
    configError: `Firebase Admin SDK is not configured (no Emulator host, non-production service-account credentials, or ADC). Fallback to "${PRODUCTION_FIREBASE_PROJECT_ID}" is disabled.`,
  };
}

const resolvedAdminConfig = resolveFirebaseAdminConfig();

export const isFirebaseEmulatorActive = resolvedAdminConfig.isEmulatorActive;
export const isFirebaseAdminConfigured = resolvedAdminConfig.isConfigured;
export const firebaseAdminEnv = resolvedAdminConfig.adminEnv;
export const firebaseAdminProjectId = resolvedAdminConfig.projectId;
export const firebaseAdminConfigError = resolvedAdminConfig.configError;

let adminApp: App | null = null;
let adminDb: Firestore | null = null;
let adminAuth: Auth | null = null;

declare global {
  var __medisyncAdminWarned: boolean | undefined;
}

if (resolvedAdminConfig.isConfigured && resolvedAdminConfig.projectId) {
  try {
    adminApp =
      getApps().length > 0
        ? getApp()
        : resolvedAdminConfig.hasExplicitCert &&
            resolvedAdminConfig.clientEmail &&
            resolvedAdminConfig.privateKey
        ? initializeApp({
            credential: cert({
              projectId: resolvedAdminConfig.projectId,
              clientEmail: resolvedAdminConfig.clientEmail,
              privateKey: resolvedAdminConfig.privateKey,
            }),
          })
        : resolvedAdminConfig.isEmulatorActive
        ? initializeApp({ projectId: resolvedAdminConfig.projectId })
        : initializeApp({
            credential: applicationDefault(),
            projectId: resolvedAdminConfig.projectId,
          });
    adminDb = getFirestore(adminApp);
    adminAuth = getAuth(adminApp);
  } catch (err) {
    console.error('[MediSync Admin] Failed to initialize Firebase Admin SDK:', err);
  }
} else if (!globalThis.__medisyncAdminWarned) {
  globalThis.__medisyncAdminWarned = true;
  console.warn(
    `[MediSync Admin] ${
      resolvedAdminConfig.configError ||
      'Admin SDK unconfigured (no Emulator host, ADC, or service-account env).'
    }`
  );
}

export { adminApp, adminDb, adminAuth };
