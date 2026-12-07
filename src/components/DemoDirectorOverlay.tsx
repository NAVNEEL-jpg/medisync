'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
} from 'lucide-react';
import { useAutonomousDemo } from '@/context/AutonomousDemoContext';
import { EDGE_VOICE_DIRECTORY, EdgeVoiceId } from '@/lib/demoVoiceEngine';

export function DemoDirectorOverlay() {
  const {
    isRunning,
    isPaused,
    stepIndex,
    totalSteps,
    currentStep,
    voiceMode,
    selectedVoice,
    activeSpeakerName,
    activeSpeakerRole,
    activeVoiceLabel,
    cursor,
    registerCursorDom,
    setVoiceMode,
    setSelectedVoice,
    pauseDemo,
    resumeDemo,
    nextStep,
    prevStep,
    stopDemo,
  } = useAutonomousDemo();

  const [collapsed, setCollapsed] = useState(false);
  const cursorHostRef = useRef<HTMLDivElement | null>(null);
  const pointerSvgRef = useRef<SVGSVGElement | null>(null);
  const badgeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isRunning && cursor.visible) {
      registerCursorDom(cursorHostRef.current, pointerSvgRef.current, badgeRef.current);
    } else {
      registerCursorDom(null, null, null);
    }
  }, [isRunning, cursor.visible, registerCursorDom]);

  if (!isRunning) return null;

  const progressPct = Math.min(100, Math.round(((stepIndex + 1) / totalSteps) * 100));
  const selectValue =
    voiceMode === 'captions'
      ? 'captions'
      : voiceMode === 'browser'
      ? 'browser'
      : voiceMode === 'duo-studio'
      ? 'duo-studio'
      : voiceMode === 'duo-india'
      ? 'duo-india'
      : selectedVoice;

  const handleVoiceChange = (val: string) => {
    if (val === 'captions') {
      setVoiceMode('captions');
      return;
    }
    if (val === 'browser') {
      setVoiceMode('browser');
      return;
    }
    if (val === 'duo-studio') {
      setVoiceMode('duo-studio');
      return;
    }
    if (val === 'duo-india') {
      setVoiceMode('duo-india');
      return;
    }
    setVoiceMode('single');
    setSelectedVoice(val as EdgeVoiceId);
  };

  const speakerBadgeClass =
    activeSpeakerRole === 'bella'
      ? 'bg-[#df6657] text-white'
      : 'bg-[#2a6f67] text-[#f2eee4]';

  const sTierVoices = EDGE_VOICE_DIRECTORY.filter((v) => v.tier === 'S-Tier');
  const aTierVoices = EDGE_VOICE_DIRECTORY.filter((v) => v.tier === 'A-Tier');
  const bTierVoices = EDGE_VOICE_DIRECTORY.filter((v) => v.tier === 'B-Tier');

  return (
    <>
      {/* GPU-Composited Imperative Virtual Pointer Cursor & Click Ring */}
      {cursor.visible && (
        <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-[75]">
          {cursor.rippleId > 0 && (
            <span
              key={cursor.rippleId}
              style={{ left: cursor.rippleX, top: cursor.rippleY }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-2 border-[#df6657] bg-[#df6657]/15 opacity-75"
            />
          )}

          <div
            ref={cursorHostRef}
            style={{
              transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)`,
            }}
            className="absolute top-0 left-0 w-7 h-7 will-change-transform"
          >
            <svg
              ref={pointerSvgRef}
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              className="transition-transform duration-150"
            >
              <path
                d="M4 3L23 11.8L14.3 15.1L11.2 24L4 3Z"
                fill="#df6657"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </svg>

            <div
              ref={badgeRef}
              style={{
                display: cursor.actionLabel ? 'block' : 'none',
                left: cursor.badgeFlipLeft ? 'auto' : '1.75rem',
                right: cursor.badgeFlipLeft ? '2rem' : 'auto',
              }}
              className="absolute top-4 max-w-[165px] sm:max-w-[260px] truncate px-2.5 py-0.5 rounded-full bg-[#0f2926]/95 text-[#f2eee4] border border-[#72aaa0]/70 shadow-md text-[11px] font-semibold whitespace-nowrap"
            >
              {cursor.actionLabel}
            </div>
          </div>
        </div>
      )}

      {/* Ultra-Minimal Bottom Floating Subtitle & Playback Pill (<= 56px height, zero total timer) */}
      {collapsed ? (
        <aside
          aria-label="Automated Demo Controls Collapsed"
          data-demo-target="demo-director-dock"
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[70] h-[38px] px-3 py-1 rounded-full bg-[#0f2926]/95 text-[#f2eee4] border border-[#366f68]/80 shadow-lg flex items-center gap-2"
        >
          <span
            data-demo-target="demo-speaker-pill"
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${speakerBadgeClass}`}
          >
            {activeSpeakerName}
          </span>
          <span className="text-[10.5px] font-mono font-bold text-[#9ad0c6] whitespace-nowrap">
            {stepIndex + 1} / {totalSteps}
          </span>
          <button
            type="button"
            onClick={isPaused ? resumeDemo : pauseDemo}
            aria-label={isPaused ? 'Resume demo' : 'Pause demo'}
            className="w-6 h-6 rounded-full bg-[#9ad0c6] text-[#0f2926] flex items-center justify-center cursor-pointer"
          >
            {isPaused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand demo bar"
            className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={stopDemo}
            aria-label="Stop Automate demo (Escape)"
            className="w-6 h-6 rounded-full bg-[#df6657] text-white flex items-center justify-center cursor-pointer"
          >
            <Square className="w-2.5 h-2.5 fill-current" />
          </button>
        </aside>
      ) : (
        <aside
          aria-label="Automated Demo Subtitle Pill"
          data-demo-target="demo-director-dock"
          className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[min(96vw,672px)] max-w-2xl z-[70] max-h-[56px] px-3 py-1.5 rounded-full bg-[#0f2926]/95 text-[#f2eee4] border border-[#366f68]/80 shadow-[0_14px_34px_rgba(9,19,34,0.45)] flex items-center gap-1.5 sm:gap-2 overflow-hidden"
        >
          {/* Thin edge progress indicator */}
          <div className="pointer-events-none absolute bottom-0 left-5 right-5 h-[2px] bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#72aaa0] to-[#df6657] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Active Speaker Pill (Andrew / Ava / Prabhat / Neerja) */}
          <span
            data-demo-target="demo-speaker-pill"
            title={`Active host: ${activeSpeakerName} (${activeVoiceLabel})`}
            className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap transition-colors ${speakerBadgeClass}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
            <span>{activeSpeakerName}</span>
          </span>

          {/* Compact Step Pill (no total duration timestamp) */}
          <span
            data-demo-target="demo-step-pill"
            title={currentStep.act}
            className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/10 text-[#9ad0c6] text-[10px] font-mono font-bold whitespace-nowrap"
          >
            <span className="hidden md:inline">Step</span>
            <span>
              {stepIndex + 1}/{totalSteps}
            </span>
          </span>

          {/* Crisp 1-2 Line Subtitle Caption */}
          <p
            role="status"
            aria-live="polite"
            data-demo-target="demo-subtitle-text"
            className="flex-1 min-w-0 text-xs sm:text-[13px] leading-[15px] sm:leading-[17px] text-[#f2eee4] line-clamp-2"
          >
            {currentStep.subtitleText}
          </p>

          {/* Compact Low-Profile Ranked Edge Voice Controls */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <label className="sr-only" htmlFor="demo-edge-voice-select">
              Edge neural voice selector
            </label>
            <div className="inline-flex items-center gap-1 h-6 sm:h-7 pl-1.5 pr-1 rounded-full bg-white/10 border border-white/15 text-[#9ad0c6]">
              <Volume2 className="w-3 h-3 shrink-0" />
              <select
                id="demo-edge-voice-select"
                aria-label="Edge neural voice selector"
                title={`Active Edge Neural Voice: ${activeVoiceLabel}`}
                value={selectValue}
                onChange={(e) => handleVoiceChange(e.target.value)}
                className="bg-transparent text-[10px] font-semibold text-[#f2eee4] max-w-[36px] sm:max-w-[82px] truncate cursor-pointer focus:outline-none [&>option]:bg-[#0f2926] [&>option]:text-[#f2eee4] [&>optgroup]:bg-[#0f2926] [&>optgroup]:text-[#9ad0c6]"
              >
                <optgroup label="Two-Host Dialogues">
                  <option value="duo-studio">Duo · Andrew + Ava (S-Tier)</option>
                  <option value="duo-india">Duo · Prabhat + Neerja (en-IN)</option>
                </optgroup>
                <optgroup label="Tier 1 · S-Tier Voices">
                  {sTierVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Tier 2 · A-Tier Voices">
                  {aTierVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Tier 3 · Regional English">
                  {bTierVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Fallback">
                  <option value="browser">Browser Speech</option>
                  <option value="captions">Captions Only</option>
                </optgroup>
              </select>
            </div>

            <button
              type="button"
              onClick={prevStep}
              disabled={stepIndex === 0}
              aria-label="Previous demo step"
              title="Previous step"
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 inline-flex items-center justify-center cursor-pointer transition"
            >
              <SkipBack className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={isPaused ? resumeDemo : pauseDemo}
              aria-label={isPaused ? 'Resume demo' : 'Pause demo'}
              title={isPaused ? 'Resume' : 'Pause'}
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#9ad0c6] text-[#0f2926] hover:bg-[#c7dfd5] inline-flex items-center justify-center cursor-pointer transition"
            >
              {isPaused ? (
                <Play className="w-3 h-3 fill-current" />
              ) : (
                <Pause className="w-3 h-3" />
              )}
            </button>

            <button
              type="button"
              onClick={nextStep}
              disabled={stepIndex >= totalSteps - 1}
              aria-label="Next demo step"
              title="Next step"
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 inline-flex items-center justify-center cursor-pointer transition"
            >
              <SkipForward className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse demo bar"
              title="Minimize subtitle pill"
              className="hidden sm:inline-flex w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 items-center justify-center cursor-pointer transition"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={stopDemo}
              aria-label="Stop Automate demo (Escape)"
              title="Stop (Esc)"
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#df6657] hover:bg-[#c54f40] text-white inline-flex items-center justify-center cursor-pointer transition"
            >
              <Square className="w-2.5 h-2.5 fill-current" />
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
