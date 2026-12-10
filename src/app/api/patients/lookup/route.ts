import { NextResponse } from 'next/server';
import { authenticateDashboardUser, canActorAccessPatient } from '@/lib/deviceAuth';
import { adminDb, firebaseAdminConfigError, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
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

    const body = await req.json();
    const { query, accessMode, doctorCredentials } = body as {
      query: string;
      accessMode: 'BREAK_GLASS' | 'OTP' | 'PATIENT_DIRECT';
      doctorCredentials?: {
        name: string;
        licenseNumber: string;
        hospital: string;
        emergencyReason: string;
      };
      otp?: string;
    };

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Aadhaar, Mobile Number, or MediSync ID is required.' },
        { status: 400 }
      );
    }

    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json({ error: 'Unauthorized: Valid Firebase token required.' }, { status: 401 });
    }

    const rawQ = query.trim();
    const upperId = rawQ.replace('#', '').toUpperCase();
    let patSnap = await adminDb.collection('patients').doc(upperId).get();

    if (!patSnap.exists) {
      const byMob = await adminDb
        .collection('patients')
        .where('mobileNumber', '==', rawQ)
        .limit(1)
        .get();
      if (!byMob.empty) {
        patSnap = byMob.docs[0];
      } else if (actor.role === 'PATIENT') {
        const byOwner = await adminDb
          .collection('patients')
          .where('ownerUid', '==', actor.uid)
          .limit(1)
          .get();
        if (!byOwner.empty) patSnap = byOwner.docs[0];
      }
    }

    if (!patSnap.exists) {
      return NextResponse.json(
        { error: 'No patient record found matching the provided MediSync ID or Mobile number.' },
        { status: 404 }
      );
    }

    const patData = patSnap.data() as Record<string, unknown>;
    const resolvedId = String(patData.id || patSnap.id);
    const isBreakGlass = accessMode === 'BREAK_GLASS';

    if (isBreakGlass) {
      const verifiedClinician =
        actor.role === 'ADMIN' ||
        ((actor.role === 'DOCTOR' || actor.role === 'HOSPITAL') && actor.verified === true);
      if (!verifiedClinician) {
        return NextResponse.json(
          { error: 'Forbidden: Verified DOCTOR, HOSPITAL, or ADMIN accounts are required for Break-Glass.' },
          { status: 403 }
        );
      }
      if (!doctorCredentials?.licenseNumber || !doctorCredentials?.hospital) {
        return NextResponse.json(
          { error: 'Medical license number and hospital location are mandatory for emergency break-glass override.' },
          { status: 400 }
        );
      }
      await adminDb.collection('auditLogs').add({
        patientId: resolvedId,
        actorUid: actor.uid,
        actorRole: actor.role,
        action: 'WEB_BREAK_GLASS_LOOKUP',
        reason: doctorCredentials.emergencyReason || 'Emergency triage override',
        metadata: {
          licenseNumber: doctorCredentials.licenseNumber,
          hospital: doctorCredentials.hospital,
        },
        timestamp: new Date().toISOString(),
      });
    } else {
      const access = await canActorAccessPatient(resolvedId, actor);
      if (!access.allowed) {
        return NextResponse.json(
          { error: 'Forbidden: Account is not authorized for this patient profile.' },
          { status: 403 }
        );
      }
    }

    const recSnap = await adminDb
      .collection('medicalRecords')
      .where('patientId', '==', resolvedId)
      .limit(50)
      .get();
    const medicalRecords = recSnap.docs.map((d) => d.data());

    const rawAadhaar = String(patData.aadhaarNumber || '').replace(/\D/g, '');
    const maskedAadhaar =
      rawAadhaar.length >= 4
        ? `XXXX-XXXX-${rawAadhaar.slice(-4)}`
        : patData.aadhaarLast4
        ? `XXXX-XXXX-${String(patData.aadhaarLast4).slice(-4)}`
        : '';

    return NextResponse.json({
      success: true,
      source: 'FIREBASE_FIRESTORE',
      patient: {
        ...patData,
        aadhaarNumber: maskedAadhaar,
        id: resolvedId,
        medicalRecords,
      },
      accessType: isBreakGlass ? 'BREAK_GLASS_OVERRIDE' : 'PATIENT_LOGIN',
    });
  } catch (error: unknown) {
    const e = error as Error;
    console.error('Error in /api/patients/lookup:', e);
    return NextResponse.json(
      { error: e.message || 'Server error looking up patient record.' },
      { status: 500 }
    );
  }
}
