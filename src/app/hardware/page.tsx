import type { Metadata } from 'next';
import { HardwareShowcaseSection } from '@/components/sections/HardwareShowcaseSection';

export const metadata: Metadata = {
  title: '3D CareLink Hardware & BOM Explorer | MediSync CareLink',
  description:
    'Interactive 3D pendant explorer with ESP32-WROOM-32D, MAX30102 pulse oximeter, MPU6050 fall sensor, OLED, SOS button, and lazy-loaded exploded CAD assembly.',
};

export default function HardwarePage() {
  return <HardwareShowcaseSection />;
}
