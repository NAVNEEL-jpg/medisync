'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import {
  CareLinkDevice,
  DeviceTelemetry,
  EmergencyEvent,
} from '@/lib/types';
import {
  INITIAL_CARELINK_DEVICES,
  INITIAL_DEVICE_TELEMETRY,
  INITIAL_EMERGENCY_EVENTS,
  acknowledgeEmergencyEvent as persistMockAck,
  recordEmergencyEvent as persistMockEvent,
  saveCareLinkDevice as persistMockDevice,
} from '@/lib/mockDatabase';
import { useAuth } from '@/context/AuthContext';

export type SimulationScenarioId =
  | 'normal-day'
  | 'elevated-hr'
  | 'low-spo2'
  | 'suspected-fall'
  | 'manual-sos'
  | 'missed-medication'
  | 'high-glucose-lab';

export interface SimulationScenarioSpec {
  id: SimulationScenarioId;
  label: string;
  pendantBadge: string;
  severity: 'NORMAL' | 'WARN' | 'CRITICAL';
  bpm: number;
  spo2: number;
  motionG: number;
  glucoseMgDl: number;
  caregiverNote: string;
  erHeadline: string;
  aiInsight: string;
  pendantMode: 'standby' | 'sos' | 'fall';
}

export const SIMULATION_SCENARIOS: SimulationScenarioSpec[] = [
  {
    id: 'normal-day',
    label: 'Normal Day',
    pendantBadge: 'Standby Calm',
    severity: 'NORMAL',
    bpm: 74,
    spo2: 98,
    motionG: 1.01,
    glucoseMgDl: 112,
    caregiverNote: 'Morning medication confirmed. Resting chest baseline steady.',
    erHeadline: 'Routine longitudinal sync · No active trauma alert.',
    aiInsight:
      'DEMO INSIGHT: Simulated daytime resting baseline within target range.',
    pendantMode: 'standby',
  },
  {
    id: 'elevated-hr',
    label: 'Elevated HR',
    pendantBadge: 'Heart Rate Spike',
    severity: 'WARN',
    bpm: 124,
    spo2: 96,
    motionG: 1.15,
    glucoseMgDl: 118,
    caregiverNote: 'Resting pulse elevated at 124 bpm over two samples. Suggest voice check-in.',
    erHeadline: 'Monitor tachycardia trend against beta-blocker schedule.',
    aiInsight:
      'DEMO INSIGHT: Sustained HR rise (>115 bpm at rest) flagged for clinician review.',
    pendantMode: 'fall',
  },
  {
    id: 'low-spo2',
    label: 'Low SpO2',
    pendantBadge: 'Desaturation Warning',
    severity: 'WARN',
    bpm: 96,
    spo2: 88,
    motionG: 0.98,
    glucoseMgDl: 115,
    caregiverNote: 'MAX30102 sample shows 88% SpO2. Prompt finger seating re-check.',
    erHeadline: 'Low oxygenation alert — verify respiratory status on intake.',
    aiInsight:
      'DEMO INSIGHT: Check pulse oximeter contact quality before escalating hypoxia protocol.',
    pendantMode: 'fall',
  },
  {
    id: 'suspected-fall',
    label: 'Suspected Fall',
    pendantBadge: 'Fall Verification (10s)',
    severity: 'CRITICAL',
    bpm: 108,
    spo2: 94,
    motionG: 2.84,
    glucoseMgDl: 119,
    caregiverNote: 'Sudden 2.84G free-fall + impact detected. 10s cancel countdown elapsed.',
    erHeadline: 'Suspected fall intake ready · Check trauma / head-injury contraindications.',
    aiInsight:
      'DEMO INSIGHT: Potential Fall stays distinct from Manual SOS until countdown confirms.',
    pendantMode: 'fall',
  },
  {
    id: 'manual-sos',
    label: 'Manual SOS',
    pendantBadge: 'SOS Button Pressed',
    severity: 'CRITICAL',
    bpm: 118,
    spo2: 93,
    motionG: 1.08,
    glucoseMgDl: 122,
    caregiverNote: 'Direct ESP32 Wi-Fi SOS button triggered from residential wing.',
    erHeadline: 'MANUAL SOS ACTIVE · Critical Allergy: Penicillin (Anaphylaxis) · Blood O-.',
    aiInsight:
      'DEMO INSIGHT: Physical tactile switch bypasses phone lockscreens via direct TLS call.',
    pendantMode: 'sos',
  },
  {
    id: 'missed-medication',
    label: 'Missed Medication',
    pendantBadge: 'Voice Chime Due',
    severity: 'WARN',
    bpm: 79,
    spo2: 97,
    motionG: 1.0,
    glucoseMgDl: 126,
    caregiverNote: 'Morning Metformin reminder unconfirmed after spoken Hindi/Bengali chimes.',
    erHeadline: 'Medication adherence flag logged in longitudinal timeline.',
    aiInsight:
      'DEMO INSIGHT: Caregiver notification nudges gentle family check-in.',
    pendantMode: 'standby',
  },
  {
    id: 'high-glucose-lab',
    label: 'High Glucose Lab',
    pendantBadge: 'Lab Sync Advisory',
    severity: 'WARN',
    bpm: 84,
    spo2: 97,
    motionG: 1.03,
    glucoseMgDl: 248,
    caregiverNote: 'Simulated post-meal glucose lab uploaded at 248 mg/dL.',
    erHeadline: 'Elevated metabolic marker (248 mg/dL) attached to FHIR chart.',
    aiInsight:
      'DEMO INSIGHT: Educational nutrition note prepared (Non-prescribing AI boundary).',
    pendantMode: 'standby',
  },
];

