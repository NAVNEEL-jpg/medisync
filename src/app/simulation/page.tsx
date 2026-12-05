import type { Metadata } from 'next';
import { SimulationConsoleSection } from '@/components/sections/SimulationConsoleSection';

export const metadata: Metadata = {
  title: 'Synchronized Care Circle Simulation | MediSync CareLink',
  description:
    'Live interactive simulation syncing Patient Pendant, Caregiver Circle feed, and Hospital ER Intake across Resting, SOS, and Fall scenarios.',
};

export default function SimulationPage() {
  return <SimulationConsoleSection />;
}
