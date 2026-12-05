import { initializeApp, getApps, getApp, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth, Auth } from 'firebase-admin/auth';

const projectId =
  process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

export const isFirebaseAdminConfigured = Boolean(
  projectId &&
    clientEmail &&
    privateKey &&
    !clientEmail.includes('xxxxx') &&
    !privateKey.includes('YOUR_PRIVATE_KEY_HERE')
);

let adminApp: App | null = null;
let adminDb: Firestore | null = null;
let adminAuth: Auth | null = null;

declare global {
  var __medisyncAdminWarned: boolean | undefined;
}

if (isFirebaseAdminConfigured) {
  try {
    adminApp =
      getApps().length > 0
        ? getApp()
        : initializeApp({
            credential: cert({
              projectId,
              clientEmail,
              privateKey,
            }),
          });
    adminDb = getFirestore(adminApp);
    adminAuth = getAuth(adminApp);
  } catch (err) {
    console.error('[MediSync Admin] Failed to initialize Firebase Admin SDK:', err);
  }
} else if (!globalThis.__medisyncAdminWarned) {
  globalThis.__medisyncAdminWarned = true;
  console.warn(
    '[MediSync Admin] FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY are not set. Running API routes with server keystore fallback until Admin env vars are provisioned.'
  );
}

export { adminApp, adminDb, adminAuth };
