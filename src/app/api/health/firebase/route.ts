import { NextResponse } from 'next/server';
import { authenticateDashboardUser } from '@/lib/deviceAuth';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';

/**
 * GET /api/health/firebase
 * Protected Admin-only Firebase connectivity diagnostic.
 * Never exposes private keys, API keys, service-account emails, or patient data.
 */
export async function GET(req: Request) {
  const actor = await authenticateDashboardUser(req);
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (actor.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden: Admin role required.' }, { status: 403 });
  }

  const clientProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || null;
  const adminProjectId = process.env.FIREBASE_PROJECT_ID || null;
  const clientConfigComplete = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      clientProjectId &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  );

  let authConnected = false;
  let firestoreReadOk = false;
  let firestoreCanaryOk = false;
  let errorDetail: string | null = null;

  if (adminAuth) {
    try {
      await adminAuth.listUsers(1);
      authConnected = true;
    } catch (err) {
      errorDetail = err instanceof Error ? err.message : 'Auth connectivity check failed';
    }
  }

  if (adminDb) {
    try {
      const canaryRef = adminDb.collection('_healthCanary').doc(`check_${Date.now()}`);
      await canaryRef.set({ checkedAt: new Date().toISOString(), ok: true });
      const snap = await canaryRef.get();
      firestoreReadOk = snap.exists;
      await canaryRef.delete();
      firestoreCanaryOk = firestoreReadOk;
    } catch (err) {
      errorDetail = err instanceof Error ? err.message : 'Firestore canary check failed';
    }
  }

  const healthy =
    clientConfigComplete &&
    Boolean(adminAuth) &&
    Boolean(adminDb) &&
    clientProjectId === adminProjectId &&
    authConnected &&
    firestoreCanaryOk;

  return NextResponse.json(
    {
      healthy,
      environment: process.env.NODE_ENV || 'unknown',
      checkedAt: new Date().toISOString(),
      client: {
        configComplete: clientConfigComplete,
        projectId: clientProjectId,
      },
      admin: {
        initialized: Boolean(adminAuth && adminDb),
        projectId: adminProjectId,
        projectIdMatch: Boolean(clientProjectId && adminProjectId && clientProjectId === adminProjectId),
        authConnected,
        firestoreReadOk,
        firestoreCanaryOk,
      },
      ...(errorDetail ? { error: errorDetail } : {}),
    },
    { status: healthy ? 200 : 503 }
  );
}
