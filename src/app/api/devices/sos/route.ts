import { NextResponse } from 'next/server';
import {
  authenticateDeviceBearer,
  authenticateDashboardUser,
  canActorAccessPatient,
  getStore,
  persistDeviceToBackend,
  recordDeviceAuthLog,
  resolveEmergencyMedicalContext,
} from '@/lib/deviceAuth';
import { adminDb, isFirebaseAdminConfigured } from '@/lib/firebaseAdmin';
import { recordEmergencyEvent } from '@/lib/mockDatabase';
import { EmergencyEvent, SimulationStatus } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      deviceId,
      patientId,
      clientEventId,
      heartRate,
      spO2,
      bloodPressure,
      locationLabel,
      lat,
      lng,
      reason,
      simulationStatus,
    } = body as {
      deviceId?: string;
      patientId?: string;
      clientEventId?: string;
      heartRate?: number;
      spO2?: number;
      bloodPressure?: string;
      locationLabel?: string;
      lat?: number;
      lng?: number;
      reason?: string;
      simulationStatus?: SimulationStatus;
    };

    const rawAuthHeader = (req.headers.get('authorization') || '').trim();
    const bearerValue = /^Bearer\s+/i.test(rawAuthHeader)
      ? rawAuthHeader.replace(/^Bearer\s+/i, '').trim()
      : '';
    const isUserJwtBearer =
      bearerValue.split('.').length === 3 && bearerValue.startsWith('eyJ');
    const hasDeviceBearer = Boolean(bearerValue) && !isUserJwtBearer;
    let resolvedDeviceId = (deviceId || 'CL-ESP32-9081').trim().toUpperCase();
    let resolvedPatientId = (patientId || 'MS-IND-89421').trim();
    let resolvedSimulation: SimulationStatus = simulationStatus || 'LIVE_HARDWARE';

    if (hasDeviceBearer) {
      const authResult = await authenticateDeviceBearer(req, {
        claimedDeviceId: deviceId,
        claimedPatientId: patientId,
        endpoint: '/api/devices/sos',
        rateLimitMs: 5000,
      });
      if (!authResult.ok) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status });
      }
      resolvedDeviceId = authResult.device.id;
      resolvedPatientId = authResult.device.patientId;
      resolvedSimulation = simulationStatus === 'SIMULATED' ? 'SIMULATED' : 'LIVE_HARDWARE';
    } else {
      const userActor = await authenticateDashboardUser(req);
      if (!userActor) {
        await recordDeviceAuthLog({
          deviceId: resolvedDeviceId,
          endpoint: '/api/devices/sos',
          outcome: 'INVALID_TOKEN',
          reason: 'Rejected unauthenticated SOS request (no Bearer credential or dashboard session)',
        });
        return NextResponse.json(
          { error: 'Unauthorized: Valid CareLink Bearer token or authenticated portal session required.' },
          { status: 401 }
        );
      }
      if (isFirebaseAdminConfigured && adminDb && userActor.role !== 'ADMIN') {
        const access = await canActorAccessPatient(resolvedPatientId, userActor, {
          requireCaregiverVitalScope: true,
        });
        if (!access.allowed) {
          return NextResponse.json(
            { error: 'Forbidden: Not authorized to trigger SOS for this patient.' },
            { status: 403 }
          );
        }
      }
      resolvedSimulation = 'SIMULATED';
    }

    const store = getStore();
    const dedupeKey = clientEventId ? `${resolvedDeviceId}_${clientEventId.trim()}` : null;
    if (dedupeKey && store.eventKeys.has(dedupeKey)) {
      return NextResponse.json({
        success: true,
        deduplicated: true,
        message: 'SOS event already received and deduplicated.',
      });
    }

    const context = await resolveEmergencyMedicalContext(resolvedPatientId);
    const now = new Date().toISOString();

    const emergencyEvent: EmergencyEvent = {
      id: `EVT-SOS-${Date.now()}`,
      clientEventId: clientEventId?.trim(),
      patientId: resolvedPatientId,
      patientName: context.patientName || 'Registered CareLink Citizen',
      deviceId: resolvedDeviceId,
      eventType: 'MANUAL_SOS',
      severity: 'CRITICAL',
      timestamp: now,
      status: 'ALERT_SENT',
      simulationStatus: resolvedSimulation,
      vitalsSnapshot:
        heartRate || spO2
          ? {
              heartRate: heartRate ? Math.round(Number(heartRate)) : undefined,
              spO2: spO2 ? Math.round(Number(spO2)) : undefined,
              bloodPressure,
            }
          : undefined,
      medicalContextSnapshot: {
        bloodGroup: context.bloodGroup,
        allergies: context.allergies,
        conditions: context.conditions,
        implants: context.implants,
        primaryContact: context.primaryContact,
      },
      location: {
        label: locationLabel || 'Registered Patient Residence Node',
        lat,
        lng,
      },
      notifiedContacts: [
        {
          name: context.primaryContact || 'Primary Caregiver',
          phone: 'Masked in dashboard feed',
          role: 'PRIMARY_CAREGIVER',
          delivered: true,
          channelStatus: resolvedSimulation === 'SIMULATED' ? 'QUEUED_SIMULATED' : 'IN_APP_LOGGED',
        },
        {
          name: 'Emergency 112 / 108 CAD Bridge',
          phone: 'Manual call trigger (no automated external dispatch API)',
          role: 'PARAMEDIC_MANUAL_DIAL',
          delivered: false,
          channelStatus: 'PROVIDER_NOT_CONFIGURED',
        },
      ],
      stateHistory: [
        { status: 'DETECTED', timestamp: now, actor: resolvedDeviceId, note: 'Physical/portal SOS activated' },
        { status: 'CONFIRMED', timestamp: now, actor: resolvedDeviceId, note: 'Manual SOS skips fall countdown' },
        { status: 'ALERT_SENT', timestamp: now, actor: 'MediSync Notification Policy', note: `Dashboard alert dispatched (${resolvedSimulation})` },
      ],
      notes: reason || 'Manual SOS emergency trigger activated.',
    };

    store.events.unshift(emergencyEvent);
    if (dedupeKey) store.eventKeys.add(dedupeKey);

    const device = store.devices.get(resolvedDeviceId);
    if (device) {
      device.lastSeen = now;
      device.connectionStatus = 'ONLINE';
      device.status = 'EMERGENCY_SOS';
      await persistDeviceToBackend(device);
    }

    recordEmergencyEvent(emergencyEvent);

    if (isFirebaseAdminConfigured && adminDb) {
      try {
        await adminDb.collection('emergencyEvents').doc(emergencyEvent.id).set(emergencyEvent);
      } catch (err) {
        console.warn('[MediSync] Failed saving SOS event to Firestore:', err);
      }
    }

    return NextResponse.json({
      success: true,
      eventId: emergencyEvent.id,
      timestamp: emergencyEvent.timestamp,
      status: emergencyEvent.status,
      simulationStatus: emergencyEvent.simulationStatus,
      message: 'Emergency SOS authenticated and posted to caregiver & clinician dashboards.',
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json(
      { error: err.message || 'Error processing emergency SOS beacon.' },
      { status: 500 }
    );
  }
}
