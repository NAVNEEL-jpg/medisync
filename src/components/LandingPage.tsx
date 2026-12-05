'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield,
  HeartPulse,
  Stethoscope,
  Activity,
  PhoneCall,
  QrCode,
  Volume2,
  ArrowRight,
  Menu,
  X,
  CheckCircle2,
  Sparkles,
  FileText,
  WifiOff,
  Clock,
  Globe,
  Cpu,
  AlertTriangle,
  Play,
  Pause,
  Users,
} from 'lucide-react';
import { useAuth, UserRole } from '@/context/AuthContext';
import { useAccessibility } from '@/context/AccessibilityContext';
import { MediSyncLogo } from '@/components/MediSyncLogo';
import { HeroPendantView, HeroPendantMode } from '@/components/three/HeroPendantView';
import { PendantExplorer3D } from '@/components/three/PendantExplorer3D';
import { DesignForBharatModal } from '@/components/DesignForBharatModal';
import { GlobalMedicalNews } from '@/components/GlobalMedicalNews';
import { LiveNewsMarquee } from '@/components/LiveNewsMarquee';

interface LandingPageProps {
  onEnterPortal: (role?: UserRole) => void;
  onOpenAuthModal: () => void;
}

const NEED_STATS = [
  {
    index: '01 / INDIA',
    metric: '153M',
    label: 'Indians aged 60 and above by 2026',
    detail: 'Millions live alone or with working relatives during daytime hours.',
    source: 'LASI Wave 1 & UN Population Projections',
    tint: false,
  },
  {
    index: '02 / TRAUMA',
    metric: '1 in 3',
    label: 'Older adults experience a fall annually',
    detail: 'Delayed help after a daytime fall turns treatable incidents into hospital stays.',
    source: 'WHO Global Falls Prevention Report',
    tint: true,
  },
  {
    index: '03 / GOLDEN HOUR',
    metric: '68%',
    label: 'Emergency rooms lack medication history at intake',
    detail: 'Unresponsive trauma patients cannot state Penicillin allergies or heart stents.',
    source: 'Indian Emergency Care & ABDM Triage Review',
    tint: true,
  },
  {
    index: '04 / RURAL ACCESS',
    metric: '4.2x',
    label: 'Fewer specialists in rural and semi-urban districts',
    detail: 'Offline-first sync ensures ASHA health workers record vitals even without 4G.',
    source: 'Rural Health Statistics & MoHFW',
    tint: false,
  },
];

