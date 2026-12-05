import { NextResponse } from 'next/server';
import {
  authenticateDeviceBearer,
  getStore,
  persistDeviceToBackend,
  recordDeviceAuthLog,
} from '@/lib/deviceAuth';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      deviceId,
      patientId,
      batteryLevel,
      rssiDbm,
      offlineQueueDepth,
      firmwareVersion,
    } = body as {
      deviceId?: string;
      patientId?: string;
      batteryLevel?: number;
      rssiDbm?: number;
      offlineQueueDepth?: number;
      firmwareVersion?: string;
    };

    const authResult = await authenticateDeviceBearer(req, {
      claimedDeviceId: deviceId,
      claimedPatientId: patientId,
      endpoint: '/api/devices/heartbeat',
      rateLimitMs: 1000,
    });

    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { device } = authResult;
    const now = new Date().toISOString();
    device.lastSeen = now;
    device.lastHeartbeat = now;
    device.connectionStatus = 'ONLINE';
    if (typeof batteryLevel === 'number' && batteryLevel >= 0 && batteryLevel <= 100) {
      device.batteryLevel = Math.round(batteryLevel);
    }
    if (typeof rssiDbm === 'number') device.rssiDbm = Math.round(rssiDbm);
    if (typeof offlineQueueDepth === 'number') device.offlineQueueDepth = Math.max(0, Math.round(offlineQueueDepth));
    if (firmwareVersion) device.firmwareVersion = firmwareVersion;

    await persistDeviceToBackend(device);

    const store = getStore();
    const pendingCommandsCount = store.commands.filter(
      (c) => c.deviceId === device.id && c.status === 'PENDING'
    ).length;

    await recordDeviceAuthLog({
      deviceId: device.id,
      endpoint: '/api/devices/heartbeat',
      outcome: 'SUCCESS',
      reason: `Heartbeat OK · battery=${device.batteryLevel}%`,
    });

    return NextResponse.json({
      success: true,
      deviceId: device.id,
      lastSeen: now,
      configurationVersion: device.configurationVersion || 1,
      pendingCommandsCount,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json({ error: err.message || 'Heartbeat error.' }, { status: 500 });
  }
}
