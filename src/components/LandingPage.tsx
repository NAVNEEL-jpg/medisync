'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Shield,
  HeartPulse,
  Stethoscope,
  Activity,
  PhoneCall,
  WifiOff,
  Clock,
  Globe,
  Cpu,
  AlertTriangle,
  Users,
  ArrowRight,
  Sparkles,
  X,
} from 'lucide-react';
import {
  NEED_STATS,
  PORTAL_DIRECTORY,
  ROADMAP_MILESTONES,
} from '@/lib/carelinkData';
import { useTelemetry } from '@/context/TelemetryContext';
import { HeroPendantView } from '@/components/three/HeroPendantView';
import { GlobalMedicalNews } from '@/components/GlobalMedicalNews';
import { LiveNewsMarquee } from '@/components/LiveNewsMarquee';

export function LandingPage() {
  const { activeScenario, setScenarioId } = useTelemetry();
  const [showBiosurveillanceModal, setShowBiosurveillanceModal] =
    useState(false);

  const heroPendantMode = activeScenario.pendantMode;

  const showcaseRoutes = PORTAL_DIRECTORY.filter(
    (r) => r.category === 'showcase'
  );
  const workspaceRoutes = PORTAL_DIRECTORY.filter(
    (r) => r.category === 'workspace'
  );

  const iconForRole = (href: string) => {
    if (href === '/vault') return HeartPulse;
    if (href === '/caregiver') return Users;
    if (href === '/er-triage') return Stethoscope;
    return WifiOff;
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f5f7f4] text-[#17383a]">
      {/* 1. Asymmetric Split Hero Stage */}
      <section className="border-b border-[#dbe3dd]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-10 sm:py-16 lg:py-18">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Left Copy & Next/Link Role Launchers */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#eaf1e9] border border-[#dbe3dd] text-[12px] font-semibold text-[#17383a]">
                <span className="w-2 h-2 rounded-full bg-[#df6657]" />
                <span>HL7 FHIR R4 / ABDM Schema-Aligned Emergency Vault (Demo)</span>
              </div>

              <h1 className="font-serif font-normal text-[48px] sm:text-[64px] lg:text-[76px] leading-[0.94] tracking-[-0.03em] text-[#17383a]">
                Care within <em className="cl-em">reach.</em>
              </h1>

              <p className="text-[16px] sm:text-[18px] text-[#536b60] leading-[1.6] max-w-[560px]">
                A pocket-sized ESP32 wearable pendant, a consent-driven health vault, and an instant revocable QR triage system. Built so older adults and vulnerable patients stay independent, and responders get life-saving context in seconds.
              </p>

              {/* Primary Next/Link CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/vault"
                  className="min-h-[48px] px-6 py-3 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] font-semibold text-[15px] inline-flex items-center gap-2 transition"
                >
                  <span>Explore Citizen Vault</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/auth"
                  className="min-h-[48px] px-5 py-3 rounded-full bg-white text-[#17383a] border border-[#bacbc1] hover:border-[#366f68] hover:bg-[#edf2ed] font-semibold text-[14px] inline-flex items-center gap-2 transition"
                >
                  <Shield className="w-4 h-4 text-[#366f68]" />
                  <span>Citizen / Facility Auth</span>
                </Link>

                <Link
                  href="/admin/devices"
                  className="min-h-[48px] px-4 py-3 rounded-full bg-[#edf2ed] text-[#17383a] border border-[#dbe3dd] hover:border-[#366f68] font-semibold text-[13px] inline-flex items-center gap-1.5 transition"
                >
                  <Cpu className="w-4 h-4 text-[#366f68]" />
                  <span>Admin Device Registry</span>
                </Link>
              </div>

              {/* Direct Persona Navigation Strip */}
              <div className="pt-4 border-t border-[#dbe3dd]">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#536b60] mb-3">
                  Jump directly into a dedicated workspace route
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { href: '/vault', label: 'Citizen Vault', sub: 'vault.* · Vitals & QR' },
                    { href: '/caregiver', label: 'Caregiver', sub: 'caregiver.* · Alerts' },
                    { href: '/er-triage', label: 'Doctor / ER', sub: 'er.* · Break-Glass' },
                    { href: '/asha', label: 'ASHA Kiosk', sub: 'asha.* · Offline sync' },
                  ].map((item) => {
                    const Icon = iconForRole(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="group min-h-[58px] p-3 rounded-[14px] bg-[#fafbf8] border border-[#dbe3dd] hover:border-[#366f68] hover:bg-white text-left transition flex items-start gap-2.5"
                      >
                        <span className="w-7 h-7 rounded-lg bg-[#edf2ed] border border-[#dbe3dd] text-[#17383a] group-hover:bg-[#17383a] group-hover:text-[#f2eee4] flex items-center justify-center shrink-0 transition-colors">
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-bold text-[#17383a] leading-tight">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-[#536b60] mt-0.5 truncate">
                            {item.sub}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Hero Right Hardware Stage */}
            <div className="lg:col-span-5">
              <div
                data-demo-target="hero-card"
                className="rounded-[28px] bg-[#fafbf8] border border-[#dbe3dd] p-4 sm:p-5 shadow-lg space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#eaf1e9] text-[#164e3e] border border-[#b5d9ca]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#366f68]" />
                    Simulated 3D Pendant
                  </span>
                  <div className="inline-flex p-0.5 rounded-full bg-[#edf2ed] border border-[#dbe3dd] text-[11px] font-bold">
                    {(['standby', 'sos', 'fall'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        data-demo-target={`hero-${m}-btn`}
                        onClick={() =>
                          setScenarioId(
                            m === 'sos'
                              ? 'manual-sos'
                              : m === 'fall'
                              ? 'suspected-fall'
                              : 'normal-day'
                          )
                        }
                        className={`px-2.5 py-1 rounded-full capitalize cursor-pointer transition ${
                          heroPendantMode === m
                            ? m === 'sos'
                              ? 'bg-[#df6657] text-white'
                              : m === 'fall'
                              ? 'bg-[#dfa345] text-[#17383a]'
                              : 'bg-[#17383a] text-[#f2eee4]'
                            : 'text-[#536b60] hover:text-[#17383a]'
                        }`}
                      >
                        {m === 'sos' ? 'SOS' : m === 'fall' ? 'Fall' : 'Standby'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-[340px] sm:h-[380px] rounded-[22px] bg-gradient-to-br from-[#f5f7f4] via-[#edf2ed] to-[#e1ebe5] border border-[#dbe3dd]">
                  <HeroPendantView
                    mode={heroPendantMode}
                    bpm={activeScenario.bpm}
                    spo2={activeScenario.spo2}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#536b60] px-1">
                  <span>Direct ESP32 Wi-Fi · 3.7V 320mAh Li-Po</span>
                  <Link
                    href="/hardware"
                    data-demo-target="hero-inspect-cad-link"
                    className="font-bold text-[#366f68] hover:underline"
                  >
                    Inspect Full 3D CAD →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Epidemiological Alert Marquee */}
      <div data-demo-target="live-medical-wire">
        <LiveNewsMarquee />
      </div>

      {/* 2. Dedicated Sub-Pages & Subdomain Hub Grid */}
      <section className="bg-[#f5f7f4] border-b border-[#dbe3dd] py-14 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-[640px]">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#366f68]">
                Deep-Linkable Routes &amp; Subdomains
              </span>
              <h2 className="font-serif font-normal text-[36px] sm:text-[46px] leading-[1.02] text-[#17383a] mt-1">
                Every workflow in its own focused space.
              </h2>
              <p className="text-[15px] text-[#536b60] mt-2">
                Explore interactive 3D hardware, inspect transport security, step through the 8-stage care tour, or open any role workspace directly via path or subdomain.
              </p>
            </div>
            <Link
              href="/care-in-practice/01-standby"
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[13px] font-semibold inline-flex items-center gap-2 shrink-0"
            >
              <span>Start 8-Stage Guided Tour</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="space-y-4">
            <h3 className="text-[12px] font-mono font-bold uppercase tracking-wider text-[#536b60]">
              Interactive Showcase &amp; Architecture Sub-Pages
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {showcaseRoutes.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  data-demo-target={`nav-card-${card.href.replace('/', '') || 'home'}`}
                  className="group p-5 rounded-[20px] bg-white border border-[#dbe3dd] hover:border-[#366f68] hover:shadow-md transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#edf2ed] text-[#17383a] border border-[#dbe3dd]">
                        {card.subdomain}
                      </span>
                      <span className="text-[10px] font-bold text-[#366f68]">
                        {card.badge}
                      </span>
                    </div>
                    <h4 className="font-display font-bold text-[16px] text-[#17383a] group-hover:text-[#366f68] transition-colors">
                      {card.title}
                    </h4>
                    <p className="text-[12px] font-semibold text-[#536b60]">
                      {card.subtitle}
                    </p>
                    <p className="text-[13px] text-[#536b60] leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                  <span className="text-[12px] font-bold text-[#17383a] inline-flex items-center gap-1">
                    Open {card.href.split('?')[0]} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <h3 className="text-[12px] font-mono font-bold uppercase tracking-wider text-[#536b60]">
              Clinical, Field &amp; Section 30 Security Workspaces
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {workspaceRoutes.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  className="group p-5 rounded-[20px] bg-[#fafbf8] border border-[#dbe3dd] hover:border-[#366f68] hover:bg-white hover:shadow-md transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#163638] text-[#9ad0c6]">
                        {card.subdomain}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#366f68]">
                        {card.badge}
                      </span>
                    </div>
                    <h4 className="font-display font-bold text-[16px] text-[#17383a] group-hover:text-[#366f68] transition-colors">
                      {card.title}
                    </h4>
                    <p className="text-[12px] font-semibold text-[#536b60]">
                      {card.subtitle}
                    </p>
                    <p className="text-[13px] text-[#536b60] leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                  <span className="text-[12px] font-bold text-[#366f68] inline-flex items-center gap-1">
                    Launch Workspace <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. The Need: Golden Hour & India Healthcare Reality (#edf2ed) */}
      <section className="bg-[#edf2ed] border-b border-[#dbe3dd] py-14 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="font-serif font-normal text-[36px] sm:text-[46px] leading-[1.02] tracking-[-0.02em] text-[#17383a]">
                Why emergencies stall in the <em className="cl-em">first 10 minutes.</em>
              </h2>
              <p className="text-[15px] text-[#536b60] leading-[1.65]">
                Hospital outcomes depend on what responders know before treatment begins. Locked phones, fragmented paper files, and silent daytime falls leave clinicians guessing during the golden hour.
              </p>

              <div className="space-y-3 pt-1">
                {[
                  {
                    icon: AlertTriangle,
                    title: 'Locked Phones at Accident Sites',
                    desc: 'Emergency contacts, blood group, and severe Penicillin allergies sit trapped behind lockscreens.',
                  },
                  {
                    icon: Clock,
                    title: 'Zero Medication History on Intake',
                    desc: 'Anticoagulants, cardiac stents, and insulin schedules are rarely verifiable in time.',
                  },
                  {
                    icon: WifiOff,
                    title: 'Rural Connectivity Dead Zones',
                    desc: 'Village health camps lose continuity when apps refuse to buffer offline.',
                  },
                ].map((blindspot) => {
                  const Icon = blindspot.icon;
                  return (
                    <div
                      key={blindspot.title}
                      className="p-4 rounded-[16px] bg-[#fafbf8] border border-[#dbe3dd] flex items-start gap-3.5"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#f5e4dc] border border-[#f2b7ad] text-[#9b2c1f] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-[14px] font-bold text-[#17383a]">
                          {blindspot.title}
                        </h3>
                        <p className="text-[13px] text-[#536b60] leading-relaxed mt-0.5">
                          {blindspot.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div data-demo-target="need-stats" className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
              {NEED_STATS.map((stat) => (
                <div
                  key={stat.index}
                  className={`p-6 rounded-[20px] border flex flex-col justify-between min-h-[205px] ${
                    stat.tint
                      ? 'bg-[#fafbf8] border-[#dbe3dd]'
                      : 'bg-white border-[#dbe3dd]'
                  }`}
                >
                  <div>
                    <span className="text-[11px] font-mono font-bold tracking-wider text-[#366f68]">
                      {stat.index}
                    </span>
                    <p className="font-serif text-[46px] sm:text-[52px] leading-none text-[#17383a] mt-3 tnum">
                      {stat.metric}
                    </p>
                    <p className="font-display font-bold text-[15px] text-[#17383a] mt-2">
                      {stat.label}
                    </p>
                    <p className="text-[13px] text-[#536b60] mt-1 leading-relaxed">
                      {stat.detail}
                    </p>
                  </div>
                  <span className="text-[11px] text-[#536b60] pt-4 mt-4 border-t border-[#dbe3dd]">
                    Source: {stat.source}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Biosurveillance & Rollout Horizon */}
      <section className="bg-[#f5f7f4] border-b border-[#dbe3dd] py-14 sm:py-18">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="rounded-[22px] bg-white border border-[#dbe3dd] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-[680px]">
              <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#366f68]">
                <Globe className="w-4 h-4" />
                <span>Live Public Health &amp; Outbreak Telemetry</span>
              </div>
              <h2 className="font-serif text-[28px] text-[#17383a]">
                Global Medical &amp; Outbreak Biosurveillance Radar
              </h2>
              <p className="text-[14px] text-[#536b60] leading-relaxed">
                Track active clinical safety notices, medication recalls, WHO alerts, and India district dispatches filtered live for clinicians and ASHA camps.
              </p>
            </div>

            <button
              type="button"
              data-demo-target="radar-open-btn"
              onClick={() => setShowBiosurveillanceModal(true)}
              className="min-h-[46px] px-6 py-3 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[14px] font-semibold inline-flex items-center gap-2 shrink-0 transition cursor-pointer"
            >
              <Activity className="w-4 h-4 text-[#9ad0c6]" />
              <span>Open Live Intelligence Feed</span>
            </button>
          </div>

          <div>
            <h2 className="font-serif text-[28px] text-[#17383a] mb-6">
              Rollout horizon
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ROADMAP_MILESTONES.map((item) => (
                <div
                  key={item.phase}
                  className="p-5 rounded-[18px] bg-[#fafbf8] border border-[#dbe3dd] space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        item.active ? 'bg-[#df6657]' : 'bg-[#bacbc1]'
                      }`}
                    />
                    <span className="text-[12px] font-bold uppercase tracking-wider text-[#366f68]">
                      {item.phase}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-[15px] text-[#17383a]">
                    {item.title}
                  </h3>
                  <p className="text-[13px] text-[#536b60] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Deep Pine Closing CTA Band */}
      <section className="bg-[#1b423d] text-[#f2eee4] py-14 sm:py-18">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-[620px] space-y-3">
            <h2 className="font-serif text-[36px] sm:text-[46px] leading-[1.02]">
              Ready to test the full emergency flow?
            </h2>
            <p className="text-[15px] text-[#c7dfd5] leading-relaxed">
              Launch any sub-page workspace instantaneously with simulated vs live indicators, inspect Saptarshi&apos;s exploded CAD viewer, or issue CSPRNG device tokens in Admin Device Management.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/vault"
              className="min-h-[48px] px-6 py-3 rounded-full bg-[#f2eee4] text-[#17383a] hover:bg-white font-semibold text-[14px] inline-flex items-center gap-2 transition"
            >
              <Sparkles className="w-4 h-4 text-[#df6657]" />
              <span>Launch Patient Portal</span>
            </Link>
            <Link
              href="/er-triage"
              className="min-h-[48px] px-6 py-3 rounded-full bg-[#df6657] text-white hover:bg-[#c54f40] font-semibold text-[14px] inline-flex items-center gap-2 transition"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Launch ER Triage</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Biosurveillance Radar Modal */}
      {showBiosurveillanceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#102e31]/55 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Global Medical & Outbreak Biosurveillance Radar"
            className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-[24px] bg-[#fafbf8] border border-[#dbe3dd] shadow-[var(--shadow-xl)] overflow-hidden"
          >
            <div className="px-6 py-4 bg-white border-b border-[#dbe3dd] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Globe className="w-5 h-5 text-[#366f68]" />
                <h2 className="font-serif text-[24px] text-[#17383a]">
                  Global Medical &amp; Outbreak Biosurveillance Radar
                </h2>
              </div>
              <button
                type="button"
                data-demo-target="radar-close-btn"
                onClick={() => setShowBiosurveillanceModal(false)}
                className="w-9 h-9 rounded-full border border-[#dbe3dd] bg-[#f5f7f4] hover:bg-[#edf2ed] text-[#17383a] flex items-center justify-center cursor-pointer"
                aria-label="Close Biosurveillance Radar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#f5f7f4]">
              <GlobalMedicalNews />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
