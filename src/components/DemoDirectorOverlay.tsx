'use client';

import React from 'react';
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  Captions,
} from 'lucide-react';
import { useAutonomousDemo } from '@/context/AutonomousDemoContext';
import type { NeuralVoiceOption, VoiceEngineMode } from '@/lib/demoVoiceEngine';

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DemoDirectorOverlay() {
  const {
    isRunning,
    isPaused,
    stepIndex,
    totalSteps,
    currentStep,
    elapsedMs,
    targetTotalMs,
    voiceMode,
    neuralVoice,
    activeTier,
    activeVoiceLabel,
    cursor,
    setVoiceMode,
    setNeuralVoice,
    stopDemo,
    pauseDemo,
    resumeDemo,
    nextStep,
    prevStep,
  } = useAutonomousDemo();

  if (!isRunning) return null;

  const progressPct = Math.min(100, Math.round(((stepIndex + 1) / totalSteps) * 100));

  return (
    <>
      {/* ── Virtual High-Contrast Pointer Cursor & Ripple Ring ── */}
      {cursor.visible && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-[75]"
        >
          {/* Click Ripple Ring */}
          {cursor.rippleId > 0 && (
            <span
              key={cursor.rippleId}
              style={{ left: cursor.rippleX, top: cursor.rippleY }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-[#df6657] bg-[#df6657]/20 animate-ping"
            />
          )}

          {/* Moving Virtual Mouse Cursor + Action Pill */}
          <div
            style={{
              transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)`,
            }}
            className="absolute top-0 left-0 w-7 h-7 will-change-transform"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              className={`drop-shadow-[0_4px_10px_rgba(16,46,49,0.55)] transition-transform duration-150 ${
                cursor.clicking ? 'scale-90' : 'scale-100'
              }`}
            >
              <path
                d="M4 3L23 11.8L14.3 15.1L11.2 24L4 3Z"
                fill="#df6657"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </svg>

            {cursor.actionLabel && (
              <div
                className={`absolute top-4 max-w-[160px] sm:max-w-[260px] truncate px-2.5 py-1 rounded-full bg-[#102e31]/95 text-[#f2eee4] border border-[#72aaa0]/60 shadow-lg text-[11px] font-semibold whitespace-nowrap backdrop-blur-sm ${
                  cursor.badgeFlipLeft ? 'right-8' : 'left-7'
                }`}
              >
                {cursor.actionLabel}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Sleek Bottom Autonomous Demo Dock ── */}
      <aside
        aria-label="Automated 4-Minute Voice Tour Controls"
        data-demo-target="demo-director-dock"
        className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[min(95vw,780px)] z-[70] rounded-[22px] bg-[#102e31]/95 backdrop-blur-md text-[#f2eee4] border border-[#366f68]/70 shadow-[0_18px_45px_rgba(9,19,34,0.45)] p-3.5 sm:px-5 sm:py-4 space-y-2.5"
      >
        {/* Top Metadata + Progress Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#df6657] text-white font-bold uppercase tracking-wider shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              {currentStep.act}
            </span>
            <span className="font-semibold text-[#9ad0c6] truncate">
              {currentStep.title}
            </span>
          </div>

          <div className="flex items-center gap-2.5 font-mono text-[#c7dfd5] shrink-0 tnum">
            <span>
              Step {stepIndex + 1}/{totalSteps}
            </span>
            <span>·</span>
            <span>
              {formatClock(elapsedMs)} / ~{formatClock(targetTotalMs)}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#72aaa0] to-[#df6657] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Live Subtitles Caption Strip */}
        <p
          role="status"
          aria-live="polite"
          className="text-[12px] sm:text-[13.5px] leading-snug text-[#f2eee4] bg-black/25 border border-white/10 rounded-xl px-3.5 py-2"
        >
          {currentStep.narration}
        </p>

        {/* Playback + Voice Selector Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {/* Voice Mode & Speaker Selector */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span
              data-demo-target="demo-voice-badge"
              title={`Active TTS Engine (${activeTier}): ${activeVoiceLabel}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[#9ad0c6] font-semibold max-w-[205px] truncate"
            >
              {activeTier === 'captions' ? (
                <Captions className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{activeVoiceLabel || activeTier}</span>
            </span>

            <select
              aria-label="Demo voice mode"
              value={voiceMode}
              onChange={(e) => setVoiceMode(e.target.value as VoiceEngineMode)}
              className="h-7 px-2 rounded-full bg-[#163638] text-[#f2eee4] border border-white/20 text-[11px] font-semibold cursor-pointer focus:outline-none"
            >
              <option value="auto">Auto (en-IN Neural → Neerja)</option>
              <option value="browser">en-IN Browser (Neerja / Google India)</option>
              <option value="neural">Neural Studio Only</option>
              <option value="captions">Subtitles Only</option>
            </select>

            {(voiceMode === 'auto' || voiceMode === 'neural') && (
              <select
                aria-label="Neural English voice"
                value={neuralVoice}
                onChange={(e) => setNeuralVoice(e.target.value as NeuralVoiceOption)}
                className="h-7 px-2 rounded-full bg-[#163638] text-[#f2eee4] border border-white/20 text-[11px] font-semibold cursor-pointer focus:outline-none"
              >
                <option value="Kore">Voice: Kore (en-IN)</option>
                <option value="Aoede">Voice: Aoede (en-IN)</option>
                <option value="Puck">Voice: Puck</option>
                <option value="Charon">Voice: Charon</option>
              </select>
            )}
          </div>

          {/* Transport Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevStep}
              disabled={stepIndex === 0}
              aria-label="Previous demo step"
              className="min-h-[32px] px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
            >
              <SkipBack className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            <button
              type="button"
              onClick={isPaused ? resumeDemo : pauseDemo}
              aria-label={isPaused ? 'Resume demo' : 'Pause demo'}
              className="min-h-[32px] px-3 py-1 rounded-full bg-[#9ad0c6] text-[#102e31] hover:bg-[#c7dfd5] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={nextStep}
              disabled={stepIndex >= totalSteps - 1}
              aria-label="Next demo step"
              className="min-h-[32px] px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
            >
              <span className="hidden sm:inline">Next</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={stopDemo}
              aria-label="Stop Automate demo (Escape)"
              className="min-h-[32px] px-3 py-1 rounded-full bg-[#df6657] hover:bg-[#c54f40] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop (Esc)</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
