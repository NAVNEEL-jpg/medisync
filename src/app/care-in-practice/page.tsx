import type { Metadata } from 'next';
import { CareInPracticeTour } from '@/components/sections/CareInPracticeTour';

export const metadata: Metadata = {
  title: 'Care in Practice (8-Stage Interactive Tour) | MediSync CareLink',
  description:
    'Step through all 8 clinical and hardware stages from calm standby and fall checks to offline ASHA queuing and ER Break-Glass scan.',
};

export default function CareInPracticeIndexPage() {
  return <CareInPracticeTour activeSlug="01-standby" />;
}
