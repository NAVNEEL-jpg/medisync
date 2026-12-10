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
import { EmergencyEvent, EmergencyEventType, EventLifecycleStatus, SimulationStatus } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      deviceId,
      patientId,
      clientEventId,
      eventType,
      eventStatus,
      motionMagnitude,
      heartRate,
      spO2,
      locationLabel,
      notes,
      timestamp,
      simulationStatus,
    } = body as {
      deviceId?: string;
      patientId?: string;
      clientEventId?: string;
      eventType?: EmergencyEventType;
      eventStatus?: EventLifecycleStatus;
      motionMagnitude?: number;
      heartRate?: number;
      spO2?: number;
      locationLabel?: string;
      notes?: string;
      timestamp?: string;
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
        endpoint: '/api/devices/events',
      });
      if (!authResult.ok) {
        return NextResponse.json({ error: authResult.error }, { status: authResult.status });
      }
      resolvedDeviceId = authResult.device.id;
      resolvedPatientId = authResult.device.patientId;
      resolvedSimulation = simulationStatus === 'SIMULATED' ? 'SIMULATED' : 'LIVE_HARDWARE';
    } else {
      // Allow ONLY authenticated dashboard simulation/test events (zero anonymous bypass)
      const userActor = await authenticateDashboardUser(req);
      if (!userActor) {
        await recordDeviceAuthLog({
          deviceId: resolvedDeviceId,
          endpoint: '/api/devices/events',
          outcome: 'INVALID_TOKEN',
          reason: 'Rejected unauthenticated /api/devices/events call (no Bearer device token or user session)',
        });
        return NextResponse.json(
          { error: 'Unauthorized: Valid device Bearer credential required.' },
          { status: 401 }
        );
      }
      if (isFirebaseAdminConfigured && adminDb && userActor.role !== 'ADMIN') {
        const access = await canActorAccessPatient(resolvedPatientId, userActor, {
          requireCaregiverVitalScope: true,
        });
        if (!access.allowed) {
          return NextResponse.json(
            { error: 'Forbidden: Not authorized to submit events for this patient.' },
            { status: 403 }
          );
        }
      }
      resolvedSimulation = 'SIMULATED';
    }

    const store = getStore();
    // Idempotent duplicate prevention for offline buffered retries
    const dedupeKey = clientEventId ? `${resolvedDeviceId}_${clientEventId.trim()}` : null;
    if (dedupeKey && store.eventKeys.has(dedupeKey)) {
      const existing = store.events.find(
        (ev) => ev.deviceId === resolvedDeviceId && ev.clientEventId === clientEventId?.trim()
      );
      return NextResponse.json({
        success: true,
        deduplicated: true,
        eventId: existing?.id || dedupeKey,
        message: 'Duplicate offline buffered event suppressed cleanly.',
      });
    }

    const type: EmergencyEventType = eventType || 'POTENTIAL_FALL';
    const isSos = type === 'MANUAL_SOS';
    const isFall = type === 'POTENTIAL_FALL' || type === 'SUSPECTED_FALL';
    const initialStatus: EventLifecycleStatus =
      eventStatus || (isSos ? 'ALERT_SENT' : isFall ? 'VERIFYING' : 'DETECTED');

    const eventTimestamp =
      timestamp && !isNaN(Date.parse(timestamp))
        ? new Date(timestamp).toISOString()
        : new Date().toISOString();

    // Automatic Medical Context Retrieval (Master README Section 10)
    const context = await resolveEmergencyMedicalContext(resolvedPatientId);

    const emergencyEvent: EmergencyEvent = {
      id: `EVT-${isSos ? 'SOS' : isFall ? 'FALL' : 'ALERT'}-${Date.now()}`,
      clientEventId: clientEventId?.trim(),
      patientId: resolvedPatientId,
      patientName: context.patientName || 'Registered CareLink Citizen',
      deviceId: resolvedDeviceId,
      eventType: type,
      severity: isSos ? 'CRITICAL' : isFall ? 'HIGH' : 'MODERATE',
      timestamp: eventTimestamp,
      status: initialStatus,
      simulationStatus: resolvedSimulation,
      vitalsSnapshot:
        heartRate || spO2
          ? {
              heartRate: heartRate ? Math.round(Number(heartRate)) : undefined,
              spO2: spO2 ? Math.round(Number(spO2)) : undefined,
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
      },
      // Honest notification delivery reporting (Master README Sec. 17)
      notifiedContacts: [
        {
          name: context.primaryContact || 'Primary Caregiver',
          phone: 'Masked in event log',
          role: 'PRIMARY_CAREGIVER',
          delivered: true,
          channelStatus: resolvedSimulation === 'SIMULATED' ? 'QUEUED_SIMULATED' : 'IN_APP_LOGGED',
        },
        {
          name: 'External SMS / WhatsApp Gateway',
          phone: 'Unconfigured in local environment',
          role: 'EXTERNAL_PROVIDER',
          delivered: false,
          channelStatus: 'PROVIDER_NOT_CONFIGURED',
        },
      ],
      stateHistory: [
        {
          status: 'DETECTED',
          timestamp: eventTimestamp,
          actor: resolvedDeviceId,
          note: `${type} raised (${resolvedSimulation})`,
        },
        ...(initialStatus !== 'DETECTED'
          ? [
              {
                status: initialStatus,
                timestamp: new Date().toISOString(),
                actor: 'MediSync Backend Policy Engine',
                note: isSos
                  ? 'Manual SOS prioritized immediately for caregiver alert view'
                  : 'Verification countdown / confirmation window active',
              },
            ]
          : []),
      ],
      notes:
        notes ||
        (isFall
          ? `Potential fall pattern flagged (${motionMagnitude ? motionMagnitude + 'g' : 'IMU event'}). Distinct from confirmed emergency.`
          : 'CareLink device event stored with patient medical context.'),
    };

    store.events.unshift(emergencyEvent);
    if (dedupeKey) store.eventKeys.add(dedupeKey);

    const device = store.devices.get(resolvedDeviceId);
    if (device) {
      device.lastSeen = new Date().toISOString();
      device.connectionStatus = 'ONLINE';
      device.status = isSos ? 'EMERGENCY_SOS' : isFall ? 'SUSPECTED_FALL' : 'ONLINE';
      await persistDeviceToBackend(device);
    }

    recordEmergencyEvent(emergencyEvent);

    if (isFirebaseAdminConfigured && adminDb) {
      try {
        await adminDb.collection('emergencyEvents').doc(emergencyEvent.id).set(emergencyEvent);
      } catch (err) {
        console.warn('[MediSync] Failed storing emergency event in Firestore:', err);
      }
    }

    // Notice: Backend retrieves medical context for authorized dashboards ONLY.
    // The response sent back to ESP32 contains NO patient medical history (Section 10 & 30.5).
    return NextResponse.json({
      success: true,
      eventId: emergencyEvent.id,
      eventType: emergencyEvent.eventType,
      eventStatus: emergencyEvent.status,
      simulationStatus: emergencyEvent.simulationStatus,
      contextLinked: true,
      timestamp: emergencyEvent.timestamp,
      message: 'Event authenticated, deduplicated, linked to emergency medical context, and published to authorized dashboards.',
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    return NextResponse.json(
      { error: err.message || 'Error processing hardware event.' },
      { status: 500 }
    );
  }
}
