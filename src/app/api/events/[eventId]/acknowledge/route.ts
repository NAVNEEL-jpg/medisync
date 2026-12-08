import { NextResponse } from 'next/server';
import { authenticateDashboardUser, getStore } from '@/lib/deviceAuth';
import { adminDb, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';
import { EventLifecycleStatus } from '@/lib/types';

export const runtime = 'nodejs';

const VALID_TRANSITIONS: EventLifecycleStatus[] = [
  'VERIFYING',
  'CONFIRMED',
  'ALERT_LOGGED_IN_APP',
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
    if (!actor || !['CAREGIVER', 'DOCTOR', 'ADMIN', 'PATIENT'].includes(actor.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
    const event = store.events.find((e) => e.id === cleanEventId);
    if (!event) {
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
