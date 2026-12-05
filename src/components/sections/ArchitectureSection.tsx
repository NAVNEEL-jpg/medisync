'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Cpu,
  CheckCircle2,
  ArrowRight,
  Lock,
  Wifi,
  HardDrive,
  Database,
  ShieldCheck,
} from 'lucide-react';
import { ARCHITECTURE_NODES, MYTH_REALITY } from '@/lib/carelinkData';
import { DesignForBharatModal } from '@/components/DesignForBharatModal';

export function ArchitectureSection() {
  const [showDossier, setShowDossier] = useState(false);

  return (
    <div className="bg-[#f5f7f4] text-[#17383a]">
      {/* Section 1: Header & 4-Layer Architecture */}
      <section className="border-b border-[#dbe3dd] py-14 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-[680px]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eaf1e9] border border-[#b5d9ca] text-[12px] font-bold text-[#164e3e] mb-3">
                <Lock className="w-3.5 h-3.5 text-[#366f68]" />
                <span>arch.* · Direct ESP32 Wi-Fi + Offline Sync Specification</span>
              </span>
              <h1 className="font-serif font-normal text-[40px] sm:text-[54px] leading-[1.0] tracking-[-0.02em] text-[#17383a]">
                Four connected layers, from <em className="cl-em">chest to ER.</em>
              </h1>
              <p className="text-[15px] sm:text-[16px] text-[#536b60] leading-relaxed mt-3">
                Direct Wi-Fi HTTPS authentication, offline ring-buffer deduplication, HL7 FHIR R4 / ABDM schema-aligned storage, and zero-battery emergency QR badges speak the same open protocol.
              </p>
            </div>

            <button
              type="button"
              data-demo-target="arch-dossier-btn"
              onClick={() => setShowDossier(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-white border border-[#bacbc1] hover:border-[#366f68] text-[#17383a] text-[13px] font-semibold inline-flex items-center gap-2 shrink-0 transition cursor-pointer"
            >
              <Cpu className="w-4 h-4 text-[#366f68]" />
              <span>View Full BOM &amp; Specs Dossier</span>
            </button>
          </div>

          <div data-demo-target="arch-layers" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ARCHITECTURE_NODES.map((node) => (
              <div
                key={node.step}
                className="p-6 rounded-[18px] bg-[#fafbf8] border border-[#dbe3dd] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-9 h-9 rounded-full bg-[#17383a] text-[#f2eee4] text-[12px] font-bold tnum flex items-center justify-center">
                      {node.step}
                    </span>
                    <span className="text-[11px] font-semibold text-[#366f68]">
                      Active Architecture
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-[16px] text-[#17383a]">
                    {node.title}
                  </h2>
                  <p className="text-[12px] font-semibold text-[#366f68] mt-1">{node.subtitle}</p>
                </div>

                <p className="text-[13px] text-[#536b60] leading-relaxed mt-4 pt-4 border-t border-[#dbe3dd]">
                  {node.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Direct Wi-Fi & Offline Recovery Flow Strip */}
          <div
            data-demo-target="arch-transport"
            className="rounded-[24px] bg-[#163638] text-[#f2eee4] p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#9ad0c6] font-bold">
                  Section 30 Transport &amp; Resilience Topology
                </span>
                <h2 className="font-serif text-[28px] sm:text-[34px] text-white mt-0.5">
                  Direct ESP32 Wi-Fi HTTPS &amp; Offline Ring-Buffer Recovery
                </h2>
              </div>
              <Link
                href="/admin/devices"
                data-demo-target="nav-admin-devices"
                className="min-h-[42px] px-4 py-2 rounded-full bg-[#f2eee4] text-[#17383a] hover:bg-white text-[13px] font-bold inline-flex items-center gap-1.5"
              >
                <span>Open Admin Token Registry</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid md:grid-cols-3 gap-4 text-[13px]">
              <div className="p-5 rounded-2xl bg-[#102e31] border border-white/10 space-y-2">
                <div className="flex items-center gap-2 text-[#9ad0c6] font-bold">
                  <Wifi className="w-4 h-4" />
                  <span>Primary Path (Phone-Free)</span>
                </div>
                <p className="text-[#c7dfd5] leading-relaxed">
                  ESP32-WROOM-32D authenticates directly to MediSync REST API using a per-device
                  Bearer token (<code className="font-mono text-[#9ad0c6]">clk_...</code>) hashed via HMAC-SHA256. Zero phone app required for SOS.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#102e31] border border-white/10 space-y-2">
                <div className="flex items-center gap-2 text-[#9ad0c6] font-bold">
                  <HardDrive className="w-4 h-4" />
                  <span>Firmware Offline Ring Buffer</span>
                </div>
                <p className="text-[#c7dfd5] leading-relaxed">
                  When Wi-Fi drops, firmware caches up to 16 critical events and 24 telemetry samples
                  with deterministic <code className="font-mono text-[#9ad0c6]">clientEventId</code> keys so retries never duplicate SOS alerts.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#102e31] border border-white/10 space-y-2">
                <div className="flex items-center gap-2 text-[#9ad0c6] font-bold">
                  <Database className="w-4 h-4" />
                  <span>ASHA IndexedDB &amp; RBAC Firestore</span>
                </div>
                <p className="text-[#c7dfd5] leading-relaxed">
                  Rural ASHA kiosks buffer enrollments locally in IndexedDB and sync under server-side{' '}
                  <code className="font-mono text-[#9ad0c6]">firebase-admin</code> rules; direct client SDK writes to credentials/logs remain locked.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Assumptions vs Field Reality + Dignity */}
      <section
        data-demo-target="arch-reality-check"
        className="bg-[#edf2ed] border-b border-[#dbe3dd] py-14 sm:py-20"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-8">
          <div className="rounded-[22px] bg-[#fafbf8] border border-[#dbe3dd] p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[12px] font-bold text-[#366f68] mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Design Reality Check</span>
            </div>
            <h2 className="font-serif text-[30px] sm:text-[36px] text-[#17383a] mb-6">
              Assumptions vs. field reality
            </h2>
            <div className="divide-y divide-[#dbe3dd]">
              {MYTH_REALITY.map((row) => (
                <div
                  key={row.myth}
                  className="py-4 grid md:grid-cols-12 gap-3 md:gap-6 items-baseline"
                >
                  <p className="md:col-span-5 text-[14px] text-[#536b60] line-through decoration-[#df6657]/60">
                    {row.myth}
                  </p>
                  <p className="md:col-span-7 text-[14px] font-semibold text-[#17383a] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#366f68] shrink-0 mt-0.5" />
                    <span>{row.reality}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/hardware"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-white border border-[#bacbc1] hover:border-[#366f68] text-[13px] font-semibold text-[#17383a] inline-flex items-center gap-2"
            >
              <span>Explore 3D Hardware BOM</span>
            </Link>
            <Link
              href="/simulation"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[13px] font-semibold inline-flex items-center gap-2"
            >
              <span>Run Synchronized Care Simulation</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <DesignForBharatModal isOpen={showDossier} onClose={() => setShowDossier(false)} />
    </div>
  );
}
