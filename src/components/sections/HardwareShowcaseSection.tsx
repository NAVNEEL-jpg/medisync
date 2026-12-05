'use client';

import React from 'react';
import Link from 'next/link';
import { Cpu, ShieldAlert, ArrowRight, Wifi, Layers, Sparkles } from 'lucide-react';
import { useTelemetry } from '@/context/TelemetryContext';
import { HeroPendantView } from '@/components/three/HeroPendantView';
import { PendantExplorer3D } from '@/components/three/PendantExplorer3D';

export function HardwareShowcaseSection() {
  const { activeScenario, setScenarioId } = useTelemetry();
  const pendantMode = activeScenario.pendantMode;
  const modeBpm = activeScenario.bpm;
  const modeSpo2 = activeScenario.spo2;

  return (
    <div className="bg-[#f5f7f4] text-[#17383a] min-h-full">
      {/* Top Hero Hardware Simulation Strip */}
      <section className="border-b border-[#dbe3dd] bg-gradient-to-b from-[#fafbf8] to-[#f5f7f4] py-12 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#eaf1e9] border border-[#b5d9ca] text-[12px] font-bold text-[#164e3e]">
              <Cpu className="w-3.5 h-3.5 text-[#366f68]" />
              <span>hardware.* · Direct Wi-Fi CareLink Pendant</span>
            </div>

            <h1 className="font-serif font-normal text-[42px] sm:text-[56px] leading-[0.98] tracking-[-0.02em] text-[#17383a]">
              Inside the CareLink <em className="cl-em">Wearable CAD.</em>
            </h1>

            <p className="text-[15px] sm:text-[16px] text-[#536b60] leading-relaxed">
              Engineered by Saptarshi Adhikari around an ESP32-WROOM-32D, MAX30102 optical PPG sensor,
              MPU6050 6-axis IMU, 0.96&quot; SSD1306 OLED, 85dB piezo siren, tactile SOS button, and
              3.7V 320mAh Li-Po battery with direct TLS REST telemetry — zero mandatory phone bridge.
            </p>

            {/* Live Mode Simulator */}
            <div className="p-4 rounded-2xl bg-white border border-[#dbe3dd] shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-[#17383a] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#df6657]" />
                  Interactive Telemetry Mode
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#536b60]">
                  HR {modeBpm} bpm · SpO2 {modeSpo2}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'standby', label: 'Standby' },
                    { id: 'sos', label: 'Test SOS' },
                    { id: 'fall', label: 'Test Fall' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-demo-target={`hw-${item.id}-btn`}
                    onClick={() =>
                      setScenarioId(
                        item.id === 'sos'
                          ? 'manual-sos'
                          : item.id === 'fall'
                          ? 'suspected-fall'
                          : 'normal-day'
                      )
                    }
                    className={`min-h-[42px] rounded-xl text-[13px] font-bold border transition cursor-pointer ${
                      pendantMode === item.id
                        ? item.id === 'sos'
                          ? 'bg-[#df6657] text-white border-[#df6657]'
                          : item.id === 'fall'
                          ? 'bg-[#dfa345] text-[#17383a] border-[#dfa345]'
                          : 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                        : 'bg-[#edf2ed] text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/architecture"
                data-demo-target="nav-architecture"
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[13px] font-semibold inline-flex items-center gap-2 transition"
              >
                <Wifi className="w-4 h-4 text-[#9ad0c6]" />
                <span>Inspect 4-Layer Architecture</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/admin/devices"
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-white text-[#17383a] border border-[#bacbc1] hover:border-[#366f68] text-[13px] font-semibold inline-flex items-center gap-2 transition"
              >
                <ShieldAlert className="w-4 h-4 text-[#df6657]" />
                <span>Provision Device Token</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[28px] bg-white border border-[#dbe3dd] p-4 shadow-lg space-y-3">
              <div className="flex items-center justify-between px-1 text-[11px] font-mono text-[#536b60]">
                <span>Single-Context 3D Hero Stage · Orbit / Rotate Enabled</span>
                <span className="px-2 py-0.5 rounded-full bg-[#e5f1ec] text-[#164e3e] font-bold">
                  Simulated Twin
                </span>
              </div>
              <div className="h-[360px] sm:h-[400px] rounded-[22px] bg-gradient-to-br from-[#f5f7f4] via-[#edf2ed] to-[#e1ebe5] border border-[#dbe3dd]">
                <HeroPendantView mode={pendantMode} bpm={modeBpm} spo2={modeSpo2} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full Interactive 3-Stage CAD Explorer */}
      <section className="py-12 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#366f68]">
                <Layers className="w-3.5 h-3.5" />
                Lazy-Loaded 10-Part CAD Breakdown
              </span>
              <h2 className="font-serif text-[32px] sm:text-[40px] text-[#17383a] leading-tight mt-0.5">
                Interactive Wearable, Exterior Hotspots &amp; Exploded BOM
              </h2>
            </div>
            <Link
              href="/care-in-practice/01-standby"
              className="min-h-[40px] px-4 py-2 rounded-full bg-white border border-[#bacbc1] hover:border-[#366f68] text-[13px] font-semibold inline-flex items-center gap-1.5"
            >
              <span>Step through 8-Stage Care Tour</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <PendantExplorer3D />
        </div>
      </section>
    </div>
  );
}
