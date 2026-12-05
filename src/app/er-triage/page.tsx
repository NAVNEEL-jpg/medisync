'use client';

import React from 'react';
import { RoleWorkspaceFrame } from '@/components/workspaces/RoleWorkspaceFrame';
import { HospitalDashboard } from '@/components/HospitalDashboard';

export default function ErTriageWorkspacePage() {
  return (
    <RoleWorkspaceFrame targetRole="DOCTOR" subdomainTag="er.*">
      {({ patient }) => <HospitalDashboard initialPatient={patient} />}
    </RoleWorkspaceFrame>
  );
}
