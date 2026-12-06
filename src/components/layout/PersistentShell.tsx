'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FileText,
  Menu,
  X,
  ArrowRight,
  Eye,
  Heart,
  Cpu,
  User,
  Building2,
  HeartHandshake,
  WifiOff,
  LogOut,
  ShieldCheck,
  Play,
  Square,
  Mic,
} from 'lucide-react';
import { MediSyncLogo } from '@/components/MediSyncLogo';
import { useAuth } from '@/context/AuthContext';
import { useAssistive } from '@/context/AssistiveContext';
import { useAutonomousDemo } from '@/context/AutonomousDemoContext';
import { DesignForBharatModal } from '@/components/DesignForBharatModal';
import { EmergencyVoiceCommandModal } from '@/components/EmergencyVoiceCommandModal';

const PRIMARY_NAV = [
  { href: '/', label: 'Overview', exact: true },
  { href: '/hardware', label: '3D Hardware', exact: false },
  { href: '/architecture', label: 'Architecture', exact: false },
  { href: '/care-in-practice', label: '8-Stage Tour', exact: false },
  { href: '/simulation', label: 'Simulation', exact: false },
];

const WORKSPACE_LINKS = [
  { href: '/vault', label: 'Patient Vault', roleMatch: 'PATIENT' },
  { href: '/caregiver', label: 'Caregiver', roleMatch: 'CAREGIVER' },
  { href: '/er-triage', label: 'ER Triage', roleMatch: 'DOCTOR' },
  { href: '/asha', label: 'ASHA Kiosk', roleMatch: 'CAMP_WORKER' },
  { href: '/admin/devices', label: 'Admin Devices', roleMatch: 'ADMIN' },
  { href: '/emergency', label: 'QR Lookup', roleMatch: 'QR' },
];

