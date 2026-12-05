'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { FrontAuthPage } from '@/components/FrontAuthPage';
import { UserRole } from '@/context/AuthContext';

export default function AuthRoutePage() {
  const router = useRouter();

  const routeForRole = (role?: UserRole) => {
    if (role === 'CAREGIVER') return '/caregiver';
    if (role === 'DOCTOR') return '/er-triage';
    if (role === 'CAMP_WORKER') return '/asha';
    if (role === 'ADMIN') return '/admin/devices';
    return '/vault';
  };

  return (
    <FrontAuthPage
      onBack={() => router.push('/')}
      onEnterDashboard={(role) => {
        router.push(routeForRole(role));
      }}
    />
  );
}
