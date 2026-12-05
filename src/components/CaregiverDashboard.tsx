'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { HardwarePodView } from '@/components/three/HardwarePodView';
import {
  PatientProfile,
  CareLinkDevice,
  DeviceTelemetry,
  EmergencyEvent,
} from '@/lib/types';
import {
  INITIAL_PATIENTS,
  getCareLinkDeviceForPatient,
  getDeviceTelemetry,
  getEmergencyEvents,
  acknowledgeEmergencyEvent,
} from '@/lib/mockDatabase';
import {
  HeartPulse,
  ShieldAlert,
  Battery,
  MapPin,
  PhoneCall,
  CheckCircle2,
  UserCheck,
  Volume2,
  BellRing,
  Pill,
  Activity,
  Lock,
  RefreshCw,
  Clock,
} from 'lucide-react';

export function CaregiverDashboard() {
  const { user } = useAuth();
  const [selectedPatient, setSelectedPatient] = useState<PatientProfile>(INITIAL_PATIENTS[0]);
  const [device, setDevice] = useState<CareLinkDevice | undefined>(undefined);
  const [telemetry, setTelemetry] = useState<DeviceTelemetry[]>([]);
  const [emergencyEvents, setEmergencyEvents] = useState<EmergencyEvent[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [voiceFeedbackSent, setVoiceFeedbackSent] = useState(false);

  const [permissions, setPermissions] = useState<
    Array<'VIEW_VITALS' | 'RECEIVE_SOS' | 'VIEW_MEDICATIONS' | 'FULL_RECORDS'>
  >(['VIEW_VITALS', 'RECEIVE_SOS', 'VIEW_MEDICATIONS']);

  const refreshData = () => {
    setIsRefreshing(true);
    const dev = getCareLinkDeviceForPatient(selectedPatient.id);
    setDevice(dev);
    setTelemetry(getDeviceTelemetry(dev?.id));
    setEmergencyEvents(getEmergencyEvents(selectedPatient.id));
    setTimeout(() => setIsRefreshing(false), 350);
  };

  useEffect(() => {
    refreshData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatient]);

  const handleAcknowledgeAlert = async (eventId: string) => {
    acknowledgeEmergencyEvent(
      eventId,
      `${user?.displayName || 'Ananya Sharma'} (Caregiver)`,
      'Checked on patient. Reassurance spoken prompt dispatched and safety confirmed.'
    );
    try {
      await fetch(`/api/events/${encodeURIComponent(eventId)}/acknowledge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-medisync-uid': user?.uid || 'demo-caregiver-01',
          'x-medisync-role': user?.role || 'CAREGIVER',
        },
        body: JSON.stringify({
          status: 'RESOLVED',
          notes: 'Caregiver verified status and spoke reassurance.',
        }),
      });
    } catch {
      // fallback already persisted locally
    }
    refreshData();
  };

  const handlePingPatientVoice = () => {
    setVoiceFeedbackSent(true);
    setTimeout(() => setVoiceFeedbackSent(false), 4000);
  };

  const latestTelemetry = telemetry[0];
  const activeAlerts = emergencyEvents.filter((e) => e.status === 'ACTIVE');

  return (
    <div className="w-full space-y-6 font-body text-[#17383a]">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#dbe3dd]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#366f68]">
            <UserCheck className="w-3.5 h-3.5" />
            Shared Care Circle · Consent Network
          </span>
          <h1 className="font-serif font-normal text-[30px] sm:text-[36px] text-[#17383a] leading-tight mt-0.5">
            Caregiver Command Desk
          </h1>
          <p className="text-[13px] text-[#536b60] mt-0.5">
            Remote monitoring for dependent family members connected via MediSync CareLink.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setConsentModalOpen(true)}
            className="min-h-[40px] px-4 py-2 rounded-full bg-white border border-[#bacbc1] hover:border-[#366f68] text-[12px] font-semibold text-[#17383a] inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#366f68]" />
            <span>Consent Controls ({permissions.length})</span>
          </button>

          <button
            type="button"
            onClick={refreshData}
            className="min-h-[40px] min-w-[40px] p-2.5 rounded-full bg-white border border-[#bacbc1] hover:border-[#366f68] text-[#17383a] inline-flex items-center justify-center transition cursor-pointer"
            title="Refresh live device telemetry"
            aria-label="Refresh telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#366f68]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Patient Selection Strip */}
      <div className="rounded-[18px] p-4 bg-[#fafbf8] border border-[#dbe3dd] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-semibold text-[#536b60] mr-1">Monitoring:</span>
          {INITIAL_PATIENTS.slice(0, 3).map((pat) => {
            const active = selectedPatient.id === pat.id;
            return (
              <button
                key={pat.id}
                type="button"
                onClick={() => setSelectedPatient(pat)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition cursor-pointer border ${
                  active
                    ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                    : 'bg-white text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
                }`}
              >
                {pat.fullName}
              </button>
            );
          })}
        </div>

        <span className="text-[12px] text-[#536b60] tnum">
          Consent Audit ID: {selectedPatient.abhaId || '91-4821-3390'}
        </span>
      </div>

      {/* Active Emergency Alert Banner (Coral Focal Surface when Triggered) */}
      {activeAlerts.length > 0 ? (
        <div className="rounded-[20px] p-5 bg-[#f5e4dc] border-2 border-[#df6657] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[#df6657] text-white flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#9b2c1f]">
                  Active SOS / Fall Event ({activeAlerts.length})
                </span>
                <h2 className="font-display font-bold text-[16px] text-[#7c2318]">
                  {activeAlerts[0].eventType.replace('_', ' ')} reported for {selectedPatient.fullName}
                </h2>
                <p className="text-[13px] text-[#9b2c1f] mt-0.5">
                  Location: {activeAlerts[0].location?.label || 'Sector 18 Residence Beacon'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${selectedPatient.mobileNumber || '108'}`}
                className="min-h-[40px] px-4 py-2 rounded-full bg-white text-[#9b2c1f] border border-[#f2b7ad] hover:bg-[#fdf0ec] text-[12px] font-bold inline-flex items-center gap-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Call Patient</span>
              </a>
              <button
                type="button"
                onClick={() => handleAcknowledgeAlert(activeAlerts[0].id)}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[12px] font-bold cursor-pointer"
              >
                Acknowledge &amp; Resolve Alert
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-[18px] p-4 bg-[#e5f1ec] border border-[#b5d9ca] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#164e3e] text-[13px] font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>No active SOS emergencies for {selectedPatient.fullName}. CareLink node resting calmly.</span>
          </div>
          <span className="text-[12px] text-[#164e3e] font-medium tnum">
            {emergencyEvents.length} historical logs archived
          </span>
        </div>
      )}

      {/* Main Three-Card Caregiver Grid */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Column 1: Wearable Hardware & Live Vitals (5 cols) */}
        <div className="lg:col-span-5 rounded-[22px] p-6 bg-[#163638] text-[#f2eee4] space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9ad0c6]">
                CareLink Wearable Unit
              </span>
              <h2 className="font-serif text-[26px] text-[#f2eee4] mt-0.5">
                {device?.deviceModel || 'ESP32-WROOM-32D CareLink Pendant'}
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-[#9ad0c6] tnum inline-flex items-center gap-1.5">
              <Battery className="w-3.5 h-3.5" />
              {device?.batteryLevel ?? 86}%
            </span>
          </div>

          <HardwarePodView
            deviceId={device?.id || 'CARELINK-ESP32-001'}
            status={
              activeAlerts.length > 0
                ? activeAlerts[0].eventType === 'SUSPECTED_FALL' ||
                  activeAlerts[0].eventType === 'POTENTIAL_FALL'
                  ? 'FALL_DETECTED'
                  : 'SOS_TRIGGERED'
                : device?.status === 'OFFLINE'
                ? 'OFFLINE'
                : 'ONLINE'
            }
            batteryLevel={device?.batteryLevel ?? 86}
            bpm={latestTelemetry?.heartRate ?? selectedPatient.vitals.heartRate ?? 74}
            spo2={latestTelemetry?.spO2 ?? selectedPatient.vitals.spO2 ?? 98}
            isSimulated={device?.simulationStatus !== 'LIVE_HARDWARE'}
            className="h-[205px]"
          />

          <div className="grid grid-cols-2 gap-3 tnum">
            <div className="p-4 rounded-[16px] bg-[#102e31] border border-white/10">
              <span className="text-[11px] uppercase tracking-wider text-[#9ad0c6] block">
                Heart Rate
              </span>
              <p className="text-[32px] font-display font-bold text-white leading-none mt-1.5">
                {latestTelemetry?.heartRate ?? selectedPatient.vitals.heartRate ?? 74}
              </p>
              <span className="text-[12px] text-[#b4ccc8] mt-1 block">beats / min</span>
            </div>

            <div className="p-4 rounded-[16px] bg-[#102e31] border border-white/10">
              <span className="text-[11px] uppercase tracking-wider text-[#9ad0c6] block">
                Blood Oxygen
              </span>
              <p className="text-[32px] font-display font-bold text-white leading-none mt-1.5">
                {latestTelemetry?.spO2 ?? selectedPatient.vitals.spO2 ?? 98}%
              </p>
              <span className="text-[12px] text-[#b4ccc8] mt-1 block">SpO2 optical</span>
            </div>
          </div>

          <div className="p-3.5 rounded-[14px] bg-white/[0.06] border border-white/10 text-[12px] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#c7dfd5]">
              <MapPin className="w-4 h-4 text-[#9ad0c6] shrink-0" />
              <span>{emergencyEvents[0]?.location?.label || 'Home Wing Beacon · GPS Ready'}</span>
            </div>
            <span className="text-[#9ad0c6] font-semibold shrink-0">{device?.status || 'ONLINE'}</span>
          </div>

          <button
            type="button"
            onClick={handlePingPatientVoice}
            className="w-full min-h-[42px] rounded-full bg-[#f2eee4] text-[#17383a] hover:bg-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-[#366f68]" />
            <span>
              {voiceFeedbackSent
                ? 'Voice reassurance chime spoken on pendant'
                : 'Send Calm Voice Reassurance to Pendant'}
            </span>
          </button>
        </div>

        {/* Column 2: Care Contacts & Meds + Alert History (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Emergency Coordination */}
          <div className="rounded-[20px] p-5 bg-[#fafbf8] border border-[#dbe3dd] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[24px] text-[#17383a] flex items-center gap-2">
                <BellRing className="w-5 h-5 text-[#366f68]" />
                <span>Care Circle &amp; Physician Escalation</span>
              </h2>
              <span className="text-[12px] font-semibold text-[#536b60]">Verified contacts</span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-[13px]">
              <div className="p-4 rounded-[14px] bg-white border border-[#dbe3dd] flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-[#17383a]">{selectedPatient.fullName}</p>
                  <p className="text-[12px] text-[#536b60] mt-0.5">
                    Primary Dependent · {selectedPatient.bloodGroup}
                  </p>
                </div>
                <a
                  href={`tel:${selectedPatient.mobileNumber || '9876543210'}`}
                  className="min-h-[36px] px-3 py-1.5 rounded-full bg-[#edf2ed] border border-[#dbe3dd] text-[#17383a] font-semibold text-[12px] inline-flex items-center gap-1"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-[#366f68]" />
                  Call
                </a>
              </div>

              <div className="p-4 rounded-[14px] bg-white border border-[#dbe3dd] flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-[#17383a]">Dr. Vivek Mehra</p>
                  <p className="text-[12px] text-[#536b60] mt-0.5">ER Trauma Attending</p>
                </div>
                <a
                  href="tel:108"
                  className="min-h-[36px] px-3 py-1.5 rounded-full bg-[#df6657] text-white font-semibold text-[12px] inline-flex items-center gap-1"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  108 ER
                </a>
              </div>
            </div>
          </div>

          {/* Medication Adherence */}
          <div className="rounded-[20px] p-5 bg-[#fafbf8] border border-[#dbe3dd] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[24px] text-[#17383a] flex items-center gap-2">
                <Pill className="w-5 h-5 text-[#366f68]" />
                <span>Medication Schedule Status</span>
              </h2>
              <span className="text-[12px] font-semibold text-[#164e3e] bg-[#e5f1ec] px-2.5 py-0.5 rounded-full">
                {permissions.includes('VIEW_MEDICATIONS') ? 'Consent Granted' : 'Restricted'}
              </span>
            </div>

            {permissions.includes('VIEW_MEDICATIONS') ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {(selectedPatient.prescriptions.length > 0
                  ? selectedPatient.prescriptions.slice(0, 4).map((p) => ({
                      name: p.medicationName,
                      dosage: p.dosage,
                      frequency: p.frequency,
                    }))
                  : [
                      { name: 'Metformin 500mg', dosage: 'After Breakfast', frequency: 'OD' },
                      { name: 'Atorvastatin 10mg', dosage: 'Bedtime', frequency: 'HS' },
                    ]
                ).map((med, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-[14px] bg-white border border-[#dbe3dd] flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-[13px] text-[#17383a]">{med.name}</p>
                      <p className="text-[11px] text-[#536b60]">
                        {med.dosage} · {med.frequency}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e5f1ec] text-[#164e3e] text-[11px] font-semibold">
                      Scheduled
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-[#536b60] p-3 rounded-xl bg-white border border-[#dbe3dd]">
                Enable VIEW_MEDICATIONS under Consent Controls to inspect adherence details.
              </p>
            )}
          </div>

          {/* Event Timeline */}
          <div className="rounded-[20px] p-5 bg-[#fafbf8] border border-[#dbe3dd] space-y-3">
            <h2 className="font-serif text-[24px] text-[#17383a] flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#366f68]" />
              <span>Recent Hardware &amp; Alert Timeline</span>
            </h2>

            {emergencyEvents.length === 0 ? (
              <p className="text-[13px] text-[#536b60] p-3 rounded-xl bg-white border border-[#dbe3dd]">
                No emergency events logged for this patient today.
              </p>
            ) : (
              <div className="space-y-2.5">
                {emergencyEvents.slice(0, 4).map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-[14px] bg-white border border-[#dbe3dd] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            ev.status === 'ACTIVE'
                              ? 'bg-[#f5e4dc] text-[#9b2c1f]'
                              : 'bg-[#e5f1ec] text-[#164e3e]'
                          }`}
                        >
                          {ev.status}
                        </span>
                        <span className="font-bold text-[13px] text-[#17383a]">
                          {ev.eventType.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#536b60] mt-1">
                        {ev.notes || ev.location?.label || 'CareLink event recorded'}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#536b60] tnum inline-flex items-center gap-1 shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(ev.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Consent Permissions Modal */}
      {consentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102e31]/45 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Caregiver Consent Controls"
            className="w-full max-w-md rounded-[22px] bg-[#fafbf8] border border-[#dbe3dd] p-6 shadow-[var(--shadow-xl)] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#dbe3dd] pb-3">
              <h3 className="font-serif text-[24px] text-[#17383a]">Consent Scope Matrix</h3>
              <button
                type="button"
                onClick={() => setConsentModalOpen(false)}
                className="px-3 py-1 rounded-full bg-[#edf2ed] text-[#17383a] text-[12px] font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  { id: 'VIEW_VITALS', label: 'Live Heart Rate & SpO2 Telemetry' },
                  { id: 'RECEIVE_SOS', label: 'Immediate SOS & Fall Dispatch' },
                  { id: 'VIEW_MEDICATIONS', label: 'Daily Medication Schedule' },
                  { id: 'FULL_RECORDS', label: 'Diagnostic & Discharge Documents' },
                ] as const
              ).map((perm) => {
                const enabled = permissions.includes(perm.id);
                return (
                  <label
                    key={perm.id}
                    className="flex items-center justify-between p-3 rounded-[12px] bg-white border border-[#dbe3dd] cursor-pointer text-[13px]"
                  >
                    <span className="font-semibold text-[#17383a]">{perm.label}</span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() =>
                        setPermissions((prev) =>
                          prev.includes(perm.id)
                            ? prev.filter((p) => p !== perm.id)
                            : [...prev, perm.id]
                        )
                      }
                      className="w-4 h-4 accent-[#17383a]"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
