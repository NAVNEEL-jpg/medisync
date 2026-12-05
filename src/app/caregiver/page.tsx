'use client';

import React from 'react';
import { RoleWorkspaceFrame } from '@/components/workspaces/RoleWorkspaceFrame';
import { CaregiverDashboard } from '@/components/CaregiverDashboard';

export default function CaregiverWorkspacePage() {
  return (
    <RoleWorkspaceFrame targetRole="CAREGIVER" subdomainTag="caregiver.*">
      {() => <CaregiverDashboard />}
    </RoleWorkspaceFrame>
  );
}
