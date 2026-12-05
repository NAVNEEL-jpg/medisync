'use client';

import React, { useState } from 'react';
import { PatientProfile } from '@/lib/types';
import { OfflineSyncManager, addToOfflineQueue } from '@/components/OfflineSyncManager';
import {
  UserPlus,
  CheckCircle2,
  MapPin,
  ShieldAlert,
  QrCode,
  Activity,
  Phone,
  HeartPulse,
  Sparkles,
} from 'lucide-react';

interface AssistanceCampKioskProps {
  onPatientEnrolled: (patient: PatientProfile) => void;
}

interface CampFormData {
  fullName: string;
  aadhaarNumber: string;
  mobileNumber: string;
  bloodGroup: string;
  age: string;
  allergies: string;
  chronicConditions: string;
  heartRate: string;
  bp: string;
  spO2: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  disabilityType: string;
}

function buildLocalCampPatient(
  formData: CampFormData,
  campLocation: string,
  operatorName: string
): PatientProfile {
  const cleanAadhaar = formData.aadhaarNumber.replace(/\s+/g, '');
  const abhaSuffix = cleanAadhaar.slice(-4).padStart(4, '0');
  const now = Date.now();
  const todayIso = new Date(now).toISOString().slice(0, 10);
  const reviewDate = new Date(now + 180 * 86400000).toISOString().slice(0, 10);

  return {
    id: `MS-IND-${Math.floor(10000 + Math.random() * 89999)}`,
    fullName: formData.fullName.trim(),
    dob: `${2026 - (parseInt(formData.age, 10) || 55)}-01-15`,
    age: parseInt(formData.age, 10) || 55,
    gender: 'Female',
    bloodGroup: formData.bloodGroup as PatientProfile['bloodGroup'],
    aadhaarNumber: cleanAadhaar,
    abhaId: `91-7840-${abhaSuffix}-${Math.floor(1000 + Math.random() * 8999)}`,
    mobileNumber: formData.mobileNumber.trim() || '9876543210',
    address: campLocation,
    city: 'District Outreach Node',
    state: 'India',
    emergencyContacts: [
      {
        id: `ec-${now}`,
        name: formData.emergencyContactName.trim() || 'ASHA Local Contact',
        relationship: 'Care Circle',
        phone: formData.emergencyContactPhone.trim() || '9876543211',
        isPrimary: true,
      },
    ],
    nominees: [],
    organDonor: false,
    dnrStatus: false,
    allergies: formData.allergies
      ? [
          {
            allergen: formData.allergies.trim(),
            severity: 'CRITICAL',
            reaction: 'Field Screened Allergy',
          },
        ]
      : [],
    existingConditions: formData.chronicConditions
      ? formData.chronicConditions.split(',').map((s) => s.trim()).filter(Boolean)
      : [],
    pastDiseases: [],
    surgeriesAndImplants: [],
    vitals: {
      bloodPressure: formData.bp || '120/80 mmHg',
      heartRate: parseInt(formData.heartRate, 10) || 76,
      spO2: parseInt(formData.spO2, 10) || 98,
      bloodSugar: '104 mg/dL',
      lastRecorded: todayIso,
    },
    prescriptions: [],
    accessLogs: [
      {
        id: `log-${now}`,
        accessorName: operatorName,
        accessorRole: 'CAMP_VOLUNTEER',
        hospitalOrLocation: campLocation,
        accessType: 'CAMP_REGISTRATION',
        timestamp: new Date(now).toISOString(),
      },
    ],
    lastProfileUpdate: todayIso,
    nextReviewDueDate: reviewDate,
    isRegisteredAtOfflineCamp: true,
    registeredCampLocation: campLocation,
  };
}