const CARE_STAGES = [
  {
    step: '01',
    short: 'Standby',
    title: 'Continuous baseline on the chest',
    summary:
      'Lightweight wearable lanyard powered by ESP32-WROOM-32D and a 3.7V 320mAh Li-Po cell samples pulse and motion on demand.',
    voiceEn: 'MediSync CareLink is active. Heart rate normal at 74 beats per minute.',
    voiceHi: 'मेडीसिंक केयरलिंक सक्रिय है। आपकी हृदय गति सामान्य है।',
    voiceBn: 'মেডিসিঙ্ক কেয়ারলিঙ্ক সক্রিয় আছে। আপনার হৃদস্পন্দন স্বাভাবিক রয়েছে।',
    badge: 'Low-power standby',
  },
  {
    step: '02',
    short: 'One-press SOS',
    title: 'Single-finger button with voice assurance',
    summary:
      'Pressing the recessed coral button emits an immediate alert packet over Wi-Fi, GSM, or LoRaWAN without needing a phone unlock.',
    voiceEn: 'Help alert sent to your family and clinic. Stay calm, support is notified.',
    voiceHi: 'परिवार और अस्पताल को सहायता संदेश भेज दिया गया है। कृपया शांत रहें।',
    voiceBn: 'আপনার পরিবার ও চিকিৎসকের কাছে সাহায্য বার্তা পাঠানো হয়েছে। শান্ত থাকুন।',
    badge: '< 1.2s alert dispatch',
  },
  {
    step: '03',
    short: 'Fall check',
    title: 'IMU impact detection with gentle countdown',
    summary:
      'When a hard downward impact is followed by inactivity, CareLink waits 10 seconds with an easy cancel before escalating.',
    voiceEn: 'Fall detected. Press the side button within 10 seconds if you are safe.',
    voiceHi: 'गिरने का संकेत मिला है। यदि आप ठीक हैं तो 10 सेकंड में बटन दबाएं।',
    voiceBn: 'পড়ে যাওয়ার সংকেত মিলেছে। সুস্থ থাকলে ১০ সেকেন্ডের মধ্যে বোতাম চাপুন।',
    badge: '6-axis MPU6050',
  },
  {
    step: '04',
    short: 'Family notify',
    title: 'Synchronized caregiver dashboard update',
    summary:
      'Son, daughter, or neighbor sees live vitals, GPS beacon coordinates, and one-tap acknowledgment inside the Caregiver portal.',
    voiceEn: 'Caregiver Anita has acknowledged your alert and is calling now.',
    voiceHi: 'अनीता ने आपका अलर्ट देख लिया है और वे अभी कॉल कर रही हैं।',
    voiceBn: 'অনিতা আপনার সতর্কবার্তা পেয়েছেন এবং এখনই কল করছেন।',
    badge: 'Shared Care Circle',
  },
  {
    step: '05',
    short: 'Voice assist',
    title: 'Calm spoken prompts in En / Hi / Bn',
    summary:
      'Onboard speaker and portal Assistive Mode speak medication reminders and emergency status clearly in familiar regional languages.',
    voiceEn: 'Time for morning Metformin 500 mg with water after breakfast.',
    voiceHi: 'नाश्ते के बाद सुबह की दवा लेने का समय हो गया है।',
    voiceBn: 'সকালের নাশতার পরে আপনার নির্ধারিত ওষুধ নেওয়ার সময় হয়েছে।',
    badge: 'Hindi, Bengali, English',
  },
  {
    step: '06',
    short: 'Offline queue',
    title: 'Zero-signal ASHA kiosk buffering',
    summary:
      'Health camp workers capture blood pressure and Aadhaar enrollments offline; records auto-sync encrypted when connectivity returns.',
    voiceEn: 'Record saved safely offline and queued for automatic vault synchronization.',
    voiceHi: 'रिकॉर्ड सुरक्षित रूप से सहेजा गया है और नेटवर्क मिलते ही सिंक होगा।',
    voiceBn: 'তথ্য নিরাপদে সংরক্ষিত হয়েছে এবং নেটওয়ার্ক পেলেই সিঙ্ক হবে।',
    badge: 'Local-first storage',
  },
  {
    step: '07',
    short: 'Battery-free QR',
    title: 'Anodized laser QR works even unpowered',
    summary:
      'Every pendant and wallet card carries a revocable MediSync QR code pointing directly to blood group, allergies, and ICE contacts.',
    voiceEn: 'Emergency responder QR code ready for instant read-only camera scan.',
    voiceHi: 'आपातकालीन क्यूआर कोड डॉक्टर के तुरंत स्कैन करने के लिए तैयार है।',
    voiceBn: 'জরুরি কিউআর কোড চিকিৎসকের তাৎক্ষণিক স্ক্যানের জন্য প্রস্তুত।',
    badge: 'Zero-battery backup',
  },
  {
    step: '08',
    short: 'ER Break-Glass',
    title: 'Hospital doctors inspect FHIR records under 8.4s',
    summary:
      'Authenticated doctors trigger a logged Break-Glass scan to check drug contraindications, cardiac stents, and surgical history immediately.',
    voiceEn: 'Emergency Break-Glass view unlocked. Critical Penicillin allergy flagged.',
    voiceHi: 'इमरजेंसी ब्रेक-ग्लास खुला। पेनिसिलिन एलर्जी चेतावनी सक्रिय है।',
    voiceBn: 'জরুরি ব্রেক-গ্লাস সচল হয়েছে। পেনিসিলিন অ্যালার্জি সতর্কতা দেখানো হচ্ছে।',
    badge: 'HL7 FHIR R4 / ABDM Schema',
  },
];

const ARCHITECTURE_NODES = [
  {
    step: '01',
    title: 'Wearable Sensor Node',
    subtitle: 'ESP32-WROOM-32D, MAX30102, MPU6050',
    detail: 'Reads pulse, SpO2, free-fall/impact vectors, OLED status, and direct Wi-Fi HTTPS SOS packets.',
  },
  {
    step: '02',
    title: 'Per-Device Auth & Queue',
    subtitle: 'HTTPS Bearer Token + Offline Buffer',
    detail: 'Authenticates each physical unit independently via SHA-256 hashed secrets with idempotent deduplication.',
  },
  {
    step: '03',
    title: 'Schema-Aligned Health Vault',
    subtitle: 'HL7 FHIR R4 / ABDM Patient Model',
    detail: 'Encrypted citizen timeline storing allergies, prescriptions, implants, and ICE contacts (pre-sandbox).',
  },
  {
    step: '04',
    title: 'Break-Glass Triage',
    subtitle: 'Revocable QR + Audit Ledger',
    detail: 'Paramedics and ER physicians access life-critical data cleanly with logged audit accountability.',
  },
];

