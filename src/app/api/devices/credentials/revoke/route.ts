import { NextResponse } from 'next/server';
import { authenticateDashboardUser, revokeDeviceCredential } from '@/lib/deviceAuth';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json(
        { error: 'Unauthorized: Administrator credentials required to revoke a device.' },
        { status: 401 }
      );
    }
    if (actor.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden: Only Admin operators can revoke device credentials.' },
        { status: 403 }
      );
    }

    const { deviceId } = (await req.json()) as { deviceId?: string };
    if (!deviceId) {
      return NextResponse.json({ error: 'deviceId is required.' }, { status: 400 });
    }

    const device = await revokeDeviceCredential(deviceId, actor.uid);
    if (!device) {
      return NextResponse.json({ error: 'CareLink device not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Device ${device.id} credential revoked. All further API requests from this hardware are rejected.`,
      device,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json(
      { error: err.message || 'Failed to revoke device credential.' },
      { status: 500 }
    );
  }
}
