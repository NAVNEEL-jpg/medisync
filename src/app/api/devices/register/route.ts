import { NextResponse } from 'next/server';
import {
  authenticateDashboardUser,
  getAuthLogs,
  listAllDevicesWithStatus,
  provisionDeviceCredential,
} from '@/lib/deviceAuth';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json(
        { error: 'Unauthorized: Authenticated Admin session required to provision devices.' },
        { status: 401 }
      );
    }
    if (actor.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden: Only Admin operators can provision CareLink device credentials.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      deviceId,
      patientId,
      deviceType,
      macAddress,
      firmwareVersion,
      platform,
      installationId,
      appVersion,
      pairedBy,
    } = body as {
      deviceId?: string;
      patientId?: string;
      deviceType?: 'ESP32_HARDWARE' | 'SMARTPHONE_VIRTUAL';
      macAddress?: string;
      firmwareVersion?: string;
      platform?: 'android' | 'ios' | 'web';
      installationId?: string;
      appVersion?: string;
      pairedBy?: string;
    };

    if (!deviceId || !patientId) {
      return NextResponse.json(
        { error: 'Missing required fields: deviceId and patientId are mandatory.' },
        { status: 400 }
      );
    }

    if (deviceId.trim().length < 4 || !/^[A-Za-z0-9_-]+$/.test(deviceId.trim())) {
      return NextResponse.json(
        { error: 'deviceId must contain alphanumeric characters, dashes, or underscores (e.g. CARELINK-ESP32-001).' },
        { status: 400 }
      );
    }

    const { device, rawToken } = await provisionDeviceCredential({
      deviceId,
      patientId,
      deviceType,
      macAddress,
      firmwareVersion,
      platform,
      installationId,
      appVersion,
      pairedBy: pairedBy || `${actor.role} (${actor.uid})`,
      issuedByUid: actor.uid,
    });

    return NextResponse.json({
      success: true,
      message: 'CareLink device provisioned with unique per-device Bearer secret.',
      device,
      token: rawToken,
      securityNotice:
        'Copy this raw device token into your ESP32 Wi-Fi/NVS provisioning config now. MediSync stores only an HMAC-SHA256 hash and will never show this raw secret again.',
    });
  } catch (error: unknown) {
    const err = error as { message?: string; statusCode?: number };
    const msg = err.message || 'Error processing device registration.';
    const isConfigError =
      msg.includes('Firebase Admin SDK is not configured') ||
      msg.includes('CONFIGURATION ERROR');
    return NextResponse.json(
      { error: msg },
      { status: err.statusCode === 409 ? 409 : isConfigError ? 503 : 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const actor = await authenticateDashboardUser(req);
    if (!actor) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const allDevices = await listAllDevicesWithStatus();
    const devices = actor.role === 'ADMIN' ? allDevices : [];
    const authLogs = actor.role === 'ADMIN' ? getAuthLogs() : [];

    return NextResponse.json({
      success: true,
      devices,
      authLogs,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    const msg = err.message || 'Error loading registered devices.';
    const isConfigError =
      msg.includes('Firebase Admin SDK is not configured') ||
      msg.includes('CONFIGURATION ERROR');
    return NextResponse.json(
      { error: msg },
      { status: isConfigError ? 503 : 500 }
    );
  }
}