export function AssistanceCampKiosk({ onPatientEnrolled }: AssistanceCampKioskProps) {
  const [campLocation, setCampLocation] = useState(
    'Outreach Health Camp #14, CHC Rural Center'
  );
  const [operatorName, setOperatorName] = useState(
    'Sunita Sharma (ASHA Facilitator)'
  );
  const [registeredList, setRegisteredList] = useState<PatientProfile[]>([]);
  const [successPatient, setSuccessPatient] = useState<PatientProfile | null>(null);

  const [formData, setFormData] = useState<CampFormData>({
    fullName: '',
    aadhaarNumber: '',
    mobileNumber: '',
    bloodGroup: 'O+',
    age: '58',
    allergies: '',
    chronicConditions: '',
    heartRate: '78',
    bp: '126/82',
    spO2: '98',
    emergencyContactName: '',
    emergencyContactPhone: '',
    disabilityType: 'NONE',
  });

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.aadhaarNumber.trim()) return;

    const localPatient = buildLocalCampPatient(formData, campLocation, operatorName);

    try {
      const res = await fetch('/api/patients/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REGISTER_CAMP_PATIENT',
          patient: localPatient,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const enrolled = data.patient || localPatient;
        setRegisteredList((prev) => [enrolled, ...prev]);
        setSuccessPatient(enrolled);
        onPatientEnrolled(enrolled);
      } else {
        throw new Error(dataError(res.statusText));
      }
    } catch {
      addToOfflineQueue({
        action: 'CAMP_REGISTRATION',
        endpoint: '/api/patients/update',
        payload: {
          action: 'REGISTER_CAMP_PATIENT',
          patient: localPatient,
        },
      });
      setRegisteredList((prev) => [localPatient, ...prev]);
      setSuccessPatient(localPatient);
      onPatientEnrolled(localPatient);
    }

    setFormData((prev) => ({
      ...prev,
      fullName: '',
      aadhaarNumber: '',
      mobileNumber: '',
      allergies: '',
      chronicConditions: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
    }));
  };

  const dataError = (txt: string) => txt || 'Server unreachable';

  return (
    <div className="w-full space-y-6 font-body text-[#17383a]">
      {/* Kiosk Banner */}
      <div className="rounded-[22px] p-6 bg-[#163638] text-[#f2eee4] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9ad0c6]">
            <Sparkles className="w-3.5 h-3.5" />
            Rural Outreach &amp; ASHA Health Camp Kiosk
          </span>
          <h1 className="font-serif text-[32px] sm:text-[38px] leading-tight text-[#f2eee4]">
            Field Citizen Enrollment Terminal
          </h1>
          <p className="text-[13px] text-[#c7dfd5]">
            Register rural and senior citizens in under 60 seconds, issue passive ABDM QR IDs, and cache offline safely.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 text-[12px] shrink-0">
          <div className="p-3 rounded-[14px] bg-[#102e31] border border-white/15">
            <span className="text-[#9ad0c6] block text-[11px]">Active Outreach Camp</span>
            <input
              type="text"
              value={campLocation}
              onChange={(e) => setCampLocation(e.target.value)}
              className="mt-0.5 bg-transparent text-white font-semibold outline-none w-56"
              aria-label="Active Outreach Camp Location"
            />
          </div>
          <div className="p-3 rounded-[14px] bg-[#102e31] border border-white/15">
            <span className="text-[#9ad0c6] block text-[11px]">Facilitator</span>
            <input
              type="text"
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="mt-0.5 bg-transparent text-white font-semibold outline-none w-48"
              aria-label="ASHA Facilitator Name"
            />
          </div>
        </div>
      </div>

      {/* Offline Queue Manager */}
      <div data-demo-target="asha-offline-manager">
        <OfflineSyncManager />
      </div>

      {successPatient && (
        <div className="rounded-[18px] p-4 bg-[#e5f1ec] border border-[#b5d9ca] flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#164e3e]">
          <div className="flex items-center gap-2.5 font-semibold">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              Enrolled <strong>{successPatient.fullName}</strong> · Health ID{' '}
              <span className="font-mono tnum">{successPatient.id}</span> · QR Emergency Tag Issued.
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold">
            <QrCode className="w-4 h-4" />
            Ready to print card
          </span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Enrollment Form (8 cols) */}
        <div
          data-demo-target="asha-enroll-form"
          className="lg:col-span-8 rounded-[22px] p-6 bg-[#fafbf8] border border-[#dbe3dd] shadow-[var(--shadow-sm)]"
        >
          <h2 className="font-serif text-[26px] text-[#17383a] mb-4 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#366f68]" />
            <span>Register Camp Citizen</span>
          </h2>

          <form onSubmit={handleEnroll} className="space-y-4 text-[13px]">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="ms-label">Citizen Full Name *</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Kamala Devi"
                  className="ms-input"
                  required
                />
              </div>
              <div>
                <label className="ms-label">12-Digit Aadhaar *</label>
                <input
                  type="text"
                  value={formData.aadhaarNumber}
                  onChange={(e) => setFormData({ ...formData, aadhaarNumber: e.target.value })}
                  placeholder="4567 8901 2345"
                  className="ms-input tnum"
                  required
                />
              </div>
              <div>
                <label className="ms-label">Mobile Number</label>
                <input
                  type="tel"
                  value={formData.mobileNumber}
                  onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                  placeholder="9876543210"
                  className="ms-input tnum"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="ms-label">Blood Group</label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                  className="ms-select"
                >
                  {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Age</label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  className="ms-input tnum"
                />
              </div>
              <div>
                <label className="ms-label">Heart Rate (bpm)</label>
                <input
                  type="number"
                  value={formData.heartRate}
                  onChange={(e) => setFormData({ ...formData, heartRate: e.target.value })}
                  className="ms-input tnum"
                />
              </div>
              <div>
                <label className="ms-label">SpO2 (%) / BP</label>
                <input
                  type="text"
                  value={formData.bp}
                  onChange={(e) => setFormData({ ...formData, bp: e.target.value })}
                  placeholder="126/82"
                  className="ms-input tnum"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="ms-label flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#df6657]" />
                  Documented Allergies
                </label>
                <input
                  type="text"
                  value={formData.allergies}
                  onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                  placeholder="e.g. Penicillin, Aspirin"
                  className="ms-input"
                />
              </div>
              <div>
                <label className="ms-label flex items-center gap-1">
                  <HeartPulse className="w-3.5 h-3.5 text-[#366f68]" />
                  Chronic Conditions
                </label>
                <input
                  type="text"
                  value={formData.chronicConditions}
                  onChange={(e) =>
                    setFormData({ ...formData, chronicConditions: e.target.value })
                  }
                  placeholder="e.g. Hypertension, Asthma"
                  className="ms-input"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="ms-label">Emergency Contact Name</label>
                <input
                  type="text"
                  value={formData.emergencyContactName}
                  onChange={(e) =>
                    setFormData({ ...formData, emergencyContactName: e.target.value })
                  }
                  placeholder="Suresh Verma (Son)"
                  className="ms-input"
                />
              </div>
              <div>
                <label className="ms-label flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#366f68]" />
                  Emergency Contact Phone
                </label>
                <input
                  type="tel"
                  value={formData.emergencyContactPhone}
                  onChange={(e) =>
                    setFormData({ ...formData, emergencyContactPhone: e.target.value })
                  }
                  placeholder="9811223344"
                  className="ms-input tnum"
                />
              </div>
            </div>

            <button
              type="submit"
              className="ms-btn-primary w-full sm:w-auto min-h-[44px]"
            >
              <UserPlus className="w-4 h-4" />
              <span>Enroll Citizen &amp; Issue Emergency QR</span>
            </button>
          </form>
        </div>

        {/* Recent Camp Enrollments (4 cols) */}
        <div className="lg:col-span-4 rounded-[22px] p-5 bg-[#fafbf8] border border-[#dbe3dd] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-[22px] text-[#17383a] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#366f68]" />
              <span>Today&apos;s Intake ({registeredList.length})</span>
            </h3>
            <MapPin className="w-4 h-4 text-[#536b60]" />
          </div>

          {registeredList.length === 0 ? (
            <p className="text-[13px] text-[#536b60] p-4 rounded-xl bg-white border border-[#dbe3dd]">
              Completed enrollments appear here with Health IDs and offline sync badges.
            </p>
          ) : (
            <div className="space-y-2.5">
              {registeredList.map((pat) => (
                <div
                  key={pat.id}
                  className="p-3.5 rounded-[14px] bg-white border border-[#dbe3dd] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[13px] text-[#17383a] truncate">
                      {pat.fullName}
                    </p>
                    <p className="text-[11px] text-[#536b60] font-mono tnum">
                      {pat.id} · {pat.bloodGroup}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#e5f1ec] text-[#164e3e] text-[11px] font-bold shrink-0">
                    Enrolled
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
