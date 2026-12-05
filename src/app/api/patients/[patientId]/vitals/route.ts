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

  if (actor.role === 'CAMP_WORKER') {
    return NextResponse.json({ error: 'Forbidden for outreach kiosk role.' }, { status: 403 });
  }

  const store = getStore();
  const readings = store.telemetry.filter(
    (t) => t.patientId.replace('#', '').trim().toUpperCase() === cleanId
  );

  return NextResponse.json({
    success: true,
    patientId: cleanId,
    count: readings.length,
    vitals: readings,
  });
}
