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

  if (actor.role === 'CAMP_WORKER') {
    return NextResponse.json({ error: 'Forbidden for outreach kiosk role.' }, { status: 403 });
  }

  const access = await canActorAccessPatient(cleanId, actor, {
    requireCaregiverVitalScope: true,
  });
  if (!access.exists) {
    return NextResponse.json({ error: 'Patient not found.' }, { status: 404 });
  }
  if (!access.allowed || !access.patientData) {
    return NextResponse.json({ error: 'Forbidden for this patient vitals stream.' }, { status: 403 });
  }
  const pat = access.patientData as { activeDeviceId?: string };

  const devSnap = await adminDb.collection('devices').where('patientId', '==', cleanId).get();
  const deviceIds = new Set<string>(devSnap.docs.map((d) => d.id));
  if (pat.activeDeviceId) deviceIds.add(pat.activeDeviceId);

  const vitals: Array<Record<string, unknown>> = [];
  for (const devId of deviceIds) {
    const minSnap = await adminDb
      .collection('devices')
      .doc(devId)
      .collection('minuteReadings')
      .orderBy('recordedAtIso', 'desc')
      .limit(30)
      .get();
    minSnap.forEach((docSnap) => vitals.push(docSnap.data()));
  }
  const summarySnap = await adminDb
    .collection('patients')
    .doc(cleanId)
    .collection('hourlySummaries')
    .orderBy('hourKey', 'desc')
    .limit(12)
    .get();
  const hourlySummaries = summarySnap.docs.map((d) => d.data());

  return NextResponse.json({
    success: true,
    source: 'FIREBASE_FIRESTORE',
    patientId: cleanId,
    count: vitals.length,
    vitals,
    hourlySummaries,
  });
}
