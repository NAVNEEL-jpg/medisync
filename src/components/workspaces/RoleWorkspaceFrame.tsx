'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, KeyRound } from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { useAuth, UserRole } from '@/context/AuthContext';
import { db, isFirebaseConfigured } from '@/lib/firebase';
import { INITIAL_PATIENTS } from '@/lib/mockDatabase';
import { PatientProfile } from '@/lib/types';
import { AssistiveModeBar } from '@/components/AssistiveModeBar';
import { AiHealthBot } from '@/components/AiHealthBot';

function buildEmptyPatientProfile(
  currentUser: NonNullable<ReturnType<typeof useAuth>['user']>
): PatientProfile {
  const name =
    currentUser.displayName || currentUser.email?.split('@')[0] || 'New Patient';
  const cleanUid = (currentUser.uid || 'NEW01').replace(/[^a-zA-Z0-9]/g, '');
  const idSuffix =
    cleanUid.length >= 6
      ? cleanUid.slice(-6).toUpperCase()
      : cleanUid.toUpperCase().padStart(6, '0');

  return {
    id: `MS-IND-${idSuffix}`,
    fullName: name,
    aadhaarNumber: currentUser.aadhaarNumber || '',
    mobileNumber: currentUser.phoneNumber || '',
    dob: '',
    gender: 'Male',
    bloodGroup: (currentUser.bloodGroup as PatientProfile['bloodGroup']) || 'O+',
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
    emergencyContacts: currentUser.phoneNumber
      ? [
          {
            id: 'ec-1',
            name: `${name} (Self)`,
            relationship: 'Self / Guardian',
            phone: currentUser.phoneNumber,
            isPrimary: true,
          },
        ]
      : [],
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

interface RoleWorkspaceFrameProps {
  targetRole: UserRole;
  subdomainTag: string;
  showAssistiveBar?: boolean;
  children: (ctx: {
    patient: PatientProfile;
    handleUpdatePatient: React.Dispatch<React.SetStateAction<PatientProfile>>;
  }) => React.ReactNode;
}

export function RoleWorkspaceFrame({
  targetRole,
  subdomainTag,
  showAssistiveBar = false,
  children,
}: RoleWorkspaceFrameProps) {
  const { user, loading, quickLoginAs } = useAuth();
  const [customPatientMap, setCustomPatientMap] = useState<
    Record<string, PatientProfile>
  >({});
  const [patientDocIdMap, setPatientDocIdMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (loading) return;
    if (!user || (user.authProvider === 'demo' && user.role !== targetRole)) {
      quickLoginAs(targetRole);
    }
  }, [user, loading, targetRole, quickLoginAs]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user || !user.uid || user.authProvider === 'demo') {
      return;
    }

    const basePat = buildEmptyPatientProfile(user);
    let currentPatId = basePat.id;
    let unsubRecords: (() => void) | null = null;

    const attachRecordsListener = (patId: string) => {
      if (unsubRecords) unsubRecords();
      if (!db) return;
      unsubRecords = onSnapshot(
        query(collection(db, 'medicalRecords'), where('patientId', '==', patId), limit(30)),
        (recSnap) => {
          const syncedRecs = recSnap.docs.map((d) => d.data() as Record<string, unknown>);
          setCustomPatientMap((prev) => {
            const existing = prev[user.uid] || basePat;
            return {
              ...prev,
              [user.uid]: {
                ...existing,
                diagnostics: syncedRecs.map((r, idx) => ({
                  id: String(r.id || `rec-${idx}`),
                  testName: `${String(r.title || 'Clinical Record')} (${String(r.verificationStatus || 'PATIENT_REPORTED')})`,
                  value: String(r.clinicalValue || r.notes || 'Recorded'),
                  unit: String(r.category || 'NOTE'),
                  referenceRange: String(r.verificationStatus || 'PATIENT_REPORTED'),
                  status: r.verificationStatus === 'DOCTOR_VERIFIED' ? 'NORMAL' : 'ELEVATED',
                  laboratoryName: String(r.verifiedByRole || 'MediSync Vault'),
                  specialNote: String(r.notes || ''),
                  dateRecorded: String(r.updatedAtIso || new Date().toISOString()),
                })),
              },
            };
          });
        },
        () => {}
      );
    };

    const patQ =
      user.role === 'ADMIN'
        ? query(collection(db, 'patients'), limit(1))
        : query(collection(db, 'patients'), where('ownerUid', '==', user.uid), limit(1));

    const unsubPat = onSnapshot(
      patQ,
      (snap) => {
        if (snap.empty) return;
        const pData = snap.docs[0].data() as Partial<PatientProfile>;
        const actualDocId = snap.docs[0].id;
        const resolvedId = String(pData.id || actualDocId);
        setPatientDocIdMap((prev) => ({ ...prev, [user.uid]: actualDocId }));
        if (resolvedId !== currentPatId || !unsubRecords) {
          currentPatId = resolvedId;
          attachRecordsListener(resolvedId);
        }
        setCustomPatientMap((prev) => {
          const prevPat = prev[user.uid] || basePat;
          return {
            ...prev,
            [user.uid]: {
              ...prevPat,
              ...pData,
              id: resolvedId,
              allergies: Array.isArray(pData.allergies) ? pData.allergies : prevPat.allergies,
              existingConditions: Array.isArray(pData.existingConditions)
                ? pData.existingConditions
                : prevPat.existingConditions,
              surgeriesAndImplants: Array.isArray(pData.surgeriesAndImplants)
                ? pData.surgeriesAndImplants
                : prevPat.surgeriesAndImplants,
              emergencyContacts: Array.isArray(pData.emergencyContacts)
                ? pData.emergencyContacts
                : prevPat.emergencyContacts,
              hasCompletedSetup: true,
            },
          };
        });
      },
      () => {}
    );

    return () => {
      unsubPat();
      if (unsubRecords) unsubRecords();
    };
  }, [user]);

  const patient: PatientProfile = React.useMemo(() => {
    if (!user) return INITIAL_PATIENTS[0];
    const isDemo =
      user.uid === 'demo-pat-01' ||
      user.email === 'rajesh.sharma@gmail.com' ||
      user.authProvider === 'demo';
    if (isDemo) return INITIAL_PATIENTS[0];
    if (customPatientMap[user.uid]) return customPatientMap[user.uid];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(`medisync_patient_${user.uid}`);
      if (saved) {
        try {
          return JSON.parse(saved) as PatientProfile;
        } catch {
          // fallback below
        }
      }
    }
    return buildEmptyPatientProfile(user);
  }, [user, customPatientMap]);

  const handleUpdatePatient: React.Dispatch<React.SetStateAction<PatientProfile>> = (
    val
  ) => {
    const next = typeof val === 'function' ? val(patient) : val;
    if (user && user.uid) {
      setCustomPatientMap((prev) => ({ ...prev, [user.uid]: next }));
      if (user.authProvider !== 'demo' && typeof window !== 'undefined') {
        try {
          localStorage.setItem(`medisync_patient_${user.uid}`, JSON.stringify(next));
          localStorage.setItem(`medisync_patient_${next.id}`, JSON.stringify(next));
        } catch (e) {
          console.warn('Could not cache patient profile:', e);
        }
      }
      if (
        user.authProvider !== 'demo' &&
        isFirebaseConfigured &&
        db &&
        next.id &&
        (user.role === 'PATIENT' || user.role === 'ADMIN')
      ) {
        const targetDocId = patientDocIdMap[user.uid] || next.id;
        const existingVerificationStatus = (
          next as PatientProfile & { verificationStatus?: string }
        ).verificationStatus;
        void setDoc(
          doc(db, 'patients', targetDocId),
          {
            id: next.id,
            ...(user.role === 'PATIENT'
              ? {
                  ownerUid: user.uid,
                  verificationStatus:
                    existingVerificationStatus || 'PATIENT_REPORTED',
                }
              : {}),
            fullName: next.fullName,
            dob: next.dob,
            gender: next.gender,
            bloodGroup: next.bloodGroup,
            mobileNumber: next.mobileNumber,
            allergies: next.allergies,
            existingConditions: next.existingConditions,
            surgeriesAndImplants: next.surgeriesAndImplants,
            emergencyContacts: next.emergencyContacts,
            lastProfileUpdate: new Date().toISOString(),
          },
          { merge: true }
        ).catch(() => {});
      }
    }
  };

  const isWorkspaceRoleSynced =
    Boolean(user) &&
    !loading &&
    (user?.authProvider !== 'demo' || user?.role === targetRole);

  return (
    <div className="flex-1 flex flex-col bg-[#f5f7f4] text-[#17383a]">
      {/* Compact Workspace Identity Strip */}
      <div className="px-4 sm:px-6 py-2 bg-[#163638] text-[#f2eee4] border-b border-[#245254]">
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono font-bold text-[#9ad0c6]">{subdomainTag}</span>
            <span className="text-[#9ad0c6]/40">·</span>
            <span className="inline-flex items-center gap-1 text-[#c7dfd5]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#72aaa0]" />
              {user?.authProvider === 'demo' || !user
                ? 'Demo Workspace Active (Simulated Telemetry Clearly Badged)'
                : `Signed In: ${user.displayName}`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] bg-white/10 px-2 py-0.5 rounded tnum">
              Health ID: {patient.id}
            </span>
            <Link
              href="/auth"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9ad0c6] hover:text-white underline underline-offset-2"
            >
              <KeyRound className="w-3 h-3" />
              <span>Real Account Auth</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Workspace Area */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-3 sm:px-6 py-5 sm:py-7 pb-24 lg:pb-10 space-y-6">
        {showAssistiveBar && <AssistiveModeBar patientName={patient.fullName} />}
        {isWorkspaceRoleSynced ? (
          children({ patient, handleUpdatePatient })
        ) : (
          <div className="rounded-[22px] p-10 bg-white border border-[#dbe3dd] text-center text-[14px] text-[#536b60]">
            Preparing {targetRole} workspace session...
          </div>
        )}
      </main>

      <AiHealthBot patient={patient} />
    </div>
  );
}
