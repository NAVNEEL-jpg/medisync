'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Radio, Sparkles } from 'lucide-react';
import {
  SIMULATION_SCENARIOS,
  useTelemetry,
} from '@/context/TelemetryContext';
import { MeasurementTransparencyBanner } from '@/components/clinical/MeasurementTransparencyBanner';

export function SimulationConsoleSection() {
  const {
    scenarioId,
    activeScenario,
    caregiverAckedScenario,
    setScenarioId,
    acknowledgeScenarioSimulation,
  } = useTelemetry();

  const badgeClass =
    activeScenario.severity === 'NORMAL'
      ? 'bg-[#e5f1ec] text-[#164e3e]'
      : activeScenario.severity === 'WARN'
      ? 'bg-[#fef3c7] text-[#92400e]'
      : 'bg-[#f5e4dc] text-[#9b2c1f]';

  return (
    <section className="bg-[#163638] text-[#f2eee4] py-14 sm:py-20 flex-1">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-8">
        <MeasurementTransparencyBanner isSimulation compact />
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-[650px]">
            <span className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-wider uppercase text-[#9ad0c6]">
              <Radio className="w-3.5 h-3.5 text-[#df6657]" />
              live.* · Synchronized Care Circle Simulation
            </span>
            <h1 className="font-serif font-normal text-[38px] sm:text-[50px] leading-[1.02] text-[#f2eee4] mt-2">
              Three views stay aligned in real time.
            </h1>
            <p className="text-[14px] text-[#c7dfd5] mt-2 leading-relaxed">
              Interactive simulation backed by shared TelemetryContext comparing how Patient Pendant telemetry, Family Caregiver feed (1.1s latency), and ER Trauma Bay intake respond across 7 CareLink clinical scenarios.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-[#9ad0c6] shrink-0">
            DEMO MODE · Illustrative Readings Only
          </span>
        </div>

        {/* Full 7-Scenario Selector Strip (synced globally via TelemetryContext) */}
        <div className="flex flex-wrap gap-2">
          {SIMULATION_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              data-demo-target={`sim-scenario-${sc.id}`}
              onClick={() => setScenarioId(sc.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-full text-[12px] sm:text-[13px] font-semibold border transition cursor-pointer ${
                scenarioId === sc.id
                  ? sc.severity === 'NORMAL'
                    ? 'bg-[#f2eee4] text-[#17383a] border-[#f2eee4]'
                    : sc.severity === 'WARN'
                    ? 'bg-[#dfa345] text-[#17383a] border-[#dfa345]'
                    : 'bg-[#df6657] text-white border-[#df6657]'
                  : 'bg-white/5 text-[#f2eee4] border-white/20 hover:border-white/40'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        {/* Connected 3-Pane Clinical Paper Grid */}
        <div
          data-demo-target="sim-tri-pane"
          className="rounded-[24px] bg-[#f8faf6] text-[#17383a] border border-[#dbe3dd] overflow-hidden grid lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#e1e9e1]"
        >
          {/* Pane 01: Patient Pendant */}
          <div className="p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#536b60]">
                  01 · Patient Pendant
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeClass}`}>
                  {activeScenario.pendantBadge}
                </span>
              </div>

              <div>
                <h2 className="font-serif text-[26px] text-[#17383a]">Rajesh Kumar Sharma</h2>
                <p className="text-[13px] text-[#536b60]">
                  Health ID MS-IND-89421 · Unit CARELINK-ESP32-001
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-white border border-[#dbe3dd]">
                  <span className="text-[10px] text-[#536b60] font-semibold block">Heart Rate</span>
                  <p className="text-[20px] font-display font-bold text-[#17383a] tnum mt-0.5">
                    {activeScenario.bpm}
                    <span className="text-[11px] font-normal text-[#536b60]"> bpm</span>
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#dbe3dd]">
                  <span className="text-[10px] text-[#536b60] font-semibold block">SpO2</span>
                  <p className="text-[20px] font-display font-bold text-[#17383a] tnum mt-0.5">
                    {activeScenario.spo2}%
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#dbe3dd]">
                  <span className="text-[10px] text-[#536b60] font-semibold block">Motion / Glu</span>
                  <p className="text-[18px] font-display font-bold text-[#17383a] tnum mt-0.5">
                    {activeScenario.id === 'high-glucose-lab'
                      ? `${activeScenario.glucoseMgDl}`
                      : `${activeScenario.motionG}g`}
                  </p>
                </div>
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
          <div className="p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-5">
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
                <p className="text-[13px] text-[#536b60] leading-relaxed mt-1">
                  {activeScenario.caregiverNote}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#dbe3dd] flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12px] font-bold text-[#17383a]">
                    {caregiverAckedScenario
                      ? 'Acknowledged by Caregiver'
                      : 'Primary Contact Ready'}
                  </p>
                  <p className="text-[11px] text-[#536b60]">
                    Spoken reassurance chime ready (Simulated)
                  </p>
                </div>
                {activeScenario.severity !== 'NORMAL' && (
                  <button
                    type="button"
                    onClick={acknowledgeScenarioSimulation}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer ${
                      caregiverAckedScenario
                        ? 'bg-[#e5f1ec] text-[#164e3e]'
                        : 'bg-[#df6657] text-white'
                    }`}
                  >
                    {caregiverAckedScenario ? 'Acked' : 'Acknowledge'}
                  </button>
                )}
              </div>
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
          <div className="p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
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
                  {activeScenario.erHeadline}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-[#dbe3dd] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#536b60]">
                  <span className="inline-flex items-center gap-1 font-bold text-[#17383a]">
                    <Sparkles className="w-3 h-3 text-[#366f68]" />
                    AI-Assisted Triage Summary
                  </span>
                  <span className="font-semibold text-[#366f68]">HL7 FHIR Schema</span>
                </div>
                <p className="text-[11px] text-[#536b60] leading-relaxed">
                  {activeScenario.aiInsight}
                </p>
              </div>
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
