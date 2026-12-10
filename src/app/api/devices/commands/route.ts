import { NextResponse } from 'next/server';
import {
  authenticateDeviceBearer,
  authenticateDashboardUser,
  canActorAccessPatient,
  getStore,
  listAllDevicesWithStatus,
} from '@/lib/deviceAuth';
import { adminDb, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';
import { DeviceCommand } from '@/lib/types';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  try {
    const authResult = await authenticateDeviceBearer(req, {
      endpoint: '/api/devices/commands',
    });
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { device } = authResult;
    const store = getStore();
    const pending = store.commands.filter(
      (c) => c.deviceId === device.id && c.status === 'PENDING'
    );

    for (const c of pending) {
      c.status = 'DELIVERED';
    }

    return NextResponse.json({
      success: true,
      deviceId: device.id,
      commands: pending,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Error fetching commands.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor || !['ADMIN', 'CAREGIVER', 'DOCTOR', 'PATIENT'].includes(actor.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { deviceId, commandType, payload } = (await req.json()) as {
      deviceId?: string;
      commandType?: DeviceCommand['commandType'];
      payload?: Record<string, unknown>;
    };

    if (!deviceId || !commandType) {
      return NextResponse.json({ error: 'deviceId and commandType required.' }, { status: 400 });
    }

    const cleanId = deviceId.trim().toUpperCase();
    const allDevs = await listAllDevicesWithStatus();
    const targetDev = allDevs.find((d) => d.id.toUpperCase() === cleanId);
    if (!targetDev) {
      return NextResponse.json({ error: 'CareLink device not found.' }, { status: 404 });
    }
    if (isFirebaseAdminConfigured && actor.role !== 'ADMIN') {
      const access = await canActorAccessPatient(targetDev.patientId, actor);
      if (!access.allowed) {
        return NextResponse.json(
          { error: 'Forbidden: Not authorized to issue commands for this device.' },
          { status: 403 }
        );
      }
    }
    const store = getStore();

    const cmd: DeviceCommand = {
      id: `cmd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      deviceId: cleanId,
      commandType,
      payload,
      status: 'PENDING',
      issuedBy: actor.uid,
      createdAt: new Date().toISOString(),
    };

    store.commands.unshift(cmd);

    if (isFirebaseAdminConfigured && adminDb) {
      adminDb.collection('deviceCommands').doc(cmd.id).set(cmd).catch(() => {});
    }

    return NextResponse.json({ success: true, command: cmd });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Error queuing command.' }, { status: 500 });
  }
}
