'use client';

import React, { useState, useEffect } from 'react';
import { useAuth, UserRole } from '@/context/AuthContext';
import { FrontAuthPage } from '@/components/FrontAuthPage';
import { LandingPage } from '@/components/LandingPage';
import { ClientDashboard } from '@/components/ClientDashboard';
import { HospitalDashboard } from '@/components/HospitalDashboard';
import { CaregiverDashboard } from '@/components/CaregiverDashboard';
import { AssistanceCampKiosk } from '@/components/AssistanceCampKiosk';
import { AdminDeviceManager } from '@/components/AdminDeviceManager';
import { HardwarePodView } from '@/components/three/HardwarePodView';
import { AssistiveModeBar } from '@/components/AssistiveModeBar';
import { INITIAL_PATIENTS } from '@/lib/mockDatabase';
import { PatientProfile } from '@/lib/types';
import { MediSyncLogo } from '@/components/MediSyncLogo';
import { AiHealthBot } from '@/components/AiHealthBot';
import {
  Building2,
  User,
  HeartHandshake,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Heart,
  Globe2,
  Cpu,
  Layers,
  ChevronDown,
} from 'lucide-react';

function buildEmptyPatientProfile(currentUser: NonNullable<ReturnType<typeof useAuth>['user']>): PatientProfile {
  const name = currentUser.displayName || currentUser.email?.split('@')[0] || 'New Patient';
  const cleanUid = (currentUser.uid || 'NEW01').replace(/[^a-zA-Z0-9]/g, '');
  const idSuffix = cleanUid.length >= 6 ? cleanUid.slice(-6).toUpperCase() : cleanUid.toUpperCase().padStart(6, '0');
  return {
    id: `MS-IND-${idSuffix}`,
    fullName: name,
    aadhaarNumber: currentUser.aadhaarNumber || '',
    mobileNumber: currentUser.phoneNumber || '',
    dob: '',
    gender: 'Male',
    bloodGroup: (currentUser.bloodGroup as any) || 'O+',
    address: '',
    city: '',
    state: '',
    existingConditions: [],
    pastDiseases: [],
    surgeriesAndImplants: [],
    allergies: [],
    vitals: {
      bloodPressure: '120/80 mmHg',
      heartRate: 72,
      spO2: 98,
      bloodSugar: '110 mg/dL',
      temperature: '98.6 °F',
      lastRecorded: new Date().toISOString(),
    },
    prescriptions: [],
    emergencyContacts: currentUser.phoneNumber ? [
      {
        id: 'ec-1',
        name: `${name} (Self)`,
        relationship: 'Self / Guardian',
        phone: currentUser.phoneNumber,
        isPrimary: true,
      }
    ] : [],
    nominees: [],
    organDonor: false,
    dnrStatus: false,
    hasCompletedSetup: false,
    hasNoKnownAllergies: true,
    diagnostics: [],
    surgicalLogs: [],
    lastProfileUpdate: new Date().toISOString(),
    lastUpdatedBy: `${name} (Self)`,
    vitalsHistory: [
      {
        id: `vh-init-${Date.now()}`,
        timestamp: new Date().toISOString(),
        recordedBy: `${name} (Self / Profile Setup)`,
        heartRate: 72,
        bloodPressure: '120/80 mmHg',
        spO2: 98,
        bloodSugar: '110 mg/dL',
        notes: 'Baseline initial vitals registration.',
      },
    ],
    nextReviewDueDate: '',
    isRegisteredAtOfflineCamp: false,
    accessLogs: [],
  };
}

