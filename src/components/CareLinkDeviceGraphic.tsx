'use client';

import React, { useState } from 'react';
import {
  Activity,
  ShieldAlert,
  Cpu,
  Radio,
  Battery,
  Volume2,
  CheckCircle2,
  HeartPulse,
  Compass,
} from 'lucide-react';

interface CareLinkDeviceGraphicProps {
  interactive?: boolean;
  activeMode?: 'normal' | 'sos' | 'fall';
  className?: string;
}

const CALLOUTS = [
  {
    id: 'oled',
    title: '0.96" OLED Live Status',
    desc: 'High-contrast monochrome display shows live heart rate, SpO2 %, sync confirmation, and large readable time.',
    spec: 'I2C 128x64 OLED',
  },
  {
    id: 'sos',
    title: 'Recessed Tactile SOS Trigger',
    desc: 'Raised collar prevents accidental pocket bumps while giving impaired fingers an unmistakable center push target.',
    spec: '3s Hold or Triple Press',
  },
  {
    id: 'imu',
    title: '6-Axis Fall Impact IMU',
    desc: 'Detects sudden downward velocity spikes and post-impact stillness, initiating a 10-second gentle cancel countdown.',
    spec: 'MPU6050 Accelerometer',
  },
  {
    id: 'max30102',
    title: 'Pulse Oximeter Optical Array',
    desc: 'Captures continuous resting pulse and blood oxygen saturation baselines on demand or during alerts.',
    spec: 'MAX30102 PPG Sensor',
  },
  {
    id: 'speaker',
    title: 'Multilingual Voice Guidance',
    desc: 'Speaks clear reassurance in English, Hindi, or Bengali so seniors know responders and family are notified.',
    spec: 'I2S Micro Amplifier',
  },
  {
    id: 'battery',
    title: '3.7V 320mAh Li-Po + Passive QR',
    desc: 'Low-power ESP32-WROOM-32D deep-sleep mode extends standby while an unpowered revocable QR tag provides zero-battery emergency backup.',
    spec: '3.7V 320mAh USB-C + Laser QR',
  },
];