const MYTH_REALITY = [
  {
    myth: 'Elderly citizens must navigate complex smartphone apps during an emergency.',
    reality: 'A single physical SOS button and spoken regional voice handle alerts with zero phone dependency.',
  },
  {
    myth: 'Medical wearables become useless as soon as the battery drains or signal drops.',
    reality: 'Laser-etched revocable QR tags work with zero battery, and ASHA nodes queue offline automatically.',
  },
  {
    myth: 'Instant emergency lookup exposes private patient data to anyone on the street.',
    reality: 'Read-only emergency cards show critical triage facts while full longitudinal history requires physician Break-Glass audit logging.',
  },
  {
    myth: 'Continuous vitals require expensive imported subscriptions beyond Tier-2/3 budgets.',
    reality: 'Commodity ESP32 hardware + open ABDM standards keep hardware affordable and repairable locally.',
  },
];

const ROADMAP_MILESTONES = [
  {
    phase: '01 · Complete',
    title: 'Hardware & Vault Core',
    desc: 'Working ESP32 pendant specs, ABDM FHIR data model, trilingual voice output, and QR route.',
    active: true,
  },
  {
    phase: '02 · Active',
    title: 'Four-Persona Clinical Portal',
    desc: 'Unified Patient, Caregiver, ER Physician, and ASHA Rural Camp dashboards connected end-to-end.',
    active: true,
  },
  {
    phase: '03 · Pilot',
    title: 'District Field Trials',
    desc: 'Ambulance intake timing benchmarks (< 8.4s EMT scan) and offline primary-care synchronization.',
    active: false,
  },
  {
    phase: '04 · Scale',
    title: 'National ABDM Interop',
    desc: 'Hospital Information Management System (HIMS) hooks and state health-mission deployment.',
    active: false,
  },
];

