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
 * Transactionally creates a one-time caregiver pairing challenge for a patient,
 * or returns an existing unexpired, unconsumed challenge using a deterministic
 * active-challenge index so concurrent POSTs cannot create duplicates.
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
    const expiresAtIso = new Date(nowMs + 15 * 60 * 1000).toISOString();
    const activeIndexRef = adminDb
      .collection('pairingActiveChallenges')
      .doc(`${patientId}_CAREGIVER`);

    const result = await adminDb.runTransaction(async (tx) => {
      const indexSnap = await tx.get(activeIndexRef);
      if (indexSnap.exists && !body.replaceExisting) {
        const activeId = String(indexSnap.data()?.challengeId || '');
        if (activeId) {
          const existingRef = adminDb!.collection('pairingChallenges').doc(activeId);
          const existingSnap = await tx.get(existingRef);
          if (existingSnap.exists) {
            const data = existingSnap.data()!;
            if (
              data.status === 'PENDING' &&
              typeof data.expiresAt === 'string' &&
              Date.parse(data.expiresAt) > nowMs
            ) {
              return {
                reused: true,
                challengeId: existingSnap.id,
                expiresAt: data.expiresAt as string,
              };
            }
          }
        }
      }

      const rawCode = crypto.randomBytes(16).toString('hex');
      const tokenHash = hashChallengeToken(rawCode);
      const challengeRef = adminDb!.collection('pairingChallenges').doc();

      tx.set(challengeRef, {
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

      tx.set(activeIndexRef, {
        challengeId: challengeRef.id,
        patientId,
        intendedRole: 'CAREGIVER',
        updatedAt: nowIso,
      });

      return {
        reused: false,
        challengeId: challengeRef.id,
        challengeToken: rawCode,
        expiresAt: expiresAtIso,
      };
    });

    return NextResponse.json({ success: true, ...result });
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
 * Transactionally consumes a one-time pairing challenge for an authenticated CAREGIVER.
 * Commits expired/invalid-attempt state updates before returning HTTP error responses.
 */
export async function PUT(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (actor.role !== 'CAREGIVER') {
      return NextResponse.json(
        { error: 'Forbidden: Only authenticated CAREGIVER accounts can accept caregiver invitations.' },
        { status: 403 }
      );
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
        return { ok: false as const, status: 404, error: 'Pairing challenge not found.' };
      }

      const ch = snap.data()!;
      if (ch.intendedRole && ch.intendedRole !== 'CAREGIVER') {
        return { ok: false as const, status: 403, error: 'Challenge role mismatch.' };
      }
      if (ch.status !== 'PENDING') {
        return {
          ok: false as const,
          status: 409,
          error: 'Pairing challenge has already been consumed or revoked.',
        };
      }
      if (Date.parse(ch.expiresAt) <= nowMs) {
        tx.update(challengeRef, { status: 'EXPIRED', updatedAt: nowIso });
        return { ok: false as const, status: 410, error: 'Pairing challenge has expired.' };
      }
      if (ch.tokenHash !== hashChallengeToken(challengeToken)) {
        const nextAttempts = (ch.attempts || 0) + 1;
        tx.update(challengeRef, {
          attempts: nextAttempts,
          status: nextAttempts >= (ch.maxAttempts || 5) ? 'REVOKED' : 'PENDING',
          updatedAt: nowIso,
        });
        return { ok: false as const, status: 403, error: 'Invalid pairing challenge token.' };
      }

      const patientId = String(ch.patientId);
      const grantRef = adminDb!
        .collection('patients')
        .doc(patientId)
        .collection('authorizedCaregivers')
        .doc(actor.uid);
      const hhRef = adminDb!.collection('caregiverHandhelds').doc(handheldId);

      const [grantSnap, hhSnap] = await Promise.all([tx.get(grantRef), tx.get(hhRef)]);
      if (hhSnap.exists && hhSnap.data()?.caregiverUid !== actor.uid) {
        return {
          ok: false as const,
          status: 403,
          error: 'Handheld registration belongs to another caregiver.',
        };
      }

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

      return {
        ok: true as const,
        patientId,
        handheldId,
        alreadyLinked: grantSnap.exists,
      };
    });

    if (!outcome.ok) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    return NextResponse.json({
      success: true,
      patientId: outcome.patientId,
      handheldId: outcome.handheldId,
      alreadyLinked: outcome.alreadyLinked,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json(
      { error: err.message || 'Failed to consume pairing challenge.' },
      { status: 500 }
    );
  }
}