export function CareLinkDeviceGraphic({
  interactive = true,
  activeMode: initialMode = 'normal',
  className = '',
}: CareLinkDeviceGraphicProps) {
  const [deviceMode, setDeviceMode] = useState<'normal' | 'sos' | 'fall'>(initialMode);
  const [activeCallout, setActiveCallout] = useState<string | null>('oled');

  const isSos = deviceMode === 'sos';
  const isFall = deviceMode === 'fall';
  const isAlert = isSos || isFall;

  const activeDetails = CALLOUTS.find((c) => c.id === activeCallout) || CALLOUTS[0];

  return (
    <div className={`w-full max-w-[460px] mx-auto ${className}`}>
      {/* Organic Oval Botanical Showcase Stage */}
      <div className="relative rounded-[28px] bg-[#eaf1e9] border border-[#dbe3dd] p-5 sm:p-7 overflow-hidden">
        {/* Subtle Dashed Orbit Rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-full border border-dashed border-[#bacbc1]/70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-11 rounded-full border border-[#dbe3dd]"
        />

        {/* Floating Hardware Mode Pill */}
        <div className="relative z-10 flex items-center justify-between gap-2 mb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#dbe3dd] text-[12px] font-semibold text-[#17383a] shadow-[var(--shadow-sm)]">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isAlert ? 'bg-[#df6657] animate-pulse' : 'bg-[#366f68]'
              }`}
            />
            <span>{isSos ? 'SOS Beacon Active' : isFall ? 'Fall Impact Check' : 'Pendant Standby'}</span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 border border-[#dbe3dd] text-[11px] font-semibold text-[#536b60] tnum">
            <Battery className="w-3.5 h-3.5 text-[#366f68]" />
            84%
          </span>
        </div>

        {/* Central Hardware Enclosure Mockup */}
        <div className="relative z-10 flex flex-col items-center my-2">
          <div
            className={`w-[238px] rounded-[42px] p-4 border-2 transition-colors duration-300 shadow-[var(--shadow-lg)] ${
              isAlert
                ? 'bg-[#2c1917] border-[#df6657]'
                : 'bg-[#17383a] border-[#285659]'
            }`}
          >
            {/* Lanyard / Wristband Top Anchor */}
            <div className="mx-auto w-12 h-1.5 rounded-full bg-white/20 mb-3" />

            {/* High-Contrast 0.96" OLED Face */}
            <button
              type="button"
              onClick={() => interactive && setActiveCallout('oled')}
              className="w-full rounded-[16px] bg-[#0b1b1c] border border-white/15 p-3.5 text-left transition hover:border-[#72aaa0] cursor-pointer"
              aria-label="Inspect OLED telemetry readout"
            >
              <div className="flex items-center justify-between text-[11px] text-[#9ad0c6] font-semibold mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Radio className="w-3 h-3" />
                  BLE 5.0
                </span>
                <span className="tnum">ABDM NODE</span>
              </div>

              {isAlert ? (
                <div className="py-1.5">
                  <p className="text-[11px] uppercase tracking-wider font-bold text-[#f5b4ab]">
                    {isSos ? 'Emergency Triggered' : 'Impact Detected'}
                  </p>
                  <p className="text-[20px] font-display font-bold text-white leading-tight mt-0.5 tnum">
                    {isSos ? 'Notifying ER' : 'Alert in 10s'}
                  </p>
                  <p className="text-[11px] text-[#f2eee4]/80 mt-1">
                    Care Circle + 108 relay primed
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 py-1">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#9ad0c6] block">
                      Pulse
                    </span>
                    <span className="text-[24px] font-display font-bold text-white tnum leading-none">
                      74
                    </span>
                    <span className="text-[10px] text-[#b4ccc8] ml-1">bpm</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#9ad0c6] block">
                      SpO2
                    </span>
                    <span className="text-[24px] font-display font-bold text-white tnum leading-none">
                      98
                    </span>
                    <span className="text-[10px] text-[#b4ccc8] ml-0.5">%</span>
                  </div>
                </div>
              )}
            </button>

            {/* Recessed Tactile SOS Disc */}
            <div className="mt-4 flex flex-col items-center">
              <button
                type="button"
                onClick={() => {
                  if (!interactive) return;
                  setActiveCallout('sos');
                  setDeviceMode((prev) => (prev === 'sos' ? 'normal' : 'sos'));
                }}
                aria-label="Simulate hardware SOS press"
                className={`w-16 h-16 rounded-full border-4 flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                  isSos
                    ? 'bg-[#df6657] border-[#f5b4ab] text-white'
                    : 'bg-[#df6657]/90 border-[#285659] text-white hover:bg-[#df6657]'
                }`}
              >
                <span className="text-[12px] font-bold tracking-wider uppercase">SOS</span>
              </button>
              <span className="mt-2 text-[11px] text-[#b4ccc8] font-medium">
                {interactive ? 'Tap SOS button or switch modes below' : 'ESP32-WROOM-32D CareLink Pendant'}
              </span>
            </div>

            {/* Bottom Acoustic Grille & Sensor Row */}
            <div className="mt-4 pt-2.5 border-t border-white/10 flex items-center justify-between text-[10px] text-[#9ad0c6]">
              <button
                type="button"
                onClick={() => interactive && setActiveCallout('speaker')}
                className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
              >
                <Volume2 className="w-3 h-3" />
                En/Hi/Bn
              </button>
              <button
                type="button"
                onClick={() => interactive && setActiveCallout('imu')}
                className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
              >
                <Compass className="w-3 h-3" />
                6-Axis IMU
              </button>
              <button
                type="button"
                onClick={() => interactive && setActiveCallout('max30102')}
                className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
              >
                <HeartPulse className="w-3 h-3" />
                PPG
              </button>
            </div>
          </div>
        </div>

        {/* Mode Switcher Bar */}
        {interactive && (
          <div className="relative z-10 mt-5 flex flex-wrap items-center justify-center gap-2">
            {[
              { id: 'normal' as const, label: 'Standby', icon: CheckCircle2 },
              { id: 'sos' as const, label: 'Test SOS', icon: ShieldAlert },
              { id: 'fall' as const, label: 'Test Fall', icon: Activity },
            ].map((mode) => {
              const Icon = mode.icon;
              const selected = deviceMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    setDeviceMode(mode.id);
                    if (mode.id === 'sos') setActiveCallout('sos');
                    if (mode.id === 'fall') setActiveCallout('imu');
                    if (mode.id === 'normal') setActiveCallout('oled');
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 border transition cursor-pointer ${
                    selected
                      ? mode.id === 'normal'
                        ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                        : 'bg-[#df6657] text-white border-[#df6657]'
                      : 'bg-white text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive Hardware Anatomy Strip */}
      {interactive && (
        <div className="mt-3 rounded-[18px] bg-[#fafbf8] border border-[#dbe3dd] p-4 shadow-[var(--shadow-sm)]">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {CALLOUTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveCallout(item.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                  activeCallout === item.id
                    ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                    : 'bg-[#edf2ed] text-[#536b60] border-[#dbe3dd] hover:text-[#17383a]'
                }`}
              >
                {item.id.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-[14px] text-[#17383a]">
                {activeDetails.title}
              </h3>
              <p className="text-[12px] text-[#536b60] leading-relaxed mt-0.5">
                {activeDetails.desc}
              </p>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#edf2ed] border border-[#dbe3dd] text-[11px] font-semibold text-[#17383a] tnum">
              <Cpu className="w-3 h-3 text-[#366f68]" />
              {activeDetails.spec}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
