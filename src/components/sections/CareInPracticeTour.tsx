'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Volume2,
  ArrowRight,
  ArrowLeft,
  Play,
  Pause,
  Compass,
} from 'lucide-react';
import { CARE_STAGES } from '@/lib/carelinkData';
import { useAssistive } from '@/context/AssistiveContext';

interface CareInPracticeTourProps {
  activeSlug: string;
}

export function CareInPracticeTour({ activeSlug }: CareInPracticeTourProps) {
  const router = useRouter();
  const { speak } = useAssistive();
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'en' | 'hi' | 'bn'>('en');

  const stageIdx = Math.max(
    0,
    CARE_STAGES.findIndex((s) => s.slug === activeSlug)
  );
  const currentStage = CARE_STAGES[stageIdx] || CARE_STAGES[0];
  const prevStage = stageIdx > 0 ? CARE_STAGES[stageIdx - 1] : null;
  const nextStage = stageIdx < CARE_STAGES.length - 1 ? CARE_STAGES[stageIdx + 1] : CARE_STAGES[0];
  const progressPct = ((stageIdx + 1) / CARE_STAGES.length) * 100;

  const currentVoiceText =
    voiceLang === 'hi'
      ? currentStage.voiceHi
      : voiceLang === 'bn'
      ? currentStage.voiceBn
      : currentStage.voiceEn;

  // Auto-advance URL route slides cleanly
  useEffect(() => {
    if (!autoAdvance) return;
    const timer = setInterval(() => {
      const next = CARE_STAGES[(stageIdx + 1) % CARE_STAGES.length];
      router.push(`/care-in-practice/${next.slug}`);
    }, 4500);
    return () => clearInterval(timer);
  }, [autoAdvance, stageIdx, router]);

  // Keyboard ArrowLeft / ArrowRight navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        setAutoAdvance(false);
        const nxt = CARE_STAGES[(stageIdx + 1) % CARE_STAGES.length];
        router.push(`/care-in-practice/${nxt.slug}`);
      } else if (e.key === 'ArrowLeft') {
        setAutoAdvance(false);
        const prv = CARE_STAGES[(stageIdx - 1 + CARE_STAGES.length) % CARE_STAGES.length];
        router.push(`/care-in-practice/${prv.slug}`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stageIdx, router]);

  return (
    <section className="bg-[#f5f7f4] text-[#17383a] py-12 sm:py-18 flex-1">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eaf1e9] border border-[#b5d9ca] text-[12px] font-bold text-[#164e3e] mb-2">
              <Compass className="w-3.5 h-3.5 text-[#366f68]" />
              <span>tour.* · Deep-Linkable Slide {currentStage.slug}</span>
            </div>
            <h1 className="font-serif font-normal text-[38px] sm:text-[50px] leading-[1.02] tracking-[-0.02em] text-[#17383a]">
              Care in <em className="cl-em">practice.</em>
            </h1>
            <p className="text-[15px] text-[#536b60] mt-2">
              Walk through every moment from quiet chest wear to hospital admission. Use Left/Right arrow keys to navigate slides.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[13px] font-semibold text-[#536b60] tnum">
              Stage {currentStage.step} of 08
            </span>
            <button
              type="button"
              onClick={() => setAutoAdvance((prev) => !prev)}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-[12px] font-semibold border inline-flex items-center gap-1.5 transition cursor-pointer ${
                autoAdvance
                  ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                  : 'bg-white text-[#17383a] border-[#bacbc1] hover:border-[#366f68]'
              }`}
            >
              {autoAdvance ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{autoAdvance ? 'Pause Tour' : 'Auto Tour'}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-[#e1e9e1] overflow-hidden mb-8">
          <div
            className="h-full rounded-full bg-[#366f68] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* URL-Synced Step Link List */}
          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2">
            {CARE_STAGES.map((stage) => {
              const selected = stage.slug === currentStage.slug;
              return (
                <Link
                  key={stage.slug}
                  href={`/care-in-practice/${stage.slug}`}
                  data-demo-target={`tour-stage-${stage.slug}`}
                  onClick={() => setAutoAdvance(false)}
                  aria-current={selected ? 'step' : undefined}
                  className={`min-h-[46px] p-3 rounded-[14px] border text-left transition flex items-center gap-3 ${
                    selected
                      ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a] shadow-xs'
                      : 'bg-[#fafbf8] text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
                  }`}
                >
                  <span
                    className={`text-[12px] font-bold tnum shrink-0 ${
                      selected ? 'text-[#9ad0c6]' : 'text-[#536b60]'
                    }`}
                  >
                    {stage.step}
                  </span>
                  <span className="text-[13px] font-semibold truncate">{stage.short}</span>
                </Link>
              );
            })}
          </div>

          {/* Active Slide Card + Trilingual Voice */}
          <div
            data-demo-target="tour-stage-card"
            className="lg:col-span-7 rounded-[24px] bg-[#edf2ed] border border-[#dbe3dd] p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-white border border-[#dbe3dd] text-[12px] font-semibold text-[#17383a] tnum">
                Stage {currentStage.step} · {currentStage.badge}
              </span>
              <Link
                href={currentStage.workspaceRoute}
                className="text-[13px] font-semibold text-[#366f68] hover:text-[#17383a] inline-flex items-center gap-1"
              >
                <span>{currentStage.workspaceLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div>
              <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight text-[#17383a]">
                {currentStage.title}
              </h2>
              <p className="text-[15px] text-[#536b60] leading-relaxed mt-2">
                {currentStage.summary}
              </p>
            </div>

            {/* Trilingual Voice Prompt Card */}
            <div className="rounded-[18px] bg-white border border-[#dbe3dd] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#536b60]">
                  <Volume2 className="w-4 h-4 text-[#df6657]" />
                  <span>Spoken CareLink guidance preview</span>
                </div>

                <div className="inline-flex rounded-full p-1 bg-[#edf2ed] border border-[#dbe3dd]">
                  {[
                    { code: 'en' as const, label: 'English' },
                    { code: 'hi' as const, label: 'हिन्दी' },
                    { code: 'bn' as const, label: 'বাংলা' },
                  ].map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setVoiceLang(lang.code)}
                      className={`px-3 py-1 rounded-full text-[12px] font-semibold transition cursor-pointer ${
                        voiceLang === lang.code
                          ? 'bg-[#17383a] text-[#f2eee4]'
                          : 'text-[#536b60] hover:text-[#17383a]'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[15px] sm:text-[16px] font-medium text-[#17383a] bg-[#fafbf8] border border-[#dbe3dd] rounded-xl p-3.5">
                &ldquo;{currentVoiceText}&rdquo;
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => speak(currentVoiceText)}
                  className="min-h-[40px] px-4 py-2 rounded-full bg-[#366f68] text-white hover:bg-[#2a5953] text-[13px] font-semibold inline-flex items-center gap-2 transition cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Speak this prompt aloud</span>
                </button>

                <span className="text-[12px] text-[#536b60]">
                  Browser Web Speech + pendant 85dB piezo alerts
                </span>
              </div>
            </div>

            {/* Slide Prev / Next Route Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#dbe3dd]">
              {prevStage ? (
                <Link
                  href={`/care-in-practice/${prevStage.slug}`}
                  onClick={() => setAutoAdvance(false)}
                  className="min-h-[42px] px-4 py-2 rounded-full bg-white border border-[#bacbc1] hover:border-[#366f68] text-[13px] font-semibold text-[#17383a] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Prev: {prevStage.short}</span>
                </Link>
              ) : (
                <Link
                  href="/hardware"
                  className="min-h-[42px] px-4 py-2 rounded-full bg-white border border-[#bacbc1] text-[13px] font-semibold text-[#536b60] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Hardware CAD</span>
                </Link>
              )}

              <Link
                href={stageIdx === CARE_STAGES.length - 1 ? '/simulation' : `/care-in-practice/${nextStage.slug}`}
                onClick={() => setAutoAdvance(false)}
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                <span>
                  {stageIdx === CARE_STAGES.length - 1
                    ? 'Next: Synchronized Simulation'
                    : `Next: ${nextStage.short}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
