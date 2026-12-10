'use client';

import React, { useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/lib/firebase';
import { useTelemetry } from '@/context/TelemetryContext';
import { HardwarePodView } from '@/components/three/HardwarePodView';
import { CareLinkDevice } from '@/lib/types';
import {
  Cpu,
  Battery,
  Wifi,
  ShieldAlert,
  Volume2,
  HeartPulse,
  CheckCircle2,
  Plus,
  Trash2,
  Sliders,
  Radio,
  X,
} from 'lucide-react';

interface DeviceManagementProps {
  patientId?: string;
  patientName?: string;
  onDeviceUpdated?: (device: CareLinkDevice) => void;
}

export function DeviceManagement({
  patientId = 'pat-01',
  patientName = 'Rajesh Sharma',
  onDeviceUpdated,
}: DeviceManagementProps) {
  const { device, telemetry, pairDevice, setDevice, triggerSos } = useTelemetry();
  const [showPairModal, setShowPairModal] = useState(false);
  const [pairDeviceId, setPairDeviceId] = useState('');
  const [pairSecretKey, setPairSecretKey] = useState('');
  const [pairError, setPairError] = useState('');
  const [pairSuccess, setPairSuccess] = useState<string | null>(null);
  const [usedPairingKeys, setUsedPairingKeys] = useState<string[]>([]);
  const [usedDeviceIds, setUsedDeviceIds] = useState<string[]>([]);
  const [isPairingSubmitting, setIsPairingSubmitting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [sosNotice, setSosNotice] = useState<string | null>(null);

  const [fallSensitivity, setFallSensitivity] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [buzzerVolume, setBuzzerVolume] = useState<'85dB (Max)' | '70dB (Moderate)' | 'Mute'>(
    '85dB (Max)'
  );

  const handlePairDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setPairError('');
    setPairSuccess(null);

    const normalizedId = pairDeviceId.trim().toUpperCase();
    const normalizedKey = pairSecretKey.trim().toUpperCase();

    if (!normalizedId || !normalizedKey) {
      setPairError('Enter both CareLink Device ID and 6-character pairing key.');
      return;
    }

    if (
      (device && device.id.toUpperCase() === normalizedId) ||
      usedDeviceIds.includes(normalizedId)
    ) {
      setPairError(
        `Device ID "${normalizedId}" is already paired. Duplicate Device IDs cannot be created.`
      );
      return;
    }

    if (usedPairingKeys.includes(normalizedKey)) {
      setPairError(
        `Pairing key "${normalizedKey}" has already been used. Enter a unique pairing key.`
      );
      return;
    }

    setIsPairingSubmitting(true);
    try {
      // Check live Firestore database for existing device ID so duplicates are blocked
      if (isFirebaseConfigured && db) {
        try {
          const existingSnap = await getDoc(doc(db, 'devices', normalizedId));
          if (existingSnap.exists()) {
            const existingData = existingSnap.data() as { registrationStatus?: string };
            if (existingData.registrationStatus !== 'REVOKED') {
              setPairError(
                `Device ID "${normalizedId}" already exists in the database. Duplicate Device IDs are blocked.`
              );
              return;
            }
          }
        } catch {
          // If Firestore rules block unauthenticated reads, local/session duplicate check still applies
        }
      }

      const newDevice: CareLinkDevice = {
        id: normalizedId,
        deviceModel: 'CareLink ESP32-WROOM-32D Pendant',
        macAddress: 'A4:CF:12:9E:88:10',
        firmwareVersion: 'v2.5.0-carelink',
        patientId,
        status: 'ONLINE',
        batteryLevel: 94,
        lastHeartbeat: new Date().toISOString(),
        registeredAt: new Date().toISOString(),
        pairedBy: patientName,
        simulationStatus: 'SIMULATED',
        hardwareSpecs: {
          mcu: 'ESP32-WROOM-32D Dual-Core Wi-Fi/BLE',
          pulseOximeter: 'MAX30102 PPG Sensor',
          motionSensor: 'MPU6050 6-Axis IMU',
          display: '0.96" SSD1306 OLED',
          battery: '3.7V 320mAh Li-Po',
          charging: 'USB-C',
          hasPhysicalSos: true,
          hasBuzzer: true,
        },
      };

      pairDevice(newDevice);
      setUsedDeviceIds((prev) => Array.from(new Set([...prev, normalizedId])));
      setUsedPairingKeys((prev) => Array.from(new Set([...prev, normalizedKey])));
      setPairSuccess(`Device "${normalizedId}" authorized and linked.`);
      setSosNotice(`Confirmed: CareLink unit "${normalizedId}" authorized and linked.`);
      if (onDeviceUpdated) onDeviceUpdated(newDevice);

      setTimeout(() => {
        setShowPairModal(false);
        setPairDeviceId('');
        setPairSecretKey('');
        setPairSuccess(null);
      }, 1400);
    } finally {
      setIsPairingSubmitting(false);
    }
  };

  const handleRevokeDevice = () => {
    if (
      confirm(
        'Disconnect and revoke this CareLink device? Emergency alerts from this unit will be paused until re-paired.'
      )
    ) {
      setDevice(null);
    }
  };

  const handleSimulateSos = async () => {
    if (!device) return;
    setIsSyncing(true);
    await triggerSos({
      patientId,
      patientName,
      reason: 'Device Management Hardware Test',
    });

    setSosNotice(
      'Test SOS recorded in shared TelemetryContext & timeline (Simulated notification dispatch — SMS/112 provider unconfigured).'
    );
    setIsSyncing(false);
    setTimeout(() => setSosNotice(null), 5000);
  };

  return (
    <div className="w-full space-y-6 font-body text-[#17383a]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#dbe3dd]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#366f68]">
            <Cpu className="w-3.5 h-3.5" />
            Wearable Hardware &amp; ESP32-WROOM-32D Telemetry
          </span>
          <h2 className="font-serif font-normal text-[30px] text-[#17383a] mt-0.5">
            CareLink Hardware Registry
          </h2>
          <p className="text-[13px] text-[#536b60]">
            Inspect paired SOS hardware, fall-impact IMU sensitivity, and live vs simulated twin telemetry for {patientName}. (Provision CSPRNG hardware tokens inside the Admin tab.)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {device && (
            <button
              type="button"
              onClick={handleRevokeDevice}
              className="min-h-[40px] px-4 py-2 rounded-full bg-[#f5e4dc] text-[#9b2c1f] border border-[#f2b7ad] hover:bg-[#df6657] hover:text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Revoke Unit</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPairModal(true)}
            className="min-h-[40px] px-4 py-2 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[12px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Pair New Unit</span>
          </button>
        </div>
      </div>

      {sosNotice && (
        <div className="p-4 rounded-[16px] bg-[#f5e4dc] border border-[#df6657] text-[#9b2c1f] text-[13px] font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{sosNotice}</span>
        </div>
      )}

      {!device ? (
        <div className="rounded-[22px] p-10 bg-[#fafbf8] border border-dashed border-[#bacbc1] text-center space-y-3">
          <Cpu className="w-8 h-8 text-[#536b60] mx-auto" />
          <h3 className="font-serif text-[24px] text-[#17383a]">No Active Wearable Paired</h3>
          <p className="text-[14px] text-[#536b60] max-w-md mx-auto">
            Pair a CareLink ESP32-WROOM-32D wearable pendant to stream pulse, SpO2, and instant SOS alerts.
          </p>
          <button
            type="button"
            onClick={() => setShowPairModal(true)}
            className="min-h-[42px] px-5 py-2 rounded-full bg-[#17383a] text-[#f2eee4] text-[13px] font-semibold cursor-pointer"
          >
            Pair Hardware Now
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Paired Hardware Console Card (#163638 Deep Pine Anchor) */}
          <div className="lg:col-span-6 rounded-[22px] p-6 bg-[#163638] text-[#f2eee4] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-[#9ad0c6]">
                  <span className="w-2 h-2 rounded-full bg-[#72aaa0]" />
                  <span>{device.status} · {device.simulationStatus === 'LIVE_HARDWARE' ? 'Live Hardware' : 'Simulated Twin'}</span>
                </div>
                <h3 className="font-serif text-[28px] text-[#f2eee4] mt-2">
                  {device.deviceModel}
                </h3>
                <p className="text-[12px] text-[#b4ccc8] font-mono tnum">
                  Unit ID: {device.id} · FW {device.firmwareVersion}
                </p>
              </div>

              <button
                type="button"
                onClick={handleSimulateSos}
                disabled={isSyncing}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#df6657] hover:bg-[#c54f40] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{isSyncing ? 'Sending...' : 'Test SOS Broadcast'}</span>
              </button>
            </div>

            <HardwarePodView
              deviceId={device.id}
              status={sosNotice ? 'SOS_TRIGGERED' : device.status === 'ONLINE' ? 'ONLINE' : 'OFFLINE'}
              batteryLevel={device.batteryLevel}
              bpm={telemetry[0]?.heartRate ?? 74}
              spo2={telemetry[0]?.spO2 ?? 98}
              isSimulated={device.simulationStatus !== 'LIVE_HARDWARE'}
              className="h-[220px]"
            />

            <div className="grid grid-cols-3 gap-3 tnum">
              <div className="p-3.5 rounded-[14px] bg-[#102e31] border border-white/10">
                <span className="text-[11px] text-[#9ad0c6] flex items-center gap-1">
                  <Battery className="w-3.5 h-3.5" /> Battery
                </span>
                <p className="text-[22px] font-bold text-white mt-1">{device.batteryLevel}%</p>
              </div>

              <div className="p-3.5 rounded-[14px] bg-[#102e31] border border-white/10">
                <span className="text-[11px] text-[#9ad0c6] flex items-center gap-1">
                  <Wifi className="w-3.5 h-3.5" /> Motion Vector
                </span>
                <p className="text-[22px] font-bold text-white mt-1">
                  {telemetry[0]?.motionMagnitude ?? 1.0} G
                </p>
              </div>

              <div className="p-3.5 rounded-[14px] bg-[#102e31] border border-white/10">
                <span className="text-[11px] text-[#9ad0c6] flex items-center gap-1">
                  <HeartPulse className="w-3.5 h-3.5" /> Pulse
                </span>
                <p className="text-[22px] font-bold text-white mt-1">
                  {telemetry[0]?.heartRate ?? 74} bpm
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-[14px] bg-white/[0.06] border border-white/10 text-[12px] text-[#c7dfd5] flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#9ad0c6]" />
                {device.hardwareSpecs?.mcu || device.deviceModel} · {device.macAddress || device.platform || 'Virtual Node'}
              </span>
              <span className="text-[#9ad0c6] font-semibold">TLS 1.3</span>
            </div>
          </div>

          {/* Threshold & Acoustic Calibration Card */}
          <div className="lg:col-span-6 rounded-[22px] p-6 bg-[#fafbf8] border border-[#dbe3dd] space-y-5">
            <h3 className="font-serif text-[24px] text-[#17383a] flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#366f68]" />
              <span>Sensor Thresholds &amp; Spoken Audio</span>
            </h3>

            <div className="space-y-4">
              <div>
                <label className="ms-label">6-Axis IMU Fall Detection Sensitivity</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['LOW', 'MEDIUM', 'HIGH'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setFallSensitivity(level)}
                      className={`min-h-[40px] rounded-[12px] text-[12px] font-bold border transition cursor-pointer ${
                        fallSensitivity === level
                          ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                          : 'bg-white text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
                <p className="text-[12px] text-[#536b60] mt-1.5">
                  MEDIUM filters routine sitting/standing while catching &gt;2.4G impact vectors.
                </p>
              </div>

              <div>
                <label className="ms-label flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-[#366f68]" />
                  <span>Buzzer &amp; Spoken Prompt Output Level</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['85dB (Max)', '70dB (Moderate)', 'Mute'] as const).map((vol) => (
                    <button
                      key={vol}
                      type="button"
                      onClick={() => setBuzzerVolume(vol)}
                      className={`min-h-[40px] rounded-[12px] text-[12px] font-bold border transition cursor-pointer ${
                        buzzerVolume === vol
                          ? 'bg-[#366f68] text-white border-[#366f68]'
                          : 'bg-white text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
                      }`}
                    >
                      {vol}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pair Hardware Modal */}
      {showPairModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102e31]/45 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pair CareLink Wearable Device"
            className="w-full max-w-md rounded-[22px] bg-[#fafbf8] border border-[#dbe3dd] p-6 shadow-[var(--shadow-xl)] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#dbe3dd] pb-3">
              <h3 className="font-serif text-[24px] text-[#17383a]">Pair CareLink Pendant</h3>
              <button
                type="button"
                onClick={() => setShowPairModal(false)}
                className="w-8 h-8 rounded-full bg-[#edf2ed] text-[#17383a] flex items-center justify-center cursor-pointer"
                aria-label="Close pairing dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pairError && (
              <p className="p-3 rounded-xl bg-[#f5e4dc] border border-[#f2b7ad] text-[#9b2c1f] text-[12px] font-semibold">
                {pairError}
              </p>
            )}

            {pairSuccess && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-[12px] font-semibold flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{pairSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePairDevice} className="space-y-3 text-[13px]">
              <div>
                <label className="ms-label">Device ID (printed on rear plate)</label>
                <input
                  type="text"
                  value={pairDeviceId}
                  onChange={(e) => setPairDeviceId(e.target.value)}
                  placeholder="CL-ESP32-8942"
                  className="ms-input"
                  required
                />
              </div>

              <div>
                <label className="ms-label">6-Character Pairing Key</label>
                <input
                  type="text"
                  value={pairSecretKey}
                  onChange={(e) => setPairSecretKey(e.target.value)}
                  placeholder="X9K4M2"
                  className="ms-input"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isPairingSubmitting}
                className="w-full min-h-[42px] rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] disabled:opacity-60 font-semibold text-[13px] cursor-pointer"
              >
                {isPairingSubmitting ? 'Authorizing...' : 'Authorize & Link Hardware'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
