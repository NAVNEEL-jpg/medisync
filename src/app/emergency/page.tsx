'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { QrCode, ShieldCheck, ArrowRight } from 'lucide-react';
import { MediSyncLogo } from '@/components/MediSyncLogo';

export default function EmergencyIndexPage() {
  const router = useRouter();
  const [patientId, setPatientId] = useState('MS-IND-89421');
  const [lookupToken, setLookupToken] = useState('CL-REV-MS-IND-89421-SECURE');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = patientId.replace('#', '').trim() || 'MS-IND-89421';
    const query = lookupToken.trim()
      ? `?token=${encodeURIComponent(lookupToken.trim())}`
      : '';
    router.push(`/emergency/${encodeURIComponent(cleanId)}${query}`);
  };

  return (
    <main className="flex-1 bg-[#f5f7f4] text-[#17383a] py-14 sm:py-20 px-4">
      <div className="max-w-[680px] mx-auto bg-white rounded-[26px] border border-[#dbe3dd] shadow-lg p-6 sm:p-10 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <MediSyncLogo size={38} subtitle="qr.* · Zero-Battery Responder Lookup" />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e5f1ec] border border-[#b5d9ca] text-[11px] font-bold text-[#164e3e]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#366f68]" />
            Token-Verified Triage
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="font-serif text-[34px] sm:text-[42px] leading-tight text-[#17383a]">
            Public Emergency QR Lookup
          </h1>
          <p className="text-[14px] text-[#536b60] leading-relaxed">
            Zero raw medical records are ever stored inside physical MediSync QR tags. Enter a Health ID and revocable lookup token below, or open the sample citizen pass.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="qr-pid" className="ms-label">
                Patient Health ID *
              </label>
              <input
                id="qr-pid"
                type="text"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="ms-input font-mono"
                required
              />
            </div>
            <div>
              <label htmlFor="qr-tok" className="ms-label">
                Revocable QR Token *
              </label>
              <input
                id="qr-tok"
                type="text"
                value={lookupToken}
                onChange={(e) => setLookupToken(e.target.value)}
                className="ms-input font-mono"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-[#9ad0c6]" />
              <span>Open Responder Triage View</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <Link
              href="/emergency/MS-IND-89421?token=CL-REV-MS-IND-89421-SECURE"
              className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#edf2ed] border border-[#dbe3dd] hover:border-[#366f68] text-[13px] font-semibold text-[#17383a] inline-flex items-center"
            >
              Sample Emergency Card (MS-IND-89421)
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
