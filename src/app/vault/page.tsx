'use client';

import React from 'react';
import { RoleWorkspaceFrame } from '@/components/workspaces/RoleWorkspaceFrame';
import { ClientDashboard } from '@/components/ClientDashboard';

export default function VaultWorkspacePage() {
  return (
    <RoleWorkspaceFrame targetRole="PATIENT" subdomainTag="vault.*" showAssistiveBar>
      {({ patient, handleUpdatePatient }) => (
        <ClientDashboard patient={patient} onUpdatePatient={handleUpdatePatient} />
      )}
    </RoleWorkspaceFrame>
  );
}
