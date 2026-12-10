'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { buildDashboardAuthHeaders } from '@/lib/authHeaders';
import { CareLinkDevice, DeviceAuthLog } from '@/lib/types';
import {
  ShieldCheck,
  KeyRound,
  Cpu,
  Smartphone,
  RotateCw,
  Ban,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Terminal,
  RefreshCw,
  Power,
  Send,
  Clock,
  Activity,
} from 'lucide-react';

interface AdminDeviceManagerProps {
  hardwarePreview?: React.ReactNode;
}

export function AdminDeviceManager({ hardwarePreview }: AdminDeviceManagerProps) {
  const { user } = useAuth();
  const [devices, setDevices] = useState<CareLinkDevice[]>([]);
  const [authLogs, setAuthLogs] = useState<DeviceAuthLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Provision Form State
  const [newDeviceType, setNewDeviceType] = useState<'ESP32_HARDWARE' | 'SMARTPHONE_VIRTUAL'>(
    'ESP32_HARDWARE'
  );
  const [newDeviceId, setNewDeviceId] = useState('CARELINK-ESP32-001');
  const [newPatientId, setNewPatientId] = useState('MS-IND-89421');
  const [newMac, setNewMac] = useState('24:6F:28:B4:9A:12');
  const [newFirmware, setNewFirmware] = useState('v2.5.0-carelink');
  const [newPlatform, setNewPlatform] = useState<'android' | 'ios' | 'web'>('android');

  // One-time secret display (disappears when dismissed, never stored in persistence)
  const [oneTimeSecret, setOneTimeSecret] = useState<{
    deviceId: string;
    patientId: string;
    token: string;
    actionLabel: string;
  } | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  const authHeaders = useCallback(async (): Promise<Record<string, string>> => {
    return buildDashboardAuthHeaders(user, {
      uid: 'demo-admin-01',
      role: 'ADMIN',
    });
  }, [user]);

  const fetchRegistry = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/devices/status?all=true', {
        headers: await authHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setDevices(data.devices || []);
        setAuthLogs(data.authLogs || []);
      }
    } catch {
      // keep existing view
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchRegistry();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchRegistry]);

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setOneTimeSecret(null);

    try {
      const res = await fetch('/api/devices/register', {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({
          deviceId: newDeviceId,
          patientId: newPatientId,
          deviceType: newDeviceType,
          macAddress: newDeviceType === 'ESP32_HARDWARE' ? newMac : undefined,
          firmwareVersion: newDeviceType === 'ESP32_HARDWARE' ? newFirmware : undefined,
          platform: newDeviceType === 'SMARTPHONE_VIRTUAL' ? newPlatform : undefined,
          installationId:
            newDeviceType === 'SMARTPHONE_VIRTUAL'
              ? `inst-${newDeviceId.trim().toLowerCase()}`
              : undefined,
          appVersion: newDeviceType === 'SMARTPHONE_VIRTUAL' ? '1.0.0' : undefined,
          pairedBy: user?.displayName || 'Vikram Nair (Admin)',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: data.error || 'Provisioning failed.' });
        return;
      }

      setOneTimeSecret({
        deviceId: data.device.id,
        patientId: data.device.patientId,
        token: data.token,
        actionLabel: 'Newly Provisioned Device Token (Shown Once)',
      });
      setStatusMessage({
        type: 'ok',
        text: `Provisioned ${data.device.id} with CSPRNG Bearer token linked to ${data.device.patientId}.`,
      });
      await fetchRegistry();
    } catch {
      setStatusMessage({ type: 'err', text: 'Network error provisioning device.' });
    }
  };

  const handleRotate = async (deviceId: string) => {
    setStatusMessage(null);
    try {
      const res = await fetch('/api/devices/credentials/rotate', {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({ deviceId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: data.error || 'Rotation failed.' });
        return;
      }
      setOneTimeSecret({
        deviceId: data.device.id,
        patientId: data.device.patientId,
        token: data.token,
        actionLabel: 'Rotated Device Token (Old Key Invalidated)',
      });
      setStatusMessage({ type: 'ok', text: `Credential rotated cleanly for ${deviceId}.` });
      await fetchRegistry();
    } catch {
      setStatusMessage({ type: 'err', text: 'Failed to rotate device credential.' });
    }
  };

  const handleRevoke = async (deviceId: string) => {
    setStatusMessage(null);
    try {
      const res = await fetch('/api/devices/credentials/revoke', {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({ deviceId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: data.error || 'Revocation failed.' });
        return;
      }
      if (oneTimeSecret?.deviceId === deviceId) setOneTimeSecret(null);
      setStatusMessage({
        type: 'ok',
        text: `Device ${deviceId} set to REVOKED. Future API transmissions will receive HTTP 403.`,
      });
      await fetchRegistry();
    } catch {
      setStatusMessage({ type: 'err', text: 'Failed to revoke device.' });
    }
  };

  const handleToggleActive = async (dev: CareLinkDevice) => {
    const target = dev.registrationStatus === 'DEACTIVATED' ? 'ACTIVE' : 'DEACTIVATED';
    setStatusMessage(null);
    try {
      const res = await fetch('/api/devices/status', {
        method: 'PATCH',
        headers: await authHeaders(),
        body: JSON.stringify({ deviceId: dev.id, registrationStatus: target }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: data.error || 'Status update failed.' });
        return;
      }
      setStatusMessage({ type: 'ok', text: `Device ${dev.id} marked ${target}.` });
      await fetchRegistry();
    } catch {
      setStatusMessage({ type: 'err', text: 'Network error toggling status.' });
    }
  };

  const handleSendTestCommand = async (deviceId: string) => {
    setStatusMessage(null);
    try {
      const res = await fetch('/api/devices/commands', {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({
          deviceId,
          commandType: 'PLAY_BUZZER_TEST',
          payload: { durationMs: 400 },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMessage({
          type: 'ok',
          text: `Command PLAY_BUZZER_TEST (${data.command.id}) queued for next ESP32 heartbeat poll.`,
        });
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'Failed queueing device command.' });
    }
  };

  const activeCount = devices.filter((d) => d.registrationStatus !== 'REVOKED' && d.registrationStatus !== 'DEACTIVATED').length;
  const espCount = devices.filter((d) => d.deviceType !== 'SMARTPHONE_VIRTUAL').length;
  const virtualCount = devices.filter((d) => d.deviceType === 'SMARTPHONE_VIRTUAL').length;
  const revokedCount = devices.filter((d) => d.registrationStatus === 'REVOKED').length;
  const rejectedCount = authLogs.filter((l) => ['INVALID_TOKEN', 'REVOKED', 'DEACTIVATED', 'SCOPE_DENIED'].includes(l.outcome)).length;

  return (
    <div className="w-full space-y-6 font-body text-[#17383a]">
      {/* Banner */}
      <div className="rounded-[22px] p-6 bg-[#163638] text-[#f2eee4] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9ad0c6]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Section 30 · IoT Device Security &amp; Provisioning Registry
          </span>
          <h1 className="font-serif font-normal text-[32px] sm:text-[38px] leading-tight text-[#f2eee4]">
            Admin Device Management
          </h1>
          <p className="text-[13px] text-[#c7dfd5]">
            Provision unique per-device Bearer credentials via CSPRNG, store only HMAC-SHA256 hashes server-side, rotate or revoke lost hardware instantly, and audit device authentication events.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchRegistry}
          className="min-h-[42px] px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[#f2eee4] text-[13px] font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Registry</span>
        </button>
      </div>

      {/* Security KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tnum">
        {[
          { label: 'Total Devices', value: devices.length, note: `${espCount} ESP32 · ${virtualCount} Virtual Phone` },
          { label: 'Active Provisioned', value: activeCount, note: 'Authorized for HTTPS ingest' },
          { label: 'Revoked Credentials', value: revokedCount, note: 'Blocked with HTTP 403' },
          { label: 'Auth Alerts Logged', value: rejectedCount, note: 'Invalid / spoof / revoked hits' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-4 rounded-[18px] bg-[#fafbf8] border border-[#dbe3dd] shadow-[var(--shadow-sm)]"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#536b60]">
              {stat.label}
            </span>
            <p className="font-serif text-[34px] leading-none text-[#17383a] mt-1.5">{stat.value}</p>
            <span className="text-[11px] text-[#536b60] mt-1 block">{stat.note}</span>
          </div>
        ))}
      </div>

      {statusMessage && (
        <div
          role="status"
          className={`p-4 rounded-[16px] border text-[13px] font-semibold flex items-center gap-2.5 ${
            statusMessage.type === 'ok'
              ? 'bg-[#e5f1ec] border-[#b5d9ca] text-[#164e3e]'
              : 'bg-[#f5e4dc] border-[#f2b7ad] text-[#9b2c1f]'
          }`}
        >
          {statusMessage.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* One-Time Raw Secret Panel */}
      {oneTimeSecret && (
        <div
          data-demo-target="adm-secret-panel"
          className="rounded-[20px] p-5 bg-[#102e31] text-[#f2eee4] border-2 border-[#72aaa0] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#9ad0c6] text-[12px] font-bold uppercase tracking-wider">
              <KeyRound className="w-4 h-4" />
              <span>{oneTimeSecret.actionLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => setOneTimeSecret(null)}
              className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-semibold cursor-pointer"
            >
              Dismiss Secret
            </button>
          </div>

          <p className="text-[13px] text-[#c7dfd5]">
            Copy this token into <code className="text-white font-mono">carelink_provisioning.h</code> on device{' '}
            <strong className="text-white">{oneTimeSecret.deviceId}</strong> (bound to patient{' '}
            <strong className="text-white">{oneTimeSecret.patientId}</strong>). Only its SHA-256 hash is saved server-side.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <code className="flex-1 px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 font-mono text-[13px] text-[#fef08a] break-all tnum">
              {oneTimeSecret.token}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(oneTimeSecret.token);
                setCopiedToken(true);
                setTimeout(() => setCopiedToken(false), 2500);
              }}
              className="min-h-[42px] px-4 py-2 rounded-full bg-[#9ad0c6] text-[#102e31] hover:bg-[#c7dfd5] font-bold text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedToken ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedToken ? 'Copied' : 'Copy Token'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Provisioning + Optional 3D CAD Reference Split */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className={`${hardwarePreview ? 'lg:col-span-7' : 'lg:col-span-12'} rounded-[22px] p-6 bg-[#fafbf8] border border-[#dbe3dd] shadow-[var(--shadow-sm)] space-y-4`}>
          <h2 className="font-serif text-[26px] text-[#17383a] flex items-center gap-2">
            {newDeviceType === 'SMARTPHONE_VIRTUAL' ? (
              <Smartphone className="w-5 h-5 text-[#366f68]" />
            ) : (
              <Cpu className="w-5 h-5 text-[#366f68]" />
            )}
            <span>
              {newDeviceType === 'SMARTPHONE_VIRTUAL'
                ? 'Provision Virtual CareLink Smartphone Node'
                : 'Provision New CareLink ESP32 Unit'}
            </span>
          </h2>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setNewDeviceType('ESP32_HARDWARE');
                if (newDeviceId.startsWith('VPHONE-')) setNewDeviceId('CARELINK-ESP32-001');
              }}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                newDeviceType === 'ESP32_HARDWARE'
                  ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                  : 'bg-white text-[#17383a] border-[#bacbc1]'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>ESP32 Hardware Unit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewDeviceType('SMARTPHONE_VIRTUAL');
                if (newDeviceId.startsWith('CARELINK-')) setNewDeviceId('VPHONE-PARENT-02');
              }}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                newDeviceType === 'SMARTPHONE_VIRTUAL'
                  ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                  : 'bg-white text-[#17383a] border-[#bacbc1]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Smartphone Virtual CareLink</span>
            </button>
          </div>

          <form onSubmit={handleProvision} className="grid sm:grid-cols-2 gap-3 text-[13px]">
            <div>
              <label htmlFor="adm-dev-id" className="ms-label">
                Device ID *
              </label>
              <input
                id="adm-dev-id"
                type="text"
                value={newDeviceId}
                onChange={(e) => setNewDeviceId(e.target.value)}
                placeholder="CARELINK-ESP32-001"
                className="ms-input font-mono"
                required
              />
            </div>
            <div>
              <label htmlFor="adm-pat-id" className="ms-label">
                Associated Patient ID *
              </label>
              <input
                id="adm-pat-id"
                type="text"
                value={newPatientId}
                onChange={(e) => setNewPatientId(e.target.value)}
                placeholder="MS-IND-89421"
                className="ms-input font-mono"
                required
              />
            </div>
            {newDeviceType === 'ESP32_HARDWARE' ? (
              <>
                <div>
                  <label htmlFor="adm-mac" className="ms-label">
                    Hardware MAC Address
                  </label>
                  <input
                    id="adm-mac"
                    type="text"
                    value={newMac}
                    onChange={(e) => setNewMac(e.target.value)}
                    className="ms-input font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="adm-fw" className="ms-label">
                    Firmware Tag
                  </label>
                  <input
                    id="adm-fw"
                    type="text"
                    value={newFirmware}
                    onChange={(e) => setNewFirmware(e.target.value)}
                    className="ms-input font-mono"
                  />
                </div>
              </>
            ) : (
              <div className="sm:col-span-2">
                <label htmlFor="adm-platform" className="ms-label">
                  Virtual Node Platform (MAC Optional / Omitted)
                </label>
                <select
                  id="adm-platform"
                  value={newPlatform}
                  onChange={(e) => setNewPlatform(e.target.value as 'android' | 'ios' | 'web')}
                  className="ms-input"
                >
                  <option value="android">Android Mobile App (Expo Dev / Production)</option>
                  <option value="ios">iOS Mobile App</option>
                  <option value="web">Web Preview Virtual Node</option>
                </select>
              </div>
            )}

            <div className="sm:col-span-2 pt-1">
              <button
                type="submit"
                data-demo-target="adm-submit-btn"
                className="ms-btn-primary min-h-[44px]"
              >
                <KeyRound className="w-4 h-4" />
                <span>Register Device &amp; Generate Unique Token</span>
              </button>
            </div>
          </form>
        </div>

        {hardwarePreview && (
          <div className="lg:col-span-5 rounded-[22px] p-5 bg-[#edf2ed] border border-[#dbe3dd]">
            {hardwarePreview}
          </div>
        )}
      </div>

      {/* Provisioned Devices Table */}
      <div
        data-demo-target="adm-registry-list"
        className="rounded-[22px] p-6 bg-[#fafbf8] border border-[#dbe3dd] shadow-[var(--shadow-sm)] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-[26px] text-[#17383a]">
            Registered Hardware Registry
          </h2>
          <span className="text-[12px] text-[#536b60]">
            Least-privilege scoping: tokens can only access their own device telemetry/events/config
          </span>
        </div>

        <div className="space-y-3">
          {devices.map((dev) => {
            const regStatus = dev.registrationStatus || 'ACTIVE';
            const isRevoked = regStatus === 'REVOKED';
            const isDeactivated = regStatus === 'DEACTIVATED';

            return (
              <div
                key={dev.id}
                className="p-4 rounded-[16px] bg-white border border-[#dbe3dd] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[14px] text-[#17383a] tnum">
                      {dev.id}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isRevoked
                          ? 'bg-[#f5e4dc] text-[#9b2c1f] border border-[#f2b7ad]'
                          : isDeactivated
                          ? 'bg-[#fef3c7] text-[#854d0e] border border-[#f2cf79]'
                          : 'bg-[#e5f1ec] text-[#164e3e] border border-[#b5d9ca]'
                      }`}
                    >
                      {regStatus}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#edf2ed] text-[#536b60] text-[11px] font-semibold tnum">
                      Patient: {dev.patientId}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#e5f1ec] text-[#17383a] text-[11px] font-semibold">
                      {dev.deviceType === 'SMARTPHONE_VIRTUAL' ? 'SMARTPHONE_VIRTUAL' : 'ESP32_HARDWARE'}
                    </span>
                  </div>

                  <p className="text-[12px] text-[#536b60] flex flex-wrap items-center gap-3 tnum">
                    <span>Token prefix: {dev.credentialPrefix || 'unprovisioned'}</span>
                    <span>·</span>
                    <span>Config v{dev.configurationVersion || 1}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Last seen: {new Date(dev.lastSeen || dev.lastHeartbeat).toLocaleString()}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSendTestCommand(dev.id)}
                    disabled={isRevoked || isDeactivated}
                    className="min-h-[36px] px-3 py-1.5 rounded-full bg-[#edf2ed] hover:bg-[#e1e9e1] text-[#17383a] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <Send className="w-3.5 h-3.5 text-[#366f68]" />
                    <span>Ping Buzzer</span>
                  </button>

                  {!isRevoked && (
                    <button
                      type="button"
                      onClick={() => handleToggleActive(dev)}
                      className="min-h-[36px] px-3 py-1.5 rounded-full bg-white border border-[#bacbc1] hover:border-[#366f68] text-[#17383a] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{isDeactivated ? 'Activate' : 'Deactivate'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRotate(dev.id)}
                    className="min-h-[36px] px-3 py-1.5 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Rotate Key</span>
                  </button>

                  {!isRevoked && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(dev.id)}
                      className="min-h-[36px] px-3 py-1.5 rounded-full bg-[#f5e4dc] hover:bg-[#df6657] text-[#9b2c1f] hover:text-white border border-[#f2b7ad] text-[12px] font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Revoke</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Communication & Auth Failure Logs */}
      <div
        data-demo-target="adm-auth-logs"
        className="rounded-[22px] p-6 bg-[#fafbf8] border border-[#dbe3dd] shadow-[var(--shadow-sm)] space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-[26px] text-[#17383a] flex items-center gap-2">
            <Terminal className="w-5 h-5 text-[#366f68]" />
            <span>Device Communication &amp; Auth Audit Logs</span>
          </h2>
          <span className="text-[12px] text-[#536b60] inline-flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-[#366f68]" />
            {authLogs.length} entries recorded
          </span>
        </div>

        {authLogs.length === 0 ? (
          <p className="text-[13px] text-[#536b60] p-4 rounded-xl bg-white border border-[#dbe3dd]">
            No device API calls recorded in this server session yet. Provision a device above or submit a telemetry test packet to inspect real-time auth events.
          </p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {authLogs.slice(0, 25).map((log) => {
              const isErr = ['INVALID_TOKEN', 'REVOKED', 'DEACTIVATED', 'SCOPE_DENIED'].includes(
                log.outcome
              );
              return (
                <div
                  key={log.id}
                  className="p-3 rounded-[12px] bg-white border border-[#dbe3dd] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                        isErr
                          ? 'bg-[#f5e4dc] text-[#9b2c1f]'
                          : 'bg-[#e5f1ec] text-[#164e3e]'
                      }`}
                    >
                      {log.outcome}
                    </span>
                    <span className="font-mono font-bold text-[#17383a] shrink-0">
                      {log.deviceId}
                    </span>
                    <span className="font-mono text-[#366f68] shrink-0">{log.endpoint}</span>
                    <span className="text-[#536b60] truncate">{log.reason}</span>
                  </div>
                  <span className="text-[11px] text-[#536b60] font-mono tnum shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
