import type { Metadata } from 'next';
import { LandingPage } from '@/components/LandingPage';

export const metadata: Metadata = {
  title: 'MediSync CareLink | Executive Overview & Portal Hub',
  description:
    'Assistive healthcare ecosystem uniting CareLink 3D ESP32 hardware, an ABDM & HL7 FHIR schema-aligned health vault, CSPRNG device security, and multi-persona triage workflows.',
};

export default function HomeOverviewPage() {
  return <LandingPage />;
}
