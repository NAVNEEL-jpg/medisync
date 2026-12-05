import { NextResponse } from 'next/server';
import { authenticateDashboardUser, rotateDeviceCredential } from '@/lib/deviceAuth';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json(
        { error: 'Unauthorized: Administrator credentials required to rotate device secrets.' },
        { status: 401 }
      );
    }
    if (actor.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden: Only Admin operators can rotate per-device credentials.' },
        { status: 403 }
      );
    }

    const { deviceId } = (await req.json()) as { deviceId?: string };
    if (!deviceId) {
      return NextResponse.json({ error: 'deviceId is required.' }, { status: 400 });
    }

    const result = await rotateDeviceCredential(deviceId, actor.uid);
    if (!result) {
      return NextResponse.json({ error: 'CareLink device not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Device credential rotated. Previous Bearer token is invalidated immediately.',
      device: result.device,
      token: result.rawToken,
      securityNotice: 'Store the new Bearer token securely on the ESP32; raw secrets are displayed only once.',
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json(
      { error: err.message || 'Failed to rotate device credential.' },
      { status: 500 }
    );
  }
}
