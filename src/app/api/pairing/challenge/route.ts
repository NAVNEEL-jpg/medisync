import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { authenticateDashboardUser } from '@/lib/deviceAuth';
import { adminDb } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';

function hashChallengeToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * POST /api/pairing/challenge
 * Creates a one-time caregiver pairing challenge for a patient, or returns an existing
 * unexpired, unconsumed challenge so reopening the pairing screen does not spam challenges.
 */
export async function POST(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!adminDb) {
      return NextResponse.json(
        { error: 'Firebase Admin SDK is not configured.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      patientId?: string;
      intendedRole?: 'CAREGIVER';
      replaceExisting?: boolean;
    };
    const patientId = (body.patientId || actor.uid).trim();

    // Verify inviter authority (patient owner, guardian, or ADMIN)
    let authorized = actor.role === 'ADMIN' || patientId === actor.uid;
    if (!authorized) {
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
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const expiresAtIso = new Date(nowMs + 15 * 60 * 1000).toISOString(); // 15-minute expiry

    if (!body.replaceExisting) {
      const existingSnap = await adminDb
        .collection('pairingChallenges')
        .where('patientId', '==', patientId)
        .where('status', '==', 'PENDING')
        .limit(5)
        .get();

      const activeDoc = existingSnap.docs.find((d) => {
        const data = d.data();
        return typeof data.expiresAt === 'string' && Date.parse(data.expiresAt) > nowMs;
      });

      if (activeDoc) {
        return NextResponse.json({
          success: true,
          reused: true,
          challengeId: activeDoc.id,
          expiresAt: activeDoc.data().expiresAt,
        });
      }
    }

    const rawCode = crypto.randomBytes(16).toString('hex');
    const tokenHash = hashChallengeToken(rawCode);
    const challengeRef = adminDb.collection('pairingChallenges').doc();

    await challengeRef.set({
      patientId,
      inviterUid: actor.uid,
      intendedRole: 'CAREGIVER',
      tokenHash,
      status: 'PENDING',
      attempts: 0,
      maxAttempts: 5,
      createdAt: nowIso,
      expiresAt: expiresAtIso,
    });

    return NextResponse.json({
      success: true,
      reused: false,
      challengeId: challengeRef.id,
      challengeToken: rawCode,
      expiresAt: expiresAtIso,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json(
      { error: err.message || 'Failed to create pairing challenge.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/pairing/challenge
 * Transactionally consumes a one-time pairing challenge and links the authenticated caregiver
 * + their handheld installation idempotently without duplicating relationships.
 */
export async function PUT(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!adminDb) {
      return NextResponse.json(
        { error: 'Firebase Admin SDK is not configured.' },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      challengeId?: string;
      challengeToken?: string;
      handheldId?: string;
      installationId?: string;
      platform?: 'android' | 'ios' | 'web';
    };

    const challengeId = (body.challengeId || '').trim();
    const challengeToken = (body.challengeToken || '').trim();
    const handheldId = (body.handheldId || body.installationId || `hh_${actor.uid}`).trim();

    if (!challengeId || !challengeToken) {
      return NextResponse.json(
        { error: 'challengeId and challengeToken are required.' },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const challengeRef = adminDb.collection('pairingChallenges').doc(challengeId);

    const outcome = await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(challengeRef);
      if (!snap.exists) {
        throw Object.assign(new Error('Pairing challenge not found.'), { statusCode: 404 });
      }
      const ch = snap.data()!;
      if (ch.status !== 'PENDING') {
        throw Object.assign(new Error('Pairing challenge has already been consumed or revoked.'), { statusCode: 409 });
      }
      if (Date.parse(ch.expiresAt) <= nowMs) {
        tx.update(challengeRef, { status: 'EXPIRED', updatedAt: nowIso });
        throw Object.assign(new Error('Pairing challenge has expired.'), { statusCode: 410 });
      }
      if (ch.tokenHash !== hashChallengeToken(challengeToken)) {
        const nextAttempts = (ch.attempts || 0) + 1;
        tx.update(challengeRef, {
          attempts: nextAttempts,
          status: nextAttempts >= (ch.maxAttempts || 5) ? 'REVOKED' : 'PENDING',
        });
        throw Object.assign(new Error('Invalid pairing challenge token.'), { statusCode: 403 });
      }

      const patientId = String(ch.patientId);
      const grantRef = adminDb!
        .collection('patients')
        .doc(patientId)
        .collection('authorizedCaregivers')
        .doc(actor.uid);
      const hhRef = adminDb!.collection('caregiverHandhelds').doc(handheldId);

      const grantSnap = await tx.get(grantRef);
      const existingHandhelds: string[] = grantSnap.exists
        ? Array.isArray(grantSnap.data()?.activeHandheldIds)
          ? grantSnap.data()!.activeHandheldIds
          : []
        : [];
      const nextHandhelds = existingHandhelds.includes(handheldId)
        ? existingHandhelds
        : [...existingHandhelds, handheldId];

      tx.set(
        grantRef,
        {
          caregiverUid: actor.uid,
          patientId,
          status: 'ACTIVE',
          activeHandheldIds: nextHandhelds,
          updatedAt: nowIso,
          ...(grantSnap.exists ? {} : { createdAt: nowIso }),
        },
        { merge: true }
      );

      tx.set(
        hhRef,
        {
          handheldId,
          caregiverUid: actor.uid,
          patientId,
          platform: body.platform || 'android',
          status: 'ACTIVE',
          updatedAt: nowIso,
        },
        { merge: true }
      );

      tx.update(challengeRef, {
        status: 'CONSUMED',
        consumedByUid: actor.uid,
        consumedAt: nowIso,
      });

      return { patientId, handheldId, alreadyLinked: grantSnap.exists };
    });

    return NextResponse.json({
      success: true,
      ...outcome,
    });
  } catch (error: unknown) {
    const err = error as { message?: string; statusCode?: number };
    return NextResponse.json(
      { error: err.message || 'Failed to consume pairing challenge.' },
      { status: err.statusCode || 500 }
    );
  }
}
