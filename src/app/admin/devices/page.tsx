'use client';

import React from 'react';
import { RoleWorkspaceFrame } from '@/components/workspaces/RoleWorkspaceFrame';
import { AdminDeviceManager } from '@/components/AdminDeviceManager';
import { HardwarePodView } from '@/components/three/HardwarePodView';

export default function AdminDevicesWorkspacePage() {
  return (
    <RoleWorkspaceFrame targetRole="ADMIN" subdomainTag="admin.*">
      {() => (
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
      )}
    </RoleWorkspaceFrame>
  );
}
