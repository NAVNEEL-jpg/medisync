import type { Metadata } from 'next';
import { ArchitectureSection } from '@/components/sections/ArchitectureSection';

export const metadata: Metadata = {
  title: '4-Layer System Architecture & Offline Sync | MediSync CareLink',
  description:
    'Direct ESP32 Wi-Fi HTTPS transport, offline queue recovery, HL7 FHIR R4 / ABDM data alignment, and Break-Glass triage protocol.',
};

export default function ArchitecturePage() {
  return <ArchitectureSection />;
}
