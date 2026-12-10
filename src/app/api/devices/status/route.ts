import { NextResponse } from 'next/server';
import {
  authenticateDashboardUser,
  canActorAccessPatient,
  getAuthLogs,
  getStore,
  listAllDevicesWithStatus,
  persistDeviceToBackend,
  recordDeviceAuthLog,
} from '@/lib/deviceAuth';
import { adminDb, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';
import { CareLinkDevice } from '@/lib/types';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const deviceId = searchParams.get('deviceId');
    const patientId = searchParams.get('patientId');
    const includeAll = searchParams.get('all') === 'true';

    const store = getStore();
    const allDevices = await listAllDevicesWithStatus();

    if (includeAll) {
      const actor = await authenticateDashboardUser(req);
      if (!actor) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      if (isFirebaseAdminConfigured && actor.role !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Forbidden: Full fleet status requires ADMIN role.' },
          { status: 403 }
        );
      }
      return NextResponse.json({
        success: true,
        devices: allDevices,
        authLogs: actor.role === 'ADMIN' ? getAuthLogs() : [],
        telemetryCount: store.telemetry.length,
        activeEventsCount: store.events.filter((e) => !['RESOLVED', 'CANCELLED'].includes(e.status)).length,
      });
    }

    let device: CareLinkDevice | undefined;
    if (deviceId) {
      device = allDevices.find((d) => d.id.toUpperCase() === deviceId.toUpperCase());
    } else if (patientId) {
      const clean = patientId.replace('#', '').toUpperCase();
      device = allDevices.find((d) => d.patientId.replace('#', '').toUpperCase() === clean);
    } else {
      device = allDevices[0];
    }

    if (!device) {
      return NextResponse.json({ error: 'CareLink device not found.' }, { status: 404 });
    }

    if (isFirebaseAdminConfigured && adminDb) {
      const actor = await authenticateDashboardUser(req);
      const access = await canActorAccessPatient(device.patientId, actor);
      if (!actor) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      if (!access.allowed) {
        return NextResponse.json({ error: 'Forbidden for this device status.' }, { status: 403 });
      }
    }

    const deviceTelemetry = store.telemetry.filter((t) => t.deviceId === device.id);
    const latestReading = deviceTelemetry[0] || null;

    return NextResponse.json({
      success: true,
      device: {
        id: device.id,
        patientId: device.patientId,
        model: device.deviceModel,
        status: device.status,
        registrationStatus: device.registrationStatus || 'ACTIVE',
        connectionStatus: device.connectionStatus || 'OFFLINE',
        batteryPercent: device.batteryLevel,
        firmware: device.firmwareVersion,
        lastHeartbeat: device.lastHeartbeat,
        lastSeen: device.lastSeen || device.lastHeartbeat,
        configurationVersion: device.configurationVersion || 1,
        credentialPrefix: device.credentialPrefix || 'unprovisioned',
      },
      latestReading,
      recentTelemetry: deviceTelemetry.slice(0, 12),
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Error fetching device status.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor || !['ADMIN', 'DOCTOR', 'PATIENT'].includes(actor.role)) {
      return NextResponse.json({ error: 'Unauthorized: Administrator privileges required.' }, { status: 401 });
    }

    const { deviceId, registrationStatus } = (await req.json()) as {
      deviceId?: string;
      registrationStatus?: 'ACTIVE' | 'DEACTIVATED';
    };

    if (!deviceId || !registrationStatus || !['ACTIVE', 'DEACTIVATED'].includes(registrationStatus)) {
      return NextResponse.json(
        { error: 'Valid deviceId and registrationStatus (ACTIVE | DEACTIVATED) required.' },
        { status: 400 }
      );
    }

    const allDevices = await listAllDevicesWithStatus();
    const device = allDevices.find((d) => d.id.toUpperCase() === deviceId.trim().toUpperCase());
    if (!device) {
      return NextResponse.json({ error: 'Device not found.' }, { status: 404 });
    }

    if (isFirebaseAdminConfigured && actor.role !== 'ADMIN') {
      const access = await canActorAccessPatient(device.patientId, actor);
      if (!access.allowed) {
        return NextResponse.json(
          { error: 'Forbidden: Not authorized to manage this device.' },
          { status: 403 }
        );
      }
    }

    if (device.registrationStatus === 'REVOKED') {
      return NextResponse.json(
        { error: 'Device credential is REVOKED. Rotate credential to issue a fresh key before reactivation.' },
        { status: 409 }
      );
    }

    device.registrationStatus = registrationStatus;
    if (registrationStatus === 'DEACTIVATED') {
      device.status = 'OFFLINE';
      device.connectionStatus = 'OFFLINE';
    }
    await persistDeviceToBackend(device);
    await recordDeviceAuthLog({
      deviceId: device.id,
      endpoint: '/api/devices/status',
      outcome: registrationStatus === 'DEACTIVATED' ? 'DEACTIVATED' : 'SUCCESS',
      reason: `Device status set to ${registrationStatus} by ${actor.uid}`,
    });

    return NextResponse.json({ success: true, device });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Failed updating device status.' }, { status: 500 });
  }
}
