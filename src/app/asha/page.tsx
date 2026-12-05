'use client';

import React from 'react';
import { RoleWorkspaceFrame } from '@/components/workspaces/RoleWorkspaceFrame';
import { AssistanceCampKiosk } from '@/components/AssistanceCampKiosk';

export default function AshaWorkspacePage() {
  return (
    <RoleWorkspaceFrame targetRole="CAMP_WORKER" subdomainTag="asha.*">
      {({ handleUpdatePatient }) => (
        <AssistanceCampKiosk onPatientEnrolled={(p) => handleUpdatePatient(p)} />
      )}
    </RoleWorkspaceFrame>
  );
}