export default function Home() {
  const { user, logOut, quickLoginAs } = useAuth();
  const [patient, setPatient] = useState<PatientProfile>(INITIAL_PATIENTS[0]);
  const [currentView, setCurrentView] = useState<'landing' | 'auth' | 'app'>('landing');

  useEffect(() => {
    if (!user) {
      if (currentView === 'app') setCurrentView('landing');
      return;
    }
    setCurrentView('app');

    const isDemo = user.uid === 'demo-pat-01' || user.email === 'rajesh.sharma@gmail.com' || user.authProvider === 'demo';
    if (isDemo) {
      setPatient(INITIAL_PATIENTS[0]);
    } else {
      const saved = typeof window !== 'undefined' ? localStorage.getItem(`medisync_patient_${user.uid}`) : null;
      if (saved) {
        try {
          setPatient(JSON.parse(saved));
        } catch {
          setPatient(buildEmptyPatientProfile(user));
        }
      } else {
        setPatient(buildEmptyPatientProfile(user));
      }
    }
  }, [user]);

  const handleUpdatePatient: React.Dispatch<React.SetStateAction<PatientProfile>> = (val) => {
    setPatient((prev) => {
      const next = typeof val === 'function' ? (val as any)(prev) : val;
      if (user && user.uid && user.authProvider !== 'demo') {
        try {
          localStorage.setItem(`medisync_patient_${user.uid}`, JSON.stringify(next));
          localStorage.setItem(`medisync_patient_${next.id}`, JSON.stringify(next));
        } catch (e) {
          console.warn('Could not cache patient profile:', e);
        }
      }
      return next;
    });
  };

  // 1. Show Landing Page if unauthenticated or explicitly requested
  if ((!user && currentView === 'landing') || (user && currentView === 'landing')) {
    return (
      <LandingPage
        onEnterPortal={(targetRole) => {
          if (targetRole) quickLoginAs(targetRole);
          setCurrentView('app');
        }}
        onOpenAuthModal={() => setCurrentView('auth')}
      />
    );
  }

  // 2. Show Auth Page
  if (!user || currentView === 'auth') {
    return (
      <div className="relative">
        <button
          onClick={() => setCurrentView('landing')}
          className="hidden lg:inline-flex fixed top-4 left-4 z-50 px-3.5 py-1.5 rounded-full bg-[#163638]/95 text-[#f2eee4] border border-[#285659] text-xs font-semibold backdrop-blur-md shadow-sm hover:bg-[#102e31] transition-colors cursor-pointer"
        >
          ← Back to Showcase
        </button>
        <FrontAuthPage
          onBack={() => setCurrentView('landing')}
          onEnterDashboard={() => {
            setCurrentView('app');
          }}
        />
      </div>
    );
  }

  const isHospitalRole = user.role === 'DOCTOR';
  const isCampWorkerRole = user.role === 'CAMP_WORKER';
  const isCaregiverRole = user.role === 'CAREGIVER';
  const isAdminRole = user.role === 'ADMIN';
  const isPatientRole = user.role === 'PATIENT';

  return (
    <div className="min-h-screen flex flex-col font-body" style={{ background: 'var(--color-background)' }}>
      {/* ── Status micro-bar ──────────────────────────────────── */}
      <div className="px-3 sm:px-4 py-1.5 sm:py-2 bg-[#163638] border-b border-[#245254]">
        <div className="max-w-[1320px] mx-auto flex items-center justify-between gap-2 text-[12px] sm:text-[13px] font-body text-[#b4ccc8]">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-md overflow-hidden shrink-0 border border-white/15">
              <img src="/medisync-logo.jpg" alt="MediSync CareLink" className="w-full h-full object-cover" />
            </div>
            <span className="font-bold text-[12px] sm:text-[14px] text-[#f2eee4] truncate">
              MediSync CareLink <span className="hidden xs:inline">· Accessible Healthcare Vault</span>
            </span>
            <span className="hidden sm:inline text-[#9ad0c6]/50">·</span>
            <span className="hidden sm:inline font-mono text-[12px] text-[#9ad0c6]">
              HL7 FHIR R4 / ABDM Schema-Aligned
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-[11px] sm:text-[12px] shrink-0 font-body">
            <button
              onClick={() => setCurrentView('landing')}
              className="text-xs text-[#9ad0c6] hover:text-white font-semibold underline underline-offset-2 cursor-pointer hidden md:inline"
            >
              Public Showcase
            </button>
            <span className="hidden sm:inline text-[#b4ccc8]">Health ID:</span>
            <span className="font-mono font-bold text-[#f2eee4] px-2 py-0.5 rounded bg-white/10 text-[11px] tnum">
              {patient.id}
            </span>
            <div className="w-2 h-2 rounded-full bg-[#72aaa0]" />
          </div>
        </div>
      </div>

      {/* ── Main App Header ───────────────────────────────────── */}
      <header className="sticky top-0 z-40 px-3 sm:px-6 py-2.5 sm:py-3.5 transition-all glass">
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
          {/* Logo & Trust Badge */}
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <MediSyncLogo
              size={36}
              subtitle="Assistive Healthcare Vault"
              subtitleClass="hidden sm:block text-[11px] text-[#536b60] font-medium"
            />
            <span
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold bg-[#e5f1ec] text-[#164e3e] border border-[#b5d9ca]"
              title="Data structures aligned with ABDM & HL7 FHIR R4 (Pre-Sandbox Demo)"
            >
              <ShieldCheck className="w-4 h-4 text-[#366f68]" />
              ABDM Schema-Aligned
            </span>
          </div>

          {/* User chip & Sign Out (stays top-right on mobile) */}
          <div className="flex items-center gap-2 lg:order-last">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-[13px] font-display font-bold shrink-0 bg-white border border-[#dbe3dd] text-[#17383a]">
              <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-[#edf2ed]">
                {isHospitalRole ? (
                  <Building2 className="w-3.5 h-3.5 text-[#df6657]" />
                ) : isCaregiverRole ? (
                  <HeartHandshake className="w-3.5 h-3.5 text-[#366f68]" />
                ) : isAdminRole ? (
                  <Cpu className="w-3.5 h-3.5 text-[#17383a]" />
                ) : (
                  <User className="w-3.5 h-3.5 text-[#366f68]" />
                )}
              </div>
              <span className="max-w-[110px] truncate">
                {user.displayName?.split(' ')[0] || user.displayName}
              </span>
            </div>

            <button
              onClick={() => {
                logOut();
                setCurrentView('landing');
              }}
              className="p-2 rounded-full transition-all cursor-pointer press-scale shrink-0 min-w-[38px] min-h-[38px] flex items-center justify-center text-[#536b60] hover:text-[#9b2c1f] hover:bg-[#f5e4dc] border border-transparent hover:border-[#f2b7ad]"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Role Switcher (wraps below cleanly on small mobile, inline center on desktop) */}
          <div className="order-last lg:order-none w-full lg:w-auto flex items-center justify-between sm:justify-center bg-[#edf2ed] p-1 rounded-full border border-[#dbe3dd] text-[12px] overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-mono text-[#536b60] px-2 font-semibold hidden md:inline">Role:</span>
            <button
              onClick={() => quickLoginAs('PATIENT')}
              className={`flex-1 lg:flex-initial px-2.5 sm:px-3 py-1 rounded-full font-semibold transition-all whitespace-nowrap cursor-pointer ${
                isPatientRole ? 'bg-[#17383a] text-[#f2eee4]' : 'text-[#536b60] hover:text-[#17383a]'
              }`}
              title="Switch to Patient View"
            >
              Patient
            </button>
            <button
              onClick={() => quickLoginAs('CAREGIVER')}
              className={`flex-1 lg:flex-initial px-2.5 sm:px-3 py-1 rounded-full font-semibold transition-all whitespace-nowrap cursor-pointer ${
                isCaregiverRole ? 'bg-[#17383a] text-[#f2eee4]' : 'text-[#536b60] hover:text-[#17383a]'
              }`}
              title="Switch to Caregiver Hub"
            >
              Caregiver
            </button>
            <button
              onClick={() => quickLoginAs('DOCTOR')}
              className={`flex-1 lg:flex-initial px-2.5 sm:px-3 py-1 rounded-full font-semibold transition-all whitespace-nowrap cursor-pointer ${
                user.role === 'DOCTOR' ? 'bg-[#17383a] text-[#f2eee4]' : 'text-[#536b60] hover:text-[#17383a]'
              }`}
              title="Switch to Doctor ER View"
            >
              Doctor
            </button>
            <button
              onClick={() => quickLoginAs('CAMP_WORKER')}
              className={`flex-1 lg:flex-initial px-2.5 sm:px-3 py-1 rounded-full font-semibold transition-all whitespace-nowrap cursor-pointer ${
                user.role === 'CAMP_WORKER' ? 'bg-[#17383a] text-[#f2eee4]' : 'text-[#536b60] hover:text-[#17383a]'
              }`}
              title="Switch to Rural Camp Kiosk"
            >
              ASHA Kiosk
            </button>
            <button
              onClick={() => quickLoginAs('ADMIN')}
              className={`flex-1 lg:flex-initial px-2.5 sm:px-3 py-1 rounded-full font-semibold transition-all whitespace-nowrap cursor-pointer ${
                isAdminRole ? 'bg-[#17383a] text-[#f2eee4]' : 'text-[#536b60] hover:text-[#17383a]'
              }`}
              title="Switch to Admin Device Management"
            >
              Admin
            </button>
          </div>
        </div>
      </header>

      {/* ── Main content ──────────────────────────────────────── */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 pb-24 lg:pb-8 space-y-6">
        {/* Assistive Mode Bar for Patients */}
        {isPatientRole && (
          <AssistiveModeBar patientName={patient.fullName} />
        )}

        {/* Dynamic Role-Based Views */}
        {isAdminRole ? (
          <AdminDeviceManager
            hardwarePreview={
              <HardwarePodView
                deviceId="CARELINK-ESP32-001"
                status="ONLINE"
                batteryLevel={88}
                isSimulated={false}
                className="h-full min-h-[260px]"
              />
            }
          />
        ) : isCaregiverRole ? (
          <CaregiverDashboard />
        ) : isCampWorkerRole ? (
          <AssistanceCampKiosk onPatientEnrolled={(p) => handleUpdatePatient(p)} />
        ) : isHospitalRole ? (
          <HospitalDashboard initialPatient={patient} />
        ) : (
          <ClientDashboard patient={patient} onUpdatePatient={handleUpdatePatient} />
        )}
      </main>

      {/* ── Floating AI Health Assistant Bot ─────────────────── */}
      <AiHealthBot patient={patient} />

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="py-5 px-4 bg-white border-t border-[#dbe3dd]">
        <div className="max-w-[1320px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[13px] font-body text-[#536b60]">
          <span className="flex items-center gap-2 font-medium text-[#17383a]">
            <Heart className="w-4 h-4 text-[#df6657]" />
            © 2026 MediSync CareLink · Navneel Dutta (EEE, IEM) &amp; Saptarshi Adhikari (AIML, MSIT)
          </span>
          <span className="font-mono text-[12px] text-[#536b60]">
            HL7 FHIR R4 / ABDM Schema-Aligned · Demo Simulation Notice Applied
          </span>
        </div>
      </footer>
    </div>
  );
}