interface TelemetryContextValue {
  device: CareLinkDevice | null;
  telemetry: DeviceTelemetry[];
  events: EmergencyEvent[];
  scenarioId: SimulationScenarioId;
  activeScenario: SimulationScenarioSpec;
  caregiverAckedScenario: boolean;
  setScenarioId: (id: SimulationScenarioId) => void;
  acknowledgeScenarioSimulation: () => void;
  setDevice: (device: CareLinkDevice | null) => void;
  pairDevice: (device: CareLinkDevice) => void;
  triggerSos: (params: {
    patientId: string;
    patientName: string;
    reason?: string;
  }) => Promise<EmergencyEvent>;
  acknowledgeEvent: (eventId: string, actorName: string, note?: string) => Promise<void>;
}

const TelemetryContext = createContext<TelemetryContextValue | undefined>(
  undefined
);

export function TelemetryProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [device, setDeviceState] = useState<CareLinkDevice | null>(
    () => INITIAL_CARELINK_DEVICES[0] || null
  );
  const [telemetry, setTelemetry] = useState<DeviceTelemetry[]>(
    () => INITIAL_DEVICE_TELEMETRY
  );
  const [events, setEvents] = useState<EmergencyEvent[]>(
    () => INITIAL_EMERGENCY_EVENTS
  );
  const [scenarioId, setScenarioIdState] =
    useState<SimulationScenarioId>('manual-sos');
  const [caregiverAckedScenario, setCaregiverAckedScenario] = useState(false);

  const activeScenario =
    SIMULATION_SCENARIOS.find((s) => s.id === scenarioId) ||
    SIMULATION_SCENARIOS[0];

  const setScenarioId = useCallback((id: SimulationScenarioId) => {
    setScenarioIdState(id);
    setCaregiverAckedScenario(false);
    const spec =
      SIMULATION_SCENARIOS.find((s) => s.id === id) || SIMULATION_SCENARIOS[0];
    setTelemetry((prev) => [
      {
        id: `sim-tel-${Date.now()}`,
        deviceId: prev[0]?.deviceId || 'CARELINK-ESP32-001',
        patientId: prev[0]?.patientId || 'MS-IND-89421',
        timestamp: new Date().toISOString(),
        heartRate: spec.bpm,
        spO2: spec.spo2,
        motionMagnitude: spec.motionG,
        fallSuspected: id === 'suspected-fall',
        batteryLevel: prev[0]?.batteryLevel || 86,
        status:
          id === 'manual-sos'
            ? 'EMERGENCY_SOS'
            : id === 'suspected-fall'
            ? 'SUSPECTED_FALL'
            : 'ONLINE',
        source: 'SIMULATOR',
        simulationStatus: 'SIMULATED',
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const acknowledgeScenarioSimulation = useCallback(() => {
    setCaregiverAckedScenario(true);
  }, []);

  const pairDevice = useCallback((nextDevice: CareLinkDevice) => {
    persistMockDevice(nextDevice);
    setDeviceState(nextDevice);
  }, []);

  const triggerSos = useCallback(
    async ({
      patientId,
      patientName,
      reason = 'Simulated Emergency SOS Trigger',
    }: {
      patientId: string;
      patientName: string;
      reason?: string;
    }): Promise<EmergencyEvent> => {
      const targetDevice = device || INITIAL_CARELINK_DEVICES[0];
      const testSos: EmergencyEvent = {
        id: `evt-${Date.now()}`,
        deviceId: targetDevice?.id || 'CARELINK-ESP32-001',
        patientId,
        patientName,
        eventType: 'MANUAL_SOS',
        severity: 'CRITICAL',
        status: 'ACTIVE',
        simulationStatus: 'SIMULATED',
        timestamp: new Date().toISOString(),
        vitalsSnapshot: {
          heartRate: telemetry[0]?.heartRate || 114,
          spO2: telemetry[0]?.spO2 || 95,
        },
        location: {
          label: `${reason} (Simulated Beacon)`,
          lat: 28.5355,
          lng: 77.391,
        },
        notifiedContacts: [
          {
            name: 'Caregiver Circle',
            phone: '+91 98765 43210',
            role: 'PRIMARY',
            delivered: false,
            channelStatus: 'QUEUED_SIMULATED',
          },
        ],
      };

      persistMockEvent(testSos);
      setEvents((prev) => [testSos, ...prev]);
      setScenarioIdState('manual-sos');

      try {
        await fetch('/api/devices/sos', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-medisync-uid': user?.uid || 'demo-patient-01',
            'x-medisync-role': user?.role || 'PATIENT',
          },
          body: JSON.stringify(testSos),
        });
      } catch {
        // Local simulation state remains recorded
      }

      return testSos;
    },
    [device, telemetry, user]
  );

  const acknowledgeEvent = useCallback(
    async (eventId: string, actorName: string, note = 'Acknowledged in portal') => {
      persistMockAck(eventId, actorName, note);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                status: 'RESOLVED',
                acknowledgedBy: actorName,
                acknowledgedAt: new Date().toISOString(),
                resolutionNotes: note,
              }
            : ev
        )
      );

      try {
        await fetch(`/api/events/${encodeURIComponent(eventId)}/acknowledge`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-medisync-uid': user?.uid || 'demo-caregiver-01',
            'x-medisync-role': user?.role || 'CAREGIVER',
          },
          body: JSON.stringify({ status: 'RESOLVED', notes: note }),
        });
      } catch {
        // Fallback already persisted locally
      }
    },
    [user]
  );

  return (
    <TelemetryContext.Provider
      value={{
        device,
        telemetry,
        events,
        scenarioId,
        activeScenario,
        caregiverAckedScenario,
        setScenarioId,
        acknowledgeScenarioSimulation,
        setDevice: setDeviceState,
        pairDevice,
        triggerSos,
        acknowledgeEvent,
      }}
    >
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry(): TelemetryContextValue {
  const ctx = useContext(TelemetryContext);
  if (!ctx) {
    throw new Error('useTelemetry must be used within a TelemetryProvider');
  }
  return ctx;
}
