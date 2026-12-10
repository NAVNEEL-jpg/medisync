import { NextResponse } from 'next/server';
import {
  authenticateDeviceBearer,
  getStore,
  persistDeviceToBackend,
  recordDeviceAuthLog,
} from '@/lib/deviceAuth';
import { adminDb, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';
import { recordDeviceTelemetry } from '@/lib/mockDatabase';
import { DeviceTelemetry, SimulationStatus } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      deviceId,
      patientId,
      heartRate,
      spO2,
      spo2,
      motionMagnitude,
      batteryLevel,
      fallSuspected,
      source,
      qualityStatus,
      simulationStatus,
      timestamp,
    } = body as {
      deviceId?: string;
      patientId?: string;
      heartRate?: number | null;
      spO2?: number | null;
      spo2?: number | null;
      spo2Status?: 'MEASURED' | 'NOT_IMPLEMENTED' | 'UNAVAILABLE' | 'SIMULATED';
      motionMagnitude?: number;
      batteryLevel?: number;
      fallSuspected?: boolean;
      source?: 'MAX30102' | 'MPU6050' | 'SIMULATOR';
      qualityStatus?: 'valid' | 'poor_signal' | 'sensor_detached';
      simulationStatus?: SimulationStatus;
      timestamp?: string;
    };

    const authResult = await authenticateDeviceBearer(req, {
      claimedDeviceId: deviceId,
      claimedPatientId: patientId,
      endpoint: '/api/devices/telemetry',
      rateLimitMs: 450,
    });

    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const { device } = authResult;
    const hr = heartRate === null || heartRate === undefined ? 0 : Number(heartRate);
    const rawOx = spO2 ?? spo2;
    const ox = rawOx === null || rawOx === undefined ? null : Number(rawOx);
    const motion = Number(motionMagnitude) || 1.0;
    const batt =
      Number(batteryLevel) >= 0 && Number(batteryLevel) <= 100
        ? Math.round(Number(batteryLevel))
        : device.batteryLevel;

    if (heartRate !== null && heartRate !== undefined && (isNaN(hr) || hr < 25 || hr > 240)) {
      return NextResponse.json(
        { error: 'Invalid telemetry: heartRate must be between 25 and 240 bpm.' },
        { status: 422 }
      );
    }

    if (ox !== null && (isNaN(ox) || ox < 50 || ox > 100)) {
      return NextResponse.json(
        { error: 'Invalid telemetry: spO2 must be between 50% and 100%.' },
        { status: 422 }
      );
    }

    const fallThreshold = device.approvedConfig?.fallThresholdG ?? 2.45;
    const isFallSuspected = Boolean(fallSuspected || motion > fallThreshold);
    const ts = timestamp && !isNaN(Date.parse(timestamp)) ? new Date(timestamp).toISOString() : new Date().toISOString();

    const entry: DeviceTelemetry = {
      id: `tel-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      deviceId: device.id,
      patientId: device.patientId,
      timestamp: ts,
      heartRate: Math.round(hr),
      spO2: ox !== null ? Math.round(ox) : null,
      motionMagnitude: Number(motion.toFixed(2)),
      fallSuspected: isFallSuspected,
      batteryLevel: batt,
      status: isFallSuspected ? 'SUSPECTED_FALL' : 'ONLINE',
      source: source || 'MAX30102',
      qualityStatus: qualityStatus || 'valid',
      simulationStatus: simulationStatus === 'SIMULATED' ? 'SIMULATED' : 'LIVE_HARDWARE',
    };

    const store = getStore();
    store.telemetry.unshift(entry);
    if (store.telemetry.length > 200) store.telemetry.pop();

    device.lastSeen = ts;
    device.lastHeartbeat = ts;
    device.connectionStatus = 'ONLINE';
    device.status = entry.status;
    device.batteryLevel = batt;
    await persistDeviceToBackend(device);
    recordDeviceTelemetry(entry);

    if (isFirebaseAdminConfigured && adminDb) {
      try {
        await adminDb.collection('deviceTelemetry').doc(entry.id).set(entry);
      } catch (err) {
        console.warn('[MediSync] Failed storing telemetry in Firestore:', err);
      }
    }

    await recordDeviceAuthLog({
      deviceId: device.id,
      endpoint: '/api/devices/telemetry',
      outcome: 'SUCCESS',
      reason: `Ingested ${entry.source} HR=${entry.heartRate} SpO2=${entry.spO2} (${entry.simulationStatus})`,
    });

    return NextResponse.json({
      success: true,
      readingId: entry.id,
      deviceId: device.id,
      patientId: device.patientId,
      simulationStatus: entry.simulationStatus,
      timestamp: entry.timestamp,
      fallFlagged: isFallSuspected,
      message: isFallSuspected
        ? 'Telemetry ingested: Suspected high-G motion flagged for verification.'
        : 'Telemetry ingested cleanly.',
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json(
      { error: err.message || 'Error ingesting device telemetry.' },
      { status: 500 }
    );
  }
}
