import { NextResponse } from 'next/server';
import {
  authenticateDashboardUser,
  canActorAccessPatient,
  issueRevocableQrToken,
  verifyQrAccessToken,
} from '@/lib/deviceAuth';
import { isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { patientId } = (await req.json()) as { patientId?: string };
    const cleanPatientId = (patientId || '').replace('#', '').trim();
    if (!cleanPatientId) {
      return NextResponse.json({ error: 'patientId required.' }, { status: 400 });
    }

    if (isFirebaseAdminConfigured && actor.role !== 'ADMIN') {
      const access = await canActorAccessPatient(cleanPatientId, actor);
      if (!access.exists) {
        return NextResponse.json({ error: 'Patient record not found.' }, { status: 404 });
      }
      const pData = access.patientData || {};
      const isOwner = pData.ownerUid === actor.uid;
      const isGuardian =
        Array.isArray(pData.guardianUids) && pData.guardianUids.includes(actor.uid);
      const isAssignedClinician =
        access.allowed && ['DOCTOR', 'HOSPITAL'].includes(actor.role);
      if (!isOwner && !isGuardian && !isAssignedClinician) {
        return NextResponse.json(
          {
            error:
              'Forbidden: Only the patient, guardian, verified assigned clinician, or administrator can rotate this Emergency QR token.',
          },
          { status: 403 }
        );
      }
    }

    const issued = await issueRevocableQrToken(cleanPatientId);
    return NextResponse.json({
      success: true,
      token: issued.rawToken,
      meta: issued.meta,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Error generating QR token.' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const patientId = searchParams.get('patientId') || '';
  const token = searchParams.get('token');

  if (!patientId || !token) {
    return NextResponse.json({ valid: false, revoked: false, error: 'Missing token or patientId.' }, { status: 400 });
  }

  const check = await verifyQrAccessToken(patientId, token);
  return NextResponse.json(check, { status: check.valid ? 200 : 403 });
}
