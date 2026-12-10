import { NextResponse } from 'next/server';
import { authenticateDashboardUser, canActorAccessPatient } from '@/lib/deviceAuth';
import { adminDb, firebaseAdminConfigError, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';

export async function GET(
  req: Request,
  context: { params: Promise<{ patientId: string }> }
) {
  if (!isFirebaseAdminConfigured || !adminDb) {
    return NextResponse.json(
      {
        error:
          firebaseAdminConfigError ||
          'Service unavailable: Persistent Firebase Admin backend is not configured.',
      },
      { status: 503 }
    );
  }

  const actor = await authenticateDashboardUser(req);
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized: Valid session required.' }, { status: 401 });
  }

  const { patientId } = await context.params;
  const cleanId = decodeURIComponent(patientId).replace('#', '').trim().toUpperCase();

  const access = await canActorAccessPatient(cleanId, actor);
  if (!access.exists) {
    return NextResponse.json({ error: 'Patient not found.' }, { status: 404 });
  }
  if (!access.allowed) {
    return NextResponse.json({ error: 'Forbidden for this patient event feed.' }, { status: 403 });
  }

  const evSnap = await adminDb
    .collection('emergencyEvents')
    .where('patientId', '==', cleanId)
    .limit(25)
    .get();
  const events = evSnap.docs
    .map((d) => d.data())
    .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));

  return NextResponse.json({
    success: true,
    source: 'FIREBASE_FIRESTORE',
    patientId: cleanId,
    count: events.length,
    events,
  });
}
