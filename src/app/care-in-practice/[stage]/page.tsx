import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CARE_STAGES } from '@/lib/carelinkData';
import { CareInPracticeTour } from '@/components/sections/CareInPracticeTour';

export async function generateStaticParams() {
  return CARE_STAGES.map((stage) => ({ stage: stage.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ stage: string }>;
}): Promise<Metadata> {
  const { stage } = await params;
  const found = CARE_STAGES.find((s) => s.slug === stage);
  return {
    title: found
      ? `Stage ${found.step}: ${found.short} | MediSync CareLink`
      : 'Care in Practice | MediSync CareLink',
  };
}

export default async function CareStageSlidePage({
  params,
}: {
  params: Promise<{ stage: string }>;
}) {
  const { stage } = await params;
  const matched = CARE_STAGES.find((s) => s.slug === stage);
  if (!matched) {
    notFound();
  }
  return <CareInPracticeTour activeSlug={matched.slug} />;
}