export function LandingPage({ onEnterPortal, onOpenAuthModal }: LandingPageProps) {
  const { user } = useAuth();
  const { speak } = useAccessibility();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'en' | 'hi' | 'bn'>('en');
  const [consoleState, setConsoleState] = useState<'normal' | 'sos' | 'fall'>('sos');
  const [heroPendantMode, setHeroPendantMode] = useState<HeroPendantMode>('standby');
  const [caregiverAcked, setCaregiverAcked] = useState(false);
  const [showJudgeModal, setShowJudgeModal] = useState(false);
  const [showBiosurveillanceModal, setShowBiosurveillanceModal] = useState(false);

  useEffect(() => {
    if (!autoAdvance) return;
    const timer = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % CARE_STAGES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [autoAdvance]);

  const currentStage = CARE_STAGES[activeStageIdx];
  const progressPct = ((activeStageIdx + 1) / CARE_STAGES.length) * 100;

  const currentVoiceText =
    voiceLang === 'hi'
      ? currentStage.voiceHi
      : voiceLang === 'bn'
      ? currentStage.voiceBn
      : currentStage.voiceEn;

  const handleLaunchRole = (role: UserRole) => {
    onEnterPortal(role);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7f4] text-[#17383a] overflow-x-hidden">
      {/* 1. Sticky Translucent CareLink Header */}
      <header className="sticky top-0 z-40 glass">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          <a href="#top" className="shrink-0">
            <MediSyncLogo size={38} subtitle="Emergency Vault & CareLink" />
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-[14px] font-medium text-[#536b60]">
            <a href="#problem" className="hover:text-[#df6657] transition-colors">
              The need
            </a>
            <a href="#device" className="hover:text-[#df6657] transition-colors">
              Architecture
            </a>
            <a href="#care" className="hover:text-[#df6657] transition-colors">
              Care in practice
            </a>
            <a href="#console" className="hover:text-[#df6657] transition-colors">
              Live console
            </a>
            <a href="#trust" className="hover:text-[#df6657] transition-colors">
              Trust
            </a>
          </nav>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowJudgeModal(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-full text-[13px] font-semibold text-[#17383a] border border-[#bacbc1] bg-white hover:bg-[#edf2ed] transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-[#366f68]" />
              <span>Dossier</span>
            </button>

            <button
              type="button"
              onClick={onOpenAuthModal}
              className="min-h-[40px] px-4 py-2 rounded-full text-[13px] font-semibold text-[#17383a] border border-[#bacbc1] bg-[#fafbf8] hover:border-[#366f68] transition cursor-pointer"
            >
              Sign in
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => onEnterPortal(user.role)}
                className="min-h-[40px] px-4 py-2 rounded-full text-[13px] font-semibold bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] transition cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleLaunchRole('PATIENT')}
                className="min-h-[40px] px-4 py-2 rounded-full text-[13px] font-semibold bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] transition cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Try Live Demo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-[#dbe3dd] bg-white text-[#17383a]"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#dbe3dd] bg-[#f5f7f4] px-5 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-[14px] font-medium text-[#17383a]">
              <a
                href="#problem"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl bg-white border border-[#dbe3dd]"
              >
                The need
              </a>
              <a
                href="#device"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl bg-white border border-[#dbe3dd]"
              >
                Architecture
              </a>
              <a
                href="#care"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl bg-white border border-[#dbe3dd]"
              >
                Care workflow
              </a>
              <a
                href="#console"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl bg-white border border-[#dbe3dd]"
              >
                Live console
              </a>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuthModal();
                }}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-full border border-[#bacbc1] bg-white text-[13px] font-semibold text-[#17383a]"
              >
                Sign in / Register
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLaunchRole('PATIENT');
                }}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-full bg-[#17383a] text-[#f2eee4] text-[13px] font-semibold"
              >
                Launch Citizen Demo
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. Asymmetric Split Hero Stage */}
      <section id="top" className="border-b border-[#dbe3dd]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Left Copy & Role Launchers */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#eaf1e9] border border-[#dbe3dd] text-[12px] font-semibold text-[#17383a]">
                <span className="w-2 h-2 rounded-full bg-[#df6657]" />
                <span>HL7 FHIR R4 / ABDM Schema-Aligned Emergency Vault (Demo)</span>
              </div>

              <h1 className="font-serif font-normal text-[48px] sm:text-[64px] lg:text-[78px] leading-[0.94] tracking-[-0.03em] text-[#17383a]">
                Care within <em className="cl-em">reach.</em>
              </h1>

              <p className="text-[16px] sm:text-[18px] text-[#536b60] leading-[1.6] max-w-[560px]">
                A pocket-sized ESP32 wearable pendant, a consent-driven health vault, and an instant revocable QR triage system. Built so older adults and vulnerable patients stay independent, and responders get life-saving context in seconds.
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleLaunchRole('PATIENT')}
                  className="min-h-[48px] px-6 py-3 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] font-semibold text-[15px] inline-flex items-center gap-2 transition cursor-pointer"
                >
                  <span>Explore Citizen Vault</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="min-h-[48px] px-5 py-3 rounded-full bg-white text-[#17383a] border border-[#bacbc1] hover:border-[#366f68] hover:bg-[#edf2ed] font-semibold text-[14px] inline-flex items-center gap-2 transition cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-[#366f68]" />
                  <span>Citizen / Facility Auth</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLaunchRole('ADMIN')}
                  className="min-h-[48px] px-4 py-3 rounded-full bg-[#edf2ed] text-[#17383a] border border-[#dbe3dd] hover:border-[#366f68] font-semibold text-[13px] inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Cpu className="w-4 h-4 text-[#366f68]" />
                  <span>Admin Device Registry</span>
                </button>
              </div>

              {/* 4-Persona Direct Workflow Strip */}
              <div className="pt-4 border-t border-[#dbe3dd]">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#536b60] mb-3">
                  Jump directly into a role workspace
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    {
                      role: 'PATIENT' as UserRole,
                      label: 'Citizen Vault',
                      sub: 'Vitals & QR tag',
                      icon: HeartPulse,
                    },
                    {
                      role: 'CAREGIVER' as UserRole,
                      label: 'Caregiver',
                      sub: 'Live alerts & feed',
                      icon: Users,
                    },
                    {
                      role: 'DOCTOR' as UserRole,
                      label: 'Doctor / ER',
                      sub: 'Break-Glass scan',
                      icon: Stethoscope,
                    },
                    {
                      role: 'CAMP_WORKER' as UserRole,
                      label: 'ASHA Kiosk',
                      sub: 'Offline camp sync',
                      icon: WifiOff,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        onClick={() => handleLaunchRole(item.role)}
                        className="group min-h-[58px] p-3 rounded-[14px] bg-[#fafbf8] border border-[#dbe3dd] hover:border-[#366f68] hover:bg-white text-left transition cursor-pointer flex items-start gap-2.5"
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
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Hero Right Hardware Stage */}
            <div className="lg:col-span-5">
              <div className="rounded-[28px] bg-[#fafbf8] border border-[#dbe3dd] p-4 sm:p-5 shadow-lg space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#eaf1e9] text-[#164e3e] border border-[#b5d9ca]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#366f68]" />
                      Simulated 3D Pendant
                    </span>
                  </div>
                  <div className="inline-flex p-0.5 rounded-full bg-[#edf2ed] border border-[#dbe3dd] text-[11px] font-bold">
                    {(['standby', 'sos', 'fall'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setHeroPendantMode(m)}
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
                    bpm={heroPendantMode === 'sos' ? 114 : heroPendantMode === 'fall' ? 102 : 74}
                    spo2={heroPendantMode === 'sos' ? 95 : 98}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#536b60] px-1">
                  <span>Direct ESP32 Wi-Fi · 3.7V 320mAh Li-Po</span>
                  <a href="#device" className="font-bold text-[#366f68] hover:underline">
                    Inspect Internal CAD ↓
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Epidemiological Alert Marquee */}
      <LiveNewsMarquee />

      {/* 3. The Need: Golden Hour & India Healthcare Reality (#edf2ed Soft Sage Band) */}
      <section id="problem" className="bg-[#edf2ed] border-b border-[#dbe3dd] py-16 sm:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Narrative + 3 Golden Hour Blind Spots */}
            <div className="lg:col-span-5 space-y-6">
              <h2 className="font-serif font-normal text-[36px] sm:text-[48px] leading-[1.02] tracking-[-0.02em] text-[#17383a]">
                Why emergencies stall in the <em className="cl-em">first 10 minutes.</em>
              </h2>

              <p className="text-[15px] sm:text-[16px] text-[#536b60] leading-[1.65]">
                Hospital outcomes depend on what responders know before treatment begins. Locked phones, fragmented paper files, and silent daytime falls leave clinicians guessing during the golden hour.
              </p>

              <div className="space-y-3 pt-2">
                {[
                  {
                    icon: AlertTriangle,
                    title: 'Locked Phones at Accident Sites',
                    desc: 'Emergency contacts, blood group, and severe Penicillin allergies sit trapped behind biometric lockscreens.',
                  },
                  {
                    icon: Clock,
                    title: 'Zero Medication History on Intake',
                    desc: 'Anticoagulants, cardiac stents, and insulin schedules are rarely verifiable when time is critical.',
                  },
                  {
                    icon: WifiOff,
                    title: 'Rural Connectivity Dead Zones',
                    desc: 'Village health camps lose continuity when cloud apps refuse to store new patients offline.',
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

            {/* Right 2x2 Asymmetric Editorial Stat Grid */}
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
              {NEED_STATS.map((stat) => (
                <article
                  key={stat.index}
                  className={`p-6 rounded-[20px] border border-[#dbe3dd] flex flex-col justify-between min-h-[210px] ${
                    stat.tint ? 'bg-[#e3ece2]' : 'bg-[#fafbf8]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[#536b60]">
                    <span>{stat.index}</span>
                    <span className="w-2 h-2 rounded-full bg-[#366f68]/50" />
                  </div>

                  <div className="my-4">
                    <p className="font-serif text-[44px] sm:text-[52px] leading-none text-[#17383a] tnum">
                      {stat.metric}
                    </p>
                    <p className="font-display font-semibold text-[15px] text-[#17383a] mt-2.5 leading-snug">
                      {stat.label}
                    </p>
                    <p className="text-[13px] text-[#536b60] mt-1 leading-relaxed">
                      {stat.detail}
                    </p>
                  </div>

                  <p className="pt-3 border-t border-[#dbe3dd] text-[11px] font-medium text-[#536b60]">
                    Source: {stat.source}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. System Architecture Pipeline (#f5f7f4 Paper Surface) */}
      <section id="device" className="bg-[#f5f7f4] border-b border-[#dbe3dd] py-16 sm:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-[620px]">
              <h2 className="font-serif font-normal text-[36px] sm:text-[48px] leading-[1.02] tracking-[-0.02em] text-[#17383a]">
                Four connected layers, from <em className="cl-em">wrist to ER.</em>
              </h2>
              <p className="text-[15px] text-[#536b60] leading-relaxed mt-3">
                Hardware, offline camp buffering, ABDM FHIR records, and zero-battery emergency tags speak the same open schema.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowJudgeModal(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-white border border-[#bacbc1] hover:border-[#366f68] text-[#17383a] text-[13px] font-semibold inline-flex items-center gap-2 shrink-0 transition cursor-pointer"
            >
              <Cpu className="w-4 h-4 text-[#366f68]" />
              <span>View System Architecture &amp; Specs</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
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
                  <h3 className="font-display font-bold text-[16px] text-[#17383a]">
                    {node.title}
                  </h3>
                  <p className="text-[12px] font-semibold text-[#366f68] mt-1">
                    {node.subtitle}
                  </p>
                </div>

                <p className="text-[13px] text-[#536b60] leading-relaxed mt-4 pt-4 border-t border-[#dbe3dd]">
                  {node.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Interactive CareLink 3D Explorer (Wearable Lanyard / Exterior Hotspots / On-Demand Exploded CAD) */}
          <PendantExplorer3D />
        </div>
      </section>

      {/* 5. Care in Practice: 8-Stage Interactive Flow + Live Trilingual Speech */}
      <section id="care" className="bg-[#f5f7f4] border-b border-[#dbe3dd] py-16 sm:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif font-normal text-[36px] sm:text-[48px] leading-[1.02] tracking-[-0.02em] text-[#17383a]">
                Care in <em className="cl-em">practice.</em>
              </h2>
              <p className="text-[15px] text-[#536b60] mt-2">
                Walk through every moment from quiet morning wear to hospital admission.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[13px] font-semibold text-[#536b60] tnum">
                Stage {currentStage.step} of 08
              </span>
              <button
                type="button"
                onClick={() => setAutoAdvance((prev) => !prev)}
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-[12px] font-semibold border inline-flex items-center gap-1.5 transition cursor-pointer ${
                  autoAdvance
                    ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                    : 'bg-white text-[#17383a] border-[#bacbc1] hover:border-[#366f68]'
                }`}
              >
                {autoAdvance ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoAdvance ? 'Pause Tour' : 'Auto Tour'}</span>
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-1.5 w-full rounded-full bg-[#e1e9e1] overflow-hidden mb-8">
            <div
              className="h-full rounded-full bg-[#366f68] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Step Selector List */}
            <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2">
              {CARE_STAGES.map((stage, idx) => {
                const selected = idx === activeStageIdx;
                return (
                  <button
                    key={stage.step}
                    type="button"
                    onClick={() => {
                      setAutoAdvance(false);
                      setActiveStageIdx(idx);
                    }}
                    className={`min-h-[46px] p-3 rounded-[14px] border text-left transition cursor-pointer flex items-center gap-3 ${
                      selected
                        ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                        : 'bg-[#fafbf8] text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
                    }`}
                  >
                    <span
                      className={`text-[12px] font-bold tnum shrink-0 ${
                        selected ? 'text-[#9ad0c6]' : 'text-[#536b60]'
                      }`}
                    >
                      {stage.step}
                    </span>
                    <span className="text-[13px] font-semibold truncate">{stage.short}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Stage Showcase Card & Trilingual Voice Preview */}
            <div className="lg:col-span-7 rounded-[24px] bg-[#edf2ed] border border-[#dbe3dd] p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-white border border-[#dbe3dd] text-[12px] font-semibold text-[#17383a] tnum">
                  Stage {currentStage.step} · {currentStage.badge}
                </span>
                <button
                  type="button"
                  onClick={() => handleLaunchRole(activeStageIdx >= 6 ? 'DOCTOR' : 'PATIENT')}
                  className="text-[13px] font-semibold text-[#366f68] hover:text-[#17383a] inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Try this in live portal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <h3 className="font-serif text-[28px] sm:text-[34px] leading-tight text-[#17383a]">
                  {currentStage.title}
                </h3>
                <p className="text-[15px] text-[#536b60] leading-relaxed mt-2">
                  {currentStage.summary}
                </p>
              </div>

              {/* Trilingual Voice Prompt Card */}
              <div className="rounded-[18px] bg-white border border-[#dbe3dd] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#536b60]">
                    <Volume2 className="w-4 h-4 text-[#df6657]" />
                    <span>Spoken CareLink guidance preview</span>
                  </div>

                  <div className="inline-flex rounded-full p-1 bg-[#edf2ed] border border-[#dbe3dd]">
                    {[
                      { code: 'en' as const, label: 'English' },
                      { code: 'hi' as const, label: 'हिन्दी' },
                      { code: 'bn' as const, label: 'বাংলা' },
                    ].map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setVoiceLang(lang.code)}
                        className={`px-3 py-1 rounded-full text-[12px] font-semibold transition cursor-pointer ${
                          voiceLang === lang.code
                            ? 'bg-[#17383a] text-[#f2eee4]'
                            : 'text-[#536b60] hover:text-[#17383a]'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-[15px] sm:text-[16px] font-medium text-[#17383a] bg-[#fafbf8] border border-[#dbe3dd] rounded-xl p-3.5">
                  &ldquo;{currentVoiceText}&rdquo;
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => speak(currentVoiceText)}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#366f68] text-white hover:bg-[#2a5953] text-[13px] font-semibold inline-flex items-center gap-2 transition cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Speak this prompt aloud</span>
                  </button>

                  <span className="text-[12px] text-[#536b60]">
                    Works natively in browser &amp; pendant I2S audio
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Deep Pine Contrast Anchor: Synchronized Tri-Pane Care Circle Preview (#163638) */}
      <section id="console" className="bg-[#163638] text-[#f2eee4] py-16 sm:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-[600px]">
              <span className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-wider uppercase text-[#9ad0c6]">
                <span className="w-2 h-2 rounded-full bg-[#df6657]" />
                Synchronized Care Circle Simulation
              </span>
              <h2 className="font-serif font-normal text-[36px] sm:text-[48px] leading-[1.02] text-[#f2eee4] mt-2">
                Three views stay aligned in real time.
              </h2>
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
                  className={`min-h-[40px] px-4 py-2 rounded-full text-[13px] font-semibold border transition cursor-pointer ${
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
                <h3 className="font-serif text-[26px] text-[#17383a]">Rajesh Sharma</h3>
                <p className="text-[13px] text-[#536b60]">ABHA 91-4821-3390 · Pendant #CL-804</p>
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

              <button
                type="button"
                onClick={() => handleLaunchRole('PATIENT')}
                className="w-full min-h-[42px] rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[13px] font-semibold transition cursor-pointer"
              >
                Open Patient Workspace
              </button>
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
                <h3 className="font-serif text-[26px] text-[#17383a]">Family Circle Alert</h3>
                <p className="text-[13px] text-[#536b60]">
                  {consoleState === 'normal'
                    ? 'All morning medications confirmed. Resting baseline stable.'
                    : consoleState === 'sos'
                    ? 'Manual SOS triggered from bedroom wing. GPS + vitals attached.'
                    : 'Sudden 2.8G fall vector recorded. 10-second check elapsed.'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#dbe3dd] flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12px] font-bold text-[#17383a]">
                    {caregiverAcked ? 'Acknowledged by Daughter' : 'Primary Contact Ready'}
                  </p>
                  <p className="text-[11px] text-[#536b60]">Spoken reassurance dispatched</p>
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

              <button
                type="button"
                onClick={() => handleLaunchRole('CAREGIVER')}
                className="w-full min-h-[42px] rounded-full bg-white text-[#17383a] border border-[#bacbc1] hover:border-[#366f68] text-[13px] font-semibold transition cursor-pointer"
              >
                Open Caregiver Dashboard
              </button>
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
                <h3 className="font-serif text-[26px] text-[#17383a]">Trauma Bay Intake</h3>
                <div className="mt-2 p-2.5 rounded-xl bg-[#f5e4dc] border border-[#f2b7ad] text-[#9b2c1f] text-[12px] font-semibold">
                  Critical Allergy: Penicillin (Anaphylaxis) · Blood Group O+
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-[#dbe3dd]">
                <div className="flex items-center justify-between text-[11px] text-[#536b60] mb-1.5">
                  <span>ECG / PPG Telemetry Trace</span>
                  <span className="font-semibold text-[#366f68]">HL7 FHIR Synced</span>
                </div>
                <svg viewBox="0 0 220 34" className="w-full h-8 stroke-[#366f68] fill-none stroke-[2]">
                  <path d="M0,18 L34,18 L42,6 L50,30 L58,10 L66,22 L74,18 L124,18 L132,6 L140,30 L148,10 L156,22 L164,18 L220,18" />
                </svg>
              </div>

              <button
                type="button"
                onClick={() => handleLaunchRole('DOCTOR')}
                className="w-full min-h-[42px] rounded-full bg-[#366f68] text-white hover:bg-[#2a5953] text-[13px] font-semibold transition cursor-pointer"
              >
                Open ER Physician Terminal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Trust, Myth vs Reality & Global Biosurveillance Launch (#edf2ed) */}
      <section id="trust" className="bg-[#edf2ed] border-b border-[#dbe3dd] py-16 sm:py-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-16">
          {/* Principles Grid */}
          <div>
            <h2 className="font-serif font-normal text-[36px] sm:text-[48px] leading-[1.02] text-[#17383a]">
              Designed for <em className="cl-em">dignity</em> and auditability.
            </h2>

            <div className="grid md:grid-cols-3 gap-4 mt-8">
              {[
                {
                  icon: Shield,
                  title: 'Consent-first privacy',
                  desc: 'Only trauma-essential markers open on emergency QR scan. Full clinical records require logged physician Break-Glass authorization.',
                },
                {
                  icon: Volume2,
                  title: 'Assistive Mode built in',
                  desc: 'WCAG AAA yellow-on-black contrast override, 118% to 135% scalable typography, and regional voice synthesis in En, Hi, and Bn.',
                },
                {
                  icon: QrCode,
                  title: 'Offline & unpowered fallback',
                  desc: 'Laser-etched QR cards still inform paramedics when batteries run dry, while ASHA tablets queue enrollments cleanly without signal.',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="p-6 rounded-[18px] bg-[#fafbf8] border border-[#dbe3dd] space-y-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#edf2ed] border border-[#dbe3dd] text-[#17383a] flex items-center justify-center">
                      <Icon className="w-5 h-5 text-[#366f68]" />
                    </div>
                    <h3 className="font-display font-bold text-[16px] text-[#17383a]">
                      {card.title}
                    </h3>
                    <p className="text-[14px] text-[#536b60] leading-relaxed">{card.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Myth vs Reality Table */}
          <div className="rounded-[22px] bg-[#fafbf8] border border-[#dbe3dd] p-6 sm:p-8">
            <h3 className="font-serif text-[28px] sm:text-[34px] text-[#17383a] mb-6">
              Assumptions vs field reality
            </h3>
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

          {/* Global Biosurveillance & CDC Intelligence Card */}
          <div className="rounded-[22px] bg-white border border-[#dbe3dd] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-[680px]">
              <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#366f68]">
                <Globe className="w-4 h-4" />
                <span>Live Public Health &amp; Outbreak Telemetry</span>
              </div>
              <h3 className="font-serif text-[28px] text-[#17383a]">
                Global Medical &amp; Outbreak Biosurveillance Radar
              </h3>
              <p className="text-[14px] text-[#536b60] leading-relaxed">
                Track active clinical safety notices, medication recalls, WHO alerts, and India district dispatches filtered live for clinicians and ASHA camps.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowBiosurveillanceModal(true)}
              className="min-h-[46px] px-6 py-3 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[14px] font-semibold inline-flex items-center gap-2 shrink-0 transition cursor-pointer"
            >
              <Activity className="w-4 h-4 text-[#9ad0c6]" />
              <span>Open Live Intelligence Feed</span>
            </button>
          </div>

          {/* 4-Milestone Implementation Strip */}
          <div>
            <h3 className="font-serif text-[28px] text-[#17383a] mb-6">Rollout horizon</h3>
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
                  <h4 className="font-display font-bold text-[15px] text-[#17383a]">
                    {item.title}
                  </h4>
                  <p className="text-[13px] text-[#536b60] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Deep Pine Closing CTA Band (#1b423d) */}
      <section className="bg-[#1b423d] text-[#f2eee4] py-16 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-[620px] space-y-3">
            <h2 className="font-serif text-[38px] sm:text-[50px] leading-[1.02]">
              Ready to test the full emergency flow?
            </h2>
            <p className="text-[15px] text-[#c7dfd5] leading-relaxed">
              Launch any persona workspace instantaneously with seeded demo data (simulated vs live clearly labeled), provision ESP32 credentials in Admin Device Management, or register a citizen/hospital demo vault.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleLaunchRole('PATIENT')}
              className="min-h-[48px] px-6 py-3 rounded-full bg-[#f2eee4] text-[#17383a] hover:bg-white font-semibold text-[14px] inline-flex items-center gap-2 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#df6657]" />
              <span>Launch Patient Portal</span>
            </button>
            <button
              type="button"
              onClick={() => handleLaunchRole('DOCTOR')}
              className="min-h-[48px] px-6 py-3 rounded-full bg-[#df6657] text-white hover:bg-[#c54f40] font-semibold text-[14px] inline-flex items-center gap-2 transition cursor-pointer"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Launch ER Triage</span>
            </button>
          </div>
        </div>
      </section>

      {/* 9. Clean Botanical Footer */}
      <footer className="bg-[#f5f7f4] border-t border-[#dbe3dd] py-8">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#536b60]">
          <MediSyncLogo size={32} subtitle={null} />
          <p className="text-center sm:text-right">
            MediSync CareLink 2026 · Built by Navneel Dutta (EEE, IEM — MediSync Platform) &amp; Saptarshi Adhikari (AIML, MSIT — CareLink 3D Hardware) · HL7 FHIR R4 / ABDM Schema-Aligned
          </p>
        </div>
      </footer>

      {/* Architecture & Evaluation Modal */}
      <DesignForBharatModal
        isOpen={showJudgeModal}
        onClose={() => setShowJudgeModal(false)}
      />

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
