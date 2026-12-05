import { NextResponse } from 'next/server';
import { authenticateDashboardUser, getStore } from '@/lib/deviceAuth';

export const runtime = 'nodejs';

export async function GET(
  req: Request,
  context: { params: Promise<{ patientId: string }> }
) {
  const actor = await authenticateDashboardUser(req);
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized: Valid session required.' }, { status: 401 });
  }

  const { patientId } = await context.params;
  const cleanId = decodeURIComponent(patientId).replace('#', '').trim().toUpperCase();

  const store = getStore();
  const events = store.events.filter(
    (e) => e.patientId.replace('#', '').trim().toUpperCase() === cleanId
  );

  return NextResponse.json({
    success: true,
    patientId: cleanId,
    count: events.length,
    events,
  });
}
