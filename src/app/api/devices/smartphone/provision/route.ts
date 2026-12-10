import { NextResponse } from 'next/server';
import {
  authenticateDashboardUser,
  provisionSmartphoneVirtualDevice,
} from '@/lib/deviceAuth';
import { adminDb } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json(
        { error: 'Unauthorized: Authenticated session required.' },
        { status: 401 }
      );
    }

    if (actor.role !== 'PATIENT' && actor.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden: Only PATIENT or ADMIN accounts can provision a patient smartphone device.' },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      patientId?: string;
      installationId?: string;
      platform?: 'android' | 'ios' | 'web';
      appVersion?: string;
    };

    const patientId = (body.patientId || actor.uid).trim();
    const installationId = (body.installationId || '').trim();
    const platform = body.platform || 'android';

    if (!installationId || installationId.length < 8) {
      return NextResponse.json(
        { error: 'Missing or invalid installationId (minimum 8 characters).' },
        { status: 400 }
      );
    }

    // Verify patient ownership or guardian authorization
    let authorized = actor.role === 'ADMIN' || patientId === actor.uid;
    if (!authorized && adminDb) {
      const patientSnap = await adminDb.collection('patients').doc(patientId).get();
      if (patientSnap.exists) {
        const data = patientSnap.data() || {};
        const guardians: string[] = Array.isArray(data.guardianUids) ? data.guardianUids : [];
        if (data.ownerUid === actor.uid || guardians.includes(actor.uid)) {
          authorized = true;
        }
      }
    }

    if (!authorized) {
      return NextResponse.json(
        { error: 'Forbidden: You are not authorized to provision a smartphone device for this patient.' },
        { status: 403 }
      );
    }

    const { device, rawToken, reused } = await provisionSmartphoneVirtualDevice({
      patientId,
      installationId,
      platform,
      appVersion: body.appVersion,
      pairedBy: `${actor.role} (${actor.uid})`,
      issuedByUid: actor.uid,
    });

    return NextResponse.json({
      success: true,
      reused,
      message: reused
        ? 'Existing active SMARTPHONE_VIRTUAL device restored.'
        : 'SMARTPHONE_VIRTUAL device provisioned.',
      device,
      token: rawToken,
    });
  } catch (error: unknown) {
    const err = error as { message?: string; statusCode?: number };
    const status = err.statusCode || 500;
    return NextResponse.json(
      { error: err.message || 'Error provisioning smartphone device.' },
      { status }
    );
  }
}
