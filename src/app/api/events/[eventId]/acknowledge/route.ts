import { NextResponse } from 'next/server';
import { authenticateDashboardUser, canActorAccessPatient, getStore } from '@/lib/deviceAuth';
import { adminDb, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';
import { EmergencyEvent, EventLifecycleStatus } from '@/lib/types';

export const runtime = 'nodejs';

const VALID_TRANSITIONS: EventLifecycleStatus[] = [
  'VERIFYING',
  'CONFIRMED',
  'ALERT_SENT',
  'ACKNOWLEDGED',
  'RESPONDER_ASSIGNED',
  'RESOLVED',
  'CANCELLED',
];

export async function POST(
  req: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!['CAREGIVER', 'DOCTOR', 'HOSPITAL', 'ADMIN', 'PATIENT'].includes(actor.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { eventId } = await context.params;
    const cleanEventId = decodeURIComponent(eventId);
    const { nextStatus, notes, responderName } = (await req.json()) as {
      nextStatus?: EventLifecycleStatus;
      notes?: string;
      responderName?: string;
    };

    const targetStatus: EventLifecycleStatus =
      nextStatus && VALID_TRANSITIONS.includes(nextStatus) ? nextStatus : 'ACKNOWLEDGED';

    const store = getStore();
    let event: EmergencyEvent | undefined = store.events.find((e) => e.id === cleanEventId);
    if (isFirebaseAdminConfigured && adminDb) {
      const evSnap = await adminDb.collection('emergencyEvents').doc(cleanEventId).get();
      if (evSnap.exists) {
        event = evSnap.data() as EmergencyEvent;
      }
      if (!event) {
        return NextResponse.json({ error: 'Emergency event not found.' }, { status: 404 });
      }
      const access = await canActorAccessPatient(event.patientId, actor);
      if (!access.allowed) {
        return NextResponse.json({ error: 'Forbidden for this patient emergency event.' }, { status: 403 });
      }
    } else if (!event) {
      return NextResponse.json({ error: 'Emergency event not found.' }, { status: 404 });
    }

    const now = new Date().toISOString();
    event.status = targetStatus;
    event.acknowledgedBy = responderName || `${actor.role} (${actor.uid})`;
    if (notes) event.notes = notes;
    if (targetStatus === 'RESOLVED' || targetStatus === 'CANCELLED') {
      event.resolvedAt = now;
    }

    if (!event.stateHistory) event.stateHistory = [];
    event.stateHistory.push({
      status: targetStatus,
      timestamp: now,
      actor: event.acknowledgedBy,
      note: notes || `Lifecycle transitioned to ${targetStatus}`,
    });

    if (isFirebaseAdminConfigured && adminDb) {
      adminDb.collection('emergencyEvents').doc(event.id).set(event, { merge: true }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      event,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Error acknowledging event.' }, { status: 500 });
  }
}
