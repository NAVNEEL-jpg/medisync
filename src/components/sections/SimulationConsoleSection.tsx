'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Radio } from 'lucide-react';

export function SimulationConsoleSection() {
  const [consoleState, setConsoleState] = useState<'normal' | 'sos' | 'fall'>('sos');
  const [caregiverAcked, setCaregiverAcked] = useState(false);

  return (
    <section className="bg-[#163638] text-[#f2eee4] py-14 sm:py-20 flex-1">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-[640px]">
            <span className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-wider uppercase text-[#9ad0c6]">
              <Radio className="w-3.5 h-3.5 text-[#df6657]" />
              live.* · Synchronized Care Circle Simulation
            </span>
            <h1 className="font-serif font-normal text-[38px] sm:text-[50px] leading-[1.02] text-[#f2eee4] mt-2">
              Three views stay aligned in real time.
            </h1>
            <p className="text-[14px] text-[#c7dfd5] mt-2 leading-relaxed">
              Interactive simulation comparing how Patient Pendant telemetry, Family Caregiver feed (1.1s latency), and Hospital ER Break-Glass terminal respond to Resting, SOS, and Fall states.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'normal' as const, label: 'Resting' },
              { id: 'sos' as const, label: 'Simulate SOS' },
              { id: 'fall' as const, label: 'Simulate Fall' },
            ].map((ctrl) => (
              <button
                key={ctrl.id}
                type="button"
                onClick={() => {
                  setConsoleState(ctrl.id);
                  setCaregiverAcked(false);
                }}
                className={`min-h-[42px] px-4 py-2 rounded-full text-[13px] font-semibold border transition cursor-pointer ${
                  consoleState === ctrl.id
                    ? ctrl.id === 'normal'
                      ? 'bg-[#f2eee4] text-[#17383a] border-[#f2eee4]'
                      : 'bg-[#df6657] text-white border-[#df6657]'
                    : 'bg-white/5 text-[#f2eee4] border-white/20 hover:border-white/40'
                }`}
              >
                {ctrl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Connected 3-Pane Clinical Paper Grid */}
        <div className="rounded-[24px] bg-[#f8faf6] text-[#17383a] border border-[#dbe3dd] overflow-hidden grid lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#e1e9e1]">
          {/* Pane 01: Patient Pendant */}
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#536b60]">
                01 · Patient Pendant
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  consoleState === 'normal'
                    ? 'bg-[#e5f1ec] text-[#164e3e]'
                    : 'bg-[#f5e4dc] text-[#9b2c1f]'
                }`}
              >
                {consoleState === 'normal' ? 'Resting' : consoleState === 'sos' ? 'SOS Sent' : 'Fall Detected'}
              </span>
            </div>

            <div>
              <h2 className="font-serif text-[26px] text-[#17383a]">Rajesh Kumar Sharma</h2>
              <p className="text-[13px] text-[#536b60]">Health ID MS-IND-89421 · Pendant #CL-804</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-white border border-[#dbe3dd]">
                <span className="text-[11px] text-[#536b60] font-semibold">Heart Rate</span>
                <p className="text-[24px] font-display font-bold text-[#17383a] tnum mt-0.5">
                  {consoleState === 'normal' ? '74' : '118'}{' '}
                  <span className="text-[12px] font-normal text-[#536b60]">bpm</span>
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#dbe3dd]">
                <span className="text-[11px] text-[#536b60] font-semibold">SpO2</span>
                <p className="text-[24px] font-display font-bold text-[#17383a] tnum mt-0.5">
                  {consoleState === 'normal' ? '98' : '93'}%
                </p>
              </div>
            </div>

            <Link
              href="/vault"
              className="w-full min-h-[42px] rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[13px] font-semibold transition inline-flex items-center justify-center gap-1.5"
            >
              <span>Open Patient Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Pane 02: Caregiver View */}
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#536b60]">
                02 · Caregiver Feed
              </span>
              <span className="text-[11px] font-semibold text-[#366f68] tnum">
                Latency 1.1s
              </span>
            </div>

            <div>
              <h2 className="font-serif text-[26px] text-[#17383a]">Family Circle Alert</h2>
              <p className="text-[13px] text-[#536b60]">
                {consoleState === 'normal'
                  ? 'All morning medications confirmed. Resting baseline stable.'
                  : consoleState === 'sos'
                  ? 'Manual SOS triggered from bedroom wing. Location + vitals attached.'
                  : 'Sudden 2.8G fall vector recorded. 10-second verification elapsed.'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#dbe3dd] flex items-center justify-between gap-2">
              <div>
                <p className="text-[12px] font-bold text-[#17383a]">
                  {caregiverAcked ? 'Acknowledged by Caregiver' : 'Primary Contact Ready'}
                </p>
                <p className="text-[11px] text-[#536b60]">Spoken reassurance chime ready (Simulated)</p>
              </div>
              {consoleState !== 'normal' && (
                <button
                  type="button"
                  onClick={() => setCaregiverAcked(true)}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer ${
                    caregiverAcked
                      ? 'bg-[#e5f1ec] text-[#164e3e]'
                      : 'bg-[#df6657] text-white'
                  }`}
                >
                  {caregiverAcked ? 'Acked' : 'Acknowledge'}
                </button>
              )}
            </div>

            <Link
              href="/caregiver"
              className="w-full min-h-[42px] rounded-full bg-white text-[#17383a] border border-[#bacbc1] hover:border-[#366f68] text-[13px] font-semibold transition inline-flex items-center justify-center gap-1.5"
            >
              <span>Open Caregiver Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Pane 03: Doctor / ER Break-Glass */}
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#536b60]">
                03 · Doctor / ER Scan
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#17383a] text-[#f2eee4] text-[11px] font-semibold tnum">
                &lt; 8.4s EMT
              </span>
            </div>

            <div>
              <h2 className="font-serif text-[26px] text-[#17383a]">Trauma Bay Intake</h2>
              <div className="mt-2 p-2.5 rounded-xl bg-[#f5e4dc] border border-[#f2b7ad] text-[#9b2c1f] text-[12px] font-semibold">
                Critical Allergy: Penicillin (Anaphylaxis) · Blood Group O-
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white border border-[#dbe3dd]">
              <div className="flex items-center justify-between text-[11px] text-[#536b60] mb-1.5">
                <span>PPG Telemetry Trace</span>
                <span className="font-semibold text-[#366f68]">HL7 FHIR Schema</span>
              </div>
              <svg viewBox="0 0 220 34" className="w-full h-8 stroke-[#366f68] fill-none stroke-[2]">
                <path d="M0,18 L34,18 L42,6 L50,30 L58,10 L66,22 L74,18 L124,18 L132,6 L140,30 L148,10 L156,22 L164,18 L220,18" />
              </svg>
            </div>

            <Link
              href="/er-triage"
              className="w-full min-h-[42px] rounded-full bg-[#366f68] text-white hover:bg-[#2a5953] text-[13px] font-semibold transition inline-flex items-center justify-center gap-1.5"
            >
              <span>Open ER Physician Terminal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
