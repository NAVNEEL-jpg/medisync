import { NextResponse } from 'next/server';
import { authenticateDeviceBearer, getStore } from '@/lib/deviceAuth';
import { adminDb, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { deviceId, commandId, success, executionNotes } = body as {
      deviceId?: string;
      commandId?: string;
      success?: boolean;
      executionNotes?: string;
    };

    const authResult = await authenticateDeviceBearer(req, {
      claimedDeviceId: deviceId,
      endpoint: '/api/devices/commands/acknowledge',
    });
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    if (!commandId) {
      return NextResponse.json({ error: 'commandId is required.' }, { status: 400 });
    }

    const store = getStore();
    const cmd = store.commands.find(
      (c) => c.id === commandId && c.deviceId === authResult.device.id
    );

    if (!cmd) {
      return NextResponse.json({ error: 'Command not found for this device.' }, { status: 404 });
    }

    cmd.status = success === false ? 'FAILED' : 'EXECUTED';
    cmd.acknowledgedAt = new Date().toISOString();
    if (executionNotes) cmd.executionNotes = executionNotes;

    if (isFirebaseAdminConfigured && adminDb) {
      adminDb.collection('deviceCommands').doc(cmd.id).set(cmd, { merge: true }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      command: cmd,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Failed acknowledging command.' }, { status: 500 });
  }
}
