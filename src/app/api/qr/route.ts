import { NextResponse } from 'next/server';
import {
  authenticateDashboardUser,
  issueRevocableQrToken,
  verifyQrAccessToken,
} from '@/lib/deviceAuth';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { patientId } = (await req.json()) as { patientId?: string };
    if (!patientId) {
      return NextResponse.json({ error: 'patientId required.' }, { status: 400 });
    }

    const issued = await issueRevocableQrToken(patientId);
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