export function PersistentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const { user, logOut } = useAuth();
  const { prefs, setLanguage, setHighContrast } = useAssistive();
  const { isRunning: demoRunning, startDemo, stopDemo, prewarmVoice } = useAutonomousDemo();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDossierModal, setShowDossierModal] = useState(false);
  const [showVoiceCommandModal, setShowVoiceCommandModal] = useState(false);

  // Public responder triage route keeps its own stripped-down emergency header without nav chrome
  const isEmergencyScanRoute = pathname.startsWith('/emergency/');
  if (isEmergencyScanRoute) {
    return <>{children}</>;
  }

  const isNavActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const nextLanguage = () => {
    const order: Array<'en' | 'hi' | 'bn'> = ['en', 'hi', 'bn'];
    const idx = order.indexOf(prefs.language);
    setLanguage(order[(idx + 1) % order.length]);
  };

  const roleIcon = () => {
    if (!user) return <User className="w-3.5 h-3.5 text-[#366f68]" />;
    if (user.role === 'DOCTOR') return <Building2 className="w-3.5 h-3.5 text-[#df6657]" />;
    if (user.role === 'CAREGIVER') return <HeartHandshake className="w-3.5 h-3.5 text-[#366f68]" />;
    if (user.role === 'CAMP_WORKER') return <WifiOff className="w-3.5 h-3.5 text-[#366f68]" />;
    if (user.role === 'ADMIN') return <Cpu className="w-3.5 h-3.5 text-[#17383a]" />;
    return <User className="w-3.5 h-3.5 text-[#366f68]" />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7f4] text-[#17383a] overflow-x-clip">
      {/* Persistent Top Navbar */}
      <header className="sticky top-0 z-40 glass border-b border-[#dbe3dd]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-3">
          <Link href="/" className="shrink-0">
            <MediSyncLogo size={36} subtitle="Emergency Vault & CareLink" />
          </Link>

          {/* Desktop Primary Sub-Page Links */}
          <nav aria-label="Primary sections" className="hidden lg:flex items-center gap-1.5">
            {PRIMARY_NAV.map((item) => {
              const active = isNavActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-demo-target={`nav-link-${item.href}`}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#17383a] text-[#f2eee4] shadow-xs'
                      : 'text-[#536b60] hover:text-[#17383a] hover:bg-[#edf2ed]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Persistent Assistive + Automate + Auth Controls */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-demo-target="automate-btn"
              onMouseEnter={prewarmVoice}
              onFocus={prewarmVoice}
              onClick={() => (demoRunning ? stopDemo() : startDemo(0))}
              title={demoRunning ? 'Stop Automated Demo' : 'Start Automate Voice & Cursor Tour'}
              className={`min-h-[36px] px-3 py-1 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs shrink-0 ${
                demoRunning
                  ? 'bg-[#102e31] text-[#f2eee4] border border-[#72aaa0]'
                  : 'bg-[#df6657] hover:bg-[#c54f40] text-white'
              }`}
            >
              {demoRunning ? (
                <Square className="w-3 h-3 fill-current" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
              <span>{demoRunning ? 'Stop Auto' : 'Automate'}</span>
            </button>

            <button
              type="button"
              data-demo-target="voice-cmd-btn"
              onClick={() => setShowVoiceCommandModal(true)}
              title="Speak Indian-English Emergency Command (Whisper / en-IN ASR)"
              aria-label="Open Patient Voice Emergency Command"
              className="min-h-[36px] px-2.5 py-1 rounded-full text-[12px] font-bold bg-[#edf2ed] hover:bg-[#dfe9e2] text-[#17383a] border border-[#bacbc1] inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
            >
              <Mic className="w-3.5 h-3.5 text-[#df6657]" />
              <span className="hidden xl:inline">Voice SOS</span>
            </button>

            <button
              type="button"
              onClick={nextLanguage}
              title="Cycle interface language (English / Hindi / Bengali)"
              className="min-h-[36px] px-2.5 py-1 rounded-full text-[12px] font-bold bg-[#edf2ed] text-[#17383a] border border-[#dbe3dd] hover:border-[#366f68] transition cursor-pointer"
            >
              {prefs.language === 'hi' ? 'हिन्दी' : prefs.language === 'bn' ? 'বাংলা' : 'EN'}
            </button>

            <button
              type="button"
              onClick={() => setHighContrast(!prefs.highContrast)}
              title="Toggle WCAG AAA High Contrast Mode"
              aria-pressed={prefs.highContrast}
              className={`min-h-[36px] min-w-[36px] px-2.5 py-1 rounded-full text-[12px] font-bold border inline-flex items-center gap-1 transition cursor-pointer ${
                prefs.highContrast
                  ? 'bg-black text-yellow-300 border-yellow-400'
                  : 'bg-white text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">AAA</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDossierModal(true)}
              className="min-h-[36px] px-3 py-1.5 rounded-full text-[12px] font-semibold text-[#17383a] border border-[#bacbc1] bg-white hover:bg-[#edf2ed] transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-[#366f68]" />
              <span className="hidden md:inline">Dossier</span>
            </button>

            {user ? (
              <div className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full bg-white border border-[#dbe3dd] text-[12px] font-bold">
                {roleIcon()}
                <span className="max-w-[90px] truncate">{user.displayName?.split(' ')[0]}</span>
                <button
                  type="button"
                  onClick={() => logOut()}
                  className="p-1 rounded-full text-[#536b60] hover:text-[#9b2c1f] hover:bg-[#f5e4dc] cursor-pointer"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] font-semibold text-[#17383a] border border-[#bacbc1] bg-[#fafbf8] hover:border-[#366f68] transition inline-flex items-center"
              >
                Sign in
              </Link>
            )}

            <Link
              href="/vault"
              className="min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] font-semibold bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] transition inline-flex items-center gap-1"
            >
              <span>Portal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-demo-target="automate-btn-mobile"
              onMouseEnter={prewarmVoice}
              onFocus={prewarmVoice}
              onClick={() => (demoRunning ? stopDemo() : startDemo(0))}
              className={`sm:hidden min-h-[36px] px-3 py-1 rounded-full text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                demoRunning
                  ? 'bg-[#102e31] text-[#f2eee4] border border-[#72aaa0]'
                  : 'bg-[#df6657] text-white'
              }`}
              aria-label={demoRunning ? 'Stop Automated Demo' : 'Start Automated Demo'}
            >
              {demoRunning ? (
                <Square className="w-3 h-3 fill-current" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
              <span>{demoRunning ? 'Stop' : 'Automate'}</span>
            </button>

            <button
              type="button"
              data-demo-target="voice-cmd-btn"
              onClick={() => setShowVoiceCommandModal(true)}
              aria-label="Open Patient Voice Emergency Command"
              className="sm:hidden min-h-[36px] min-w-[36px] px-2 py-1 rounded-full border border-[#bacbc1] bg-white text-[#17383a] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Mic className="w-4 h-4 text-[#df6657]" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full border border-[#dbe3dd] bg-white text-[#17383a]"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Dedicated Deep-Linkable Workspace Bar (1-click switching with active-route highlight) */}
        <div className="bg-[#edf2ed]/90 border-t border-[#dbe3dd] px-4 sm:px-6 py-1.5">
          <div className="max-w-[1320px] mx-auto flex items-center justify-between gap-3">
            <nav
              aria-label="Role workspaces"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full lg:w-auto"
            >
              <span className="text-[11px] font-mono text-[#536b60] font-semibold hidden md:inline pr-1 shrink-0">
                Workspaces:
              </span>
              {WORKSPACE_LINKS.map((ws) => {
                const active = isNavActive(ws.href, false);
                return (
                  <Link
                    key={ws.href}
                    href={ws.href}
                    data-demo-target={`ws-link-${ws.href}`}
                    aria-current={active ? 'page' : undefined}
                    className={`px-2.5 py-1 rounded-full text-[11px] sm:text-[12px] font-semibold whitespace-nowrap transition-all shrink-0 ${
                      active
                        ? 'bg-[#366f68] text-white shadow-xs'
                        : 'text-[#17383a]/80 hover:text-[#17383a] hover:bg-white/80'
                    }`}
                  >
                    {ws.label}
                  </Link>
                );
              })}
            </nav>

            <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-bold text-[#164e3e] shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 text-[#366f68]" />
              HL7 FHIR R4 / ABDM Schema-Aligned
            </span>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#dbe3dd] bg-[#f5f7f4] px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-[13px] font-semibold text-[#17383a]">
              {PRIMARY_NAV.map((item) => {
                const active = isNavActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2.5 rounded-xl border ${
                      active
                        ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                        : 'bg-white border-[#dbe3dd]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl bg-white border border-[#dbe3dd]"
              >
                Sign in / Auth
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={nextLanguage}
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-full border border-[#bacbc1] bg-white text-[12px] font-semibold"
              >
                Lang: {prefs.language.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => setHighContrast(!prefs.highContrast)}
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-full border border-[#bacbc1] bg-white text-[12px] font-semibold"
              >
                {prefs.highContrast ? 'Contrast: AAA' : 'High Contrast'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowDossierModal(true);
                }}
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-full bg-[#17383a] text-[#f2eee4] text-[12px] font-semibold"
              >
                Dossier
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Page View (WebGL Canvas in CareLinkThreeProvider persists seamlessly across route swaps!) */}
      <div className="flex-1 flex flex-col w-full">{children}</div>

      {/* Persistent Botanical Clinical Footer */}
      <footer className="bg-[#fafbf8] border-t border-[#dbe3dd] py-7 px-4 sm:px-6 mt-auto">
        <div className="max-w-[1320px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-[12px] sm:text-[13px] text-[#536b60]">
          <div className="flex items-center gap-2 text-[#17383a] font-medium text-center md:text-left">
            <Heart className="w-4 h-4 text-[#df6657] shrink-0" />
            <span>
              MediSync CareLink 2026 · Built by Navneel Dutta (EEE, IEM) &amp; Saptarshi Adhikari (AIML, MSIT)
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[12px]">
            <Link href="/hardware" className="hover:text-[#17383a] font-medium">
              3D Hardware
            </Link>
            <Link href="/architecture" className="hover:text-[#17383a] font-medium">
              Architecture
            </Link>
            <Link href="/care-in-practice/01-standby" className="hover:text-[#17383a] font-medium">
              Care Tour
            </Link>
            <Link href="/admin/devices" className="hover:text-[#17383a] font-medium">
              Admin Security
            </Link>
            <span className="font-mono text-[11px] text-[#366f68]">
              HL7 FHIR R4 / ABDM Schema-Aligned
            </span>
          </div>
        </div>
      </footer>

      <DesignForBharatModal
        isOpen={showDossierModal}
        onClose={() => setShowDossierModal(false)}
      />

      <EmergencyVoiceCommandModal
        isOpen={showVoiceCommandModal}
        onClose={() => setShowVoiceCommandModal(false)}
      />
    </div>
  );
}
