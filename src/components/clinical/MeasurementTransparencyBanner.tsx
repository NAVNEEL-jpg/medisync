'use client';

import React from 'react';
import { ShieldAlert, Info } from 'lucide-react';

interface MeasurementTransparencyBannerProps {
  compact?: boolean;
  isSimulation?: boolean;
}

const SOURCE_LEGEND = [
  {
    label: 'LIVE HARDWARE',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    desc: 'Measured by paired ESP32 hardware (prototype non-diagnostic).',
  },
  {
    label: 'MANUAL RECORD',
    cls: 'bg-sky-50 text-sky-800 border-sky-300',
    desc: 'Entered manually by patient, caregiver, or clinician.',
  },
  {
    label: 'SIMULATED',
    cls: 'bg-amber-50 text-amber-800 border-amber-300',
    desc: 'Synthetic demonstration data — not live patient telemetry.',
  },
  {
    label: 'IMPORTED',
    cls: 'bg-indigo-50 text-indigo-800 border-indigo-300',
    desc: 'Imported from an external lab or clinical report.',
  },
  {
    label: 'UNAVAILABLE',
    cls: 'bg-slate-100 text-slate-700 border-slate-300',
    desc: 'Sensor not implemented, disconnected, or poor signal quality.',
  },
] as const;

export function MeasurementTransparencyBanner({
  compact = false,
  isSimulation = false,
}: MeasurementTransparencyBannerProps) {
  return (
    <section
      aria-label="Clinical Monitoring and Measurement Transparency"
      className="rounded-2xl border border-[#dbe3dd] bg-[#fafbf8] p-4 sm:p-5 space-y-3 text-[#17383a]"
    >
      {isSimulation && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2 text-xs font-bold text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
          <span>SIMULATION MODE — NOT LIVE PATIENT DATA</span>
        </div>
      )}

      <div className="flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#366f68] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-[#17383a]">
            Clinical Monitoring &amp; Measurement Transparency (Provisional Prototype)
          </h3>
          {!compact && (
            <p className="text-xs text-[#536b60] leading-relaxed">
              Basic MAX30102 pulse &amp; MPU6050 prototype motion detection are active subject to signal quality.
              Firmware SpO₂ calculation, automated cuffless BP, automated blood glucose, clinically validated fall detection,
              and medical-device certification are <strong>not implemented or validated</strong>. Adult reference categories are
              provisional only and never replace licensed clinical judgement.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {SOURCE_LEGEND.map((item) => (
          <span
            key={item.label}
            title={item.desc}
            className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-semibold ${item.cls}`}
          >
            {item.label}
          </span>
        ))}
      </div>
    </section>
  );
}
