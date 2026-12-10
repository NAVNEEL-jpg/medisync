import { NextResponse } from 'next/server';
import { authenticateDashboardUser } from '@/lib/deviceAuth';
import { adminDb, firebaseAdminConfigError, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';
import { PatientProfile } from '@/lib/types';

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
    const { patient } = body as {
      action: 'UPDATE_PROFILE' | 'CONFIRM_PERIODIC_REVIEW' | 'REGISTER_CAMP_PATIENT' | 'ADD_PRESCRIPTION';
      patient?: PatientProfile;
      campData?: Omit<PatientProfile, 'id' | 'lastProfileUpdate' | 'nextReviewDueDate' | 'accessLogs'>;
    };

    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json({ error: 'Unauthorized: Authenticated session required.' }, { status: 401 });
    }
    if (!patient || !patient.id) {
      return NextResponse.json({ error: 'Valid patient object with id is required.' }, { status: 400 });
    }
    const cleanId = patient.id.replace('#', '').trim().toUpperCase();
    const ref = adminDb.collection('patients').doc(cleanId);
    const snap = await ref.get();
    const nowIso = new Date().toISOString();

    if (snap.exists) {
      const existing = snap.data() as { ownerUid?: string; guardianUids?: string[]; verificationStatus?: string };
      const guardians = Array.isArray(existing.guardianUids) ? existing.guardianUids : [];
      const isOwnerOrGuardian = existing.ownerUid === actor.uid || guardians.includes(actor.uid);
      if (actor.role !== 'ADMIN' && !isOwnerOrGuardian) {
        return NextResponse.json(
          { error: 'Forbidden: Only the patient owner, guardian, or admin can update this profile.' },
          { status: 403 }
        );
      }
    } else if (actor.role !== 'ADMIN' && actor.role !== 'PATIENT') {
      return NextResponse.json(
        { error: 'Forbidden: Unregistered roles cannot initialize a new patient vault.' },
        { status: 403 }
      );
    }

    const payload: Record<string, unknown> = {
      id: cleanId,
      lastProfileUpdate: nowIso,
      lastUpdatedByUid: actor.uid,
    };
    if (!snap.exists) {
      payload.ownerUid = actor.uid;
      payload.guardianUids = [];
      payload.verificationStatus = 'PATIENT_REPORTED';
    }
    if (patient.fullName !== undefined) payload.fullName = patient.fullName;
    if (patient.dob !== undefined) payload.dob = patient.dob;
    if (patient.gender !== undefined) payload.gender = patient.gender;
    if (patient.bloodGroup !== undefined) payload.bloodGroup = patient.bloodGroup;
    if (patient.mobileNumber !== undefined) payload.mobileNumber = patient.mobileNumber;
    if (patient.allergies !== undefined) payload.allergies = patient.allergies;
    if (patient.existingConditions !== undefined) payload.existingConditions = patient.existingConditions;
    if (patient.surgeriesAndImplants !== undefined) payload.surgeriesAndImplants = patient.surgeriesAndImplants;
    if (patient.emergencyContacts !== undefined) payload.emergencyContacts = patient.emergencyContacts;

    await ref.set(payload, { merge: true });
    const updatedSnap = await ref.get();

    return NextResponse.json({
      success: true,
      source: 'FIREBASE_FIRESTORE',
      patient: updatedSnap.data(),
      message: 'Patient profile synchronized to central Firestore.',
    });
  } catch (error: unknown) {
    const e = error as Error;
    return NextResponse.json(
      { error: e.message || 'Error updating patient information.' },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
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
    return NextResponse.json({ error: 'Unauthorized: Valid Firebase token required.' }, { status: 401 });
  }
  const q =
    actor.role === 'ADMIN'
      ? adminDb.collection('patients').limit(25)
      : adminDb.collection('patients').where('ownerUid', '==', actor.uid).limit(25);
  const snap = await q.get();
  return NextResponse.json({
    source: 'FIREBASE_FIRESTORE',
    patients: snap.docs.map((d) => d.data()),
  });
}
