'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { DEMO_SCRIPT_STEPS, DemoRuntimeApi, DemoStep } from '@/lib/demoScript';
import {
  demoVoiceEngine,
  EDGE_VOICE_MAP,
  EdgeVoiceId,
  VoiceEngineMode,
} from '@/lib/demoVoiceEngine';
import { useThreeController } from '@/components/three/CareLinkThreeProvider';

export interface CursorVisualState {
  x: number;
  y: number;
  visible: boolean;
  actionLabel: string;
  rippleId: number;
  rippleX: number;
  rippleY: number;
  badgeFlipLeft: boolean;
}

interface CursorDomRefs {
  host: HTMLDivElement | null;
  pointerSvg: SVGSVGElement | null;
  badge: HTMLDivElement | null;
}

interface AutonomousDemoContextValue {
  isRunning: boolean;
  isPaused: boolean;
  stepIndex: number;
  totalSteps: number;
  currentStep: DemoStep;
  voiceMode: VoiceEngineMode;
  selectedVoice: EdgeVoiceId;
  activeSpeakerName: string;
  activeSpeakerRole: 'adam' | 'bella';
  activeTier: 'edge-static' | 'edge-live' | 'browser' | 'captions';
  activeVoiceLabel: string;
  cursor: CursorVisualState;
  registerCursorDom: (
    host: HTMLDivElement | null,
    pointerSvg: SVGSVGElement | null,
    badge: HTMLDivElement | null
  ) => void;
  setVoiceMode: (mode: VoiceEngineMode) => void;
  setSelectedVoice: (voice: EdgeVoiceId) => void;
  prewarmVoice: () => void;
  startDemo: (fromIndex?: number) => void;
  stopDemo: () => void;
  pauseDemo: () => void;
  resumeDemo: () => void;
  nextStep: () => void;
  prevStep: () => void;
}

const DEFAULT_CURSOR: CursorVisualState = {
  x: 160,
  y: 120,
  visible: false,
  actionLabel: '',
  rippleId: 0,
  rippleX: 0,
  rippleY: 0,
  badgeFlipLeft: false,
};

const AutonomousDemoContext = createContext<AutonomousDemoContextValue>({
  isRunning: false,
  isPaused: false,
  stepIndex: 0,
  totalSteps: DEMO_SCRIPT_STEPS.length,
  currentStep: DEMO_SCRIPT_STEPS[0],
  voiceMode: 'duo-studio',
  selectedVoice: 'en-US-AndrewMultilingualNeural',
  activeSpeakerName: 'Ava',
  activeSpeakerRole: 'bella',
  activeTier: 'edge-static',
  activeVoiceLabel: 'Ava',
  cursor: DEFAULT_CURSOR,
  registerCursorDom: () => {},
  setVoiceMode: () => { },
  setSelectedVoice: () => { },
  prewarmVoice: () => { },
  startDemo: () => { },
  stopDemo: () => { },
  pauseDemo: () => { },
  resumeDemo: () => { },
  nextStep: () => { },
  prevStep: () => { },
});

export function useAutonomousDemo() {
  return useContext(AutonomousDemoContext);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function findDemoElement(targetId: string): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  if (targetId.startsWith('#')) {
    return document.querySelector<HTMLElement>(targetId);
  }
  const matches = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-demo-target="${targetId}"]`)
  );
  const visible = matches.find((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 || r.height > 0;
  });
  return visible || matches[0] || document.getElementById(targetId);
}

function resolveEdgeVoiceForStep(
  step: DemoStep,
  mode: VoiceEngineMode,
  selectedVoice: EdgeVoiceId
): EdgeVoiceId {
  if (mode === 'duo-studio') {
    return step.speaker === 'bella'
      ? 'en-US-AvaMultilingualNeural'
      : 'en-US-AndrewMultilingualNeural';
  }
  if (mode === 'duo-india') {
    return step.speaker === 'bella'
      ? 'en-IN-NeerjaExpressiveNeural'
      : 'en-IN-PrabhatNeural';
  }
  return selectedVoice;
}

export function AutonomousDemoProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const pathnameRef = useRef(pathname);
  const three = useThreeController();

  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [voiceMode, setVoiceModeState] = useState<VoiceEngineMode>('duo-studio');
  const [selectedVoice, setSelectedVoiceState] = useState<EdgeVoiceId>(
    'en-US-AndrewMultilingualNeural'
  );
  const [activeTier, setActiveTier] = useState<
    'edge-static' | 'edge-live' | 'browser' | 'captions'
  >('edge-static');
  const [activeVoiceLabel, setActiveVoiceLabel] = useState<string>('Ava');
  const [cursor, setCursor] = useState<CursorVisualState>(DEFAULT_CURSOR);

  const cursorPosRef = useRef({ x: 160, y: 120, label: '', clicking: false });
  const cursorDomRef = useRef<CursorDomRefs>({ host: null, pointerSvg: null, badge: null });
  const runEpochRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    demoVoiceEngine.preloadVoices();
    // Gently pre-fetch and decode only the opening step (~90KB) once idle so click-to-Automate starts in <2ms
    const warmTimer = window.setTimeout(() => {
      const s0 = DEMO_SCRIPT_STEPS[0];
      if (s0) {
        demoVoiceEngine.prefetchStep(
          s0.id,
          s0.spokenText || s0.subtitleText,
          'duo-studio',
          'en-US-AvaMultilingualNeural'
        );
      }
    }, 900);
    return () => window.clearTimeout(warmTimer);
  }, []);

  /**
   * Imperatively mutates cursor DOM transform/badge without triggering
   * 60-FPS React context re-renders across PersistentShell & subtrees.
   */
  const syncCursorDom = useCallback(
    (x: number, y: number, label?: string, clicking?: boolean) => {
      cursorPosRef.current.x = x;
      cursorPosRef.current.y = y;
      if (label !== undefined) cursorPosRef.current.label = label;
      if (clicking !== undefined) cursorPosRef.current.clicking = clicking;

      const { host, pointerSvg, badge } = cursorDomRef.current;
      if (host) {
        host.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
      if (pointerSvg && clicking !== undefined) {
        pointerSvg.style.transform = clicking ? 'scale(0.88)' : 'scale(1)';
      }
      if (badge) {
        if (label !== undefined) {
          badge.textContent = label;
          badge.style.display = label ? 'block' : 'none';
        }
        const flipLeft = typeof window !== 'undefined' && x > window.innerWidth - 205;
        badge.style.left = flipLeft ? 'auto' : '1.75rem';
        badge.style.right = flipLeft ? '2rem' : 'auto';
      }
    },
    []
  );

  const registerCursorDom = useCallback(
    (
      host: HTMLDivElement | null,
      pointerSvg: SVGSVGElement | null,
      badge: HTMLDivElement | null
    ) => {
      cursorDomRef.current = { host, pointerSvg, badge };
      if (host) {
        const { x, y, label, clicking } = cursorPosRef.current;
        syncCursorDom(x, y, label, clicking);
      }
    },
    [syncCursorDom]
  );

  const prewarmVoice = useCallback(() => {
    demoVoiceEngine.unlockAudio();
    for (let i = 0; i < Math.min(3, DEMO_SCRIPT_STEPS.length); i++) {
      const s = DEMO_SCRIPT_STEPS[i];
      const hostVoice = resolveEdgeVoiceForStep(s, voiceMode, selectedVoice);
      demoVoiceEngine.prefetchStep(
        s.id,
        s.spokenText || s.subtitleText,
        voiceMode,
        hostVoice
      );
    }
  }, [voiceMode, selectedVoice]);

  const setVoiceMode = useCallback((mode: VoiceEngineMode) => {
    demoVoiceEngine.unlockAudio();
    setVoiceModeState(mode);
  }, []);

  const setSelectedVoice = useCallback((voice: EdgeVoiceId) => {
    demoVoiceEngine.unlockAudio();
    setSelectedVoiceState(voice);
  }, []);

  const cancelInFlight = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    demoVoiceEngine.stopAll();
  }, []);

  const stopDemo = useCallback(() => {
    runEpochRef.current += 1;
    cancelInFlight();
    setIsRunning(false);
    setIsPaused(false);
    cursorPosRef.current = { x: 160, y: 120, label: '', clicking: false };
    setCursor(DEFAULT_CURSOR);
    three.zoomOut();
  }, [cancelInFlight, three]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isRunning) {
        e.preventDefault();
        stopDemo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRunning, stopDemo]);

  useEffect(() => {
    return () => {
      cancelInFlight();
    };
  }, [cancelInFlight]);

  const createRuntimeApi = useCallback(
    (signal: AbortSignal): DemoRuntimeApi => {
      const waitMs = (ms: number) =>
        new Promise<void>((resolve) => {
          if (signal.aborted) {
            resolve();
            return;
          }
          const t = window.setTimeout(() => {
            signal.removeEventListener('abort', onAbort);
            resolve();
          }, ms);
          const onAbort = () => {
            window.clearTimeout(t);
            resolve();
          };
          signal.addEventListener('abort', onAbort, { once: true });
        });

      const waitForElement = async (
        targetId: string,
        timeoutMs = 2600
      ): Promise<HTMLElement | null> => {
        const deadline = performance.now() + timeoutMs;
        while (!signal.aborted && performance.now() < deadline) {
          const el = findDemoElement(targetId);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 || rect.height > 0) return el;
          }
          await waitMs(70);
        }
        return findDemoElement(targetId);
      };

      const animateCursorTo = (tx: number, ty: number, label?: string, durationMs = 360) =>
        new Promise<void>((resolve) => {
          if (signal.aborted) {
            resolve();
            return;
          }

          const startX = cursorPosRef.current.x;
          const startY = cursorPosRef.current.y;
          const startTime = performance.now();

          if (label) {
            syncCursorDom(startX, startY, label);
          }

          const frame = (now: number) => {
            if (signal.aborted) {
              resolve();
              return;
            }
            const t = Math.min(1, (now - startTime) / durationMs);
            const eased = easeInOutCubic(t);
            const x = startX + (tx - startX) * eased;
            const y = startY + (ty - startY) * eased;
            syncCursorDom(x, y);

            if (t < 1) {
              rafRef.current = window.requestAnimationFrame(frame);
            } else {
              rafRef.current = null;
              resolve();
            }
          };

          rafRef.current = window.requestAnimationFrame(frame);
        });

      const navigateTo = async (path: string) => {
        if (signal.aborted) return;
        if (pathnameRef.current === path) return;
        syncCursorDom(cursorPosRef.current.x, cursorPosRef.current.y, `Opening ${path}...`);
        router.push(path);
        const deadline = performance.now() + 3500;
        while (!signal.aborted && performance.now() < deadline) {
          if (pathnameRef.current === path) break;
          await waitMs(65);
        }
        await waitMs(160);
      };

      const clampSafeY = (rawY: number) =>
        Math.min(window.innerHeight - 92, Math.max(76, rawY));

      const scrollToTarget = async (targetId: string, label?: string): Promise<boolean> => {
        const el = await waitForElement(targetId);
        if (!el || signal.aborted) return false;
        if (label) {
          syncCursorDom(cursorPosRef.current.x, cursorPosRef.current.y, label);
        }
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await waitMs(380);
        if (signal.aborted) return false;
        const rect = el.getBoundingClientRect();
        const tx = Math.min(window.innerWidth - 28, Math.max(24, rect.left + rect.width * 0.5));
        const ty = clampSafeY(rect.top + rect.height * 0.35);
        await animateCursorTo(tx, ty, label, 320);
        return true;
      };

      const moveToTarget = async (targetId: string, label?: string): Promise<HTMLElement | null> => {
        const el = await waitForElement(targetId);
        if (!el || signal.aborted) return null;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await waitMs(220);
        if (signal.aborted) return null;
        const rect = el.getBoundingClientRect();
        const tx = Math.min(window.innerWidth - 24, Math.max(20, rect.left + rect.width / 2));
        const ty = clampSafeY(rect.top + rect.height / 2);
        await animateCursorTo(tx, ty, label, 340);
        return el;
      };

      const clickTarget = async (targetId: string, label?: string): Promise<boolean> => {
        const el = await moveToTarget(targetId, label);
        if (!el || signal.aborted) return false;

        const rect = el.getBoundingClientRect();
        const rx = Math.min(window.innerWidth - 24, Math.max(20, rect.left + rect.width / 2));
        const ry = clampSafeY(rect.top + rect.height / 2);

        syncCursorDom(rx, ry, label ?? cursorPosRef.current.label, true);
        setCursor((prev) => ({
          ...prev,
          x: rx,
          y: ry,
          visible: true,
          rippleId: prev.rippleId + 1,
          rippleX: rx,
          rippleY: ry,
          badgeFlipLeft: rx > window.innerWidth - 205,
          actionLabel: label ?? prev.actionLabel,
        }));

        await waitMs(120);
        if (signal.aborted) return false;

        el.click();
        await waitMs(140);
        if (!signal.aborted) {
          syncCursorDom(rx, ry, undefined, false);
        }
        return true;
      };

      const fillInput = async (
        targetId: string,
        value: string,
        label?: string
      ): Promise<boolean> => {
        const el = await moveToTarget(targetId, label);
        if (!el || signal.aborted) return false;
        const input = el as HTMLInputElement;
        input.focus();
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value'
        )?.set;
        if (setter) {
          setter.call(input, value);
        } else {
          input.value = value;
        }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        await waitMs(160);
        return true;
      };

      return {
        signal,
        three,
        getCurrentPath: () => pathnameRef.current,
        navigateTo,
        waitMs,
        setActionLabel: (label: string) =>
          syncCursorDom(cursorPosRef.current.x, cursorPosRef.current.y, label),
        moveToTarget,
        clickTarget,
        scrollToTarget,
        scrollByY: async (deltaY: number, label?: string) => {
          if (signal.aborted) return;
          syncCursorDom(cursorPosRef.current.x, cursorPosRef.current.y, label || 'Scrolling...');
          window.scrollBy({ top: deltaY, behavior: 'smooth' });
          await waitMs(420);
        },
        scrollToTop: async (label?: string) => {
          if (signal.aborted) return;
          if (label) {
            syncCursorDom(cursorPosRef.current.x, cursorPosRef.current.y, label);
          }
          if (window.scrollY < 8) {
            await waitMs(80);
            return;
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
          await waitMs(320);
        },
        fillInput,
      };
    },
    [router, three, syncCursorDom]
  );

  // Execute active step and pre-decode the next 3 steps on the Web Audio pipeline
  useEffect(() => {
    if (!isRunning || isPaused) return;

    const currentEpoch = ++runEpochRef.current;
    const step = DEMO_SCRIPT_STEPS[stepIndex];
    if (!step) {
      const doneTimer = window.setTimeout(() => stopDemo(), 0);
      return () => window.clearTimeout(doneTimer);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const api = createRuntimeApi(controller.signal);
    const activeVoice = resolveEdgeVoiceForStep(step, voiceMode, selectedVoice);

    // Non-blocking 3-step sliding window prefetch + PCM AudioBuffer pre-decode
    const lookaheadLimit =
      voiceMode === 'duo-studio' || voiceMode === 'duo-india' ? 3 : 2;
    const prefetchTimer = window.setTimeout(() => {
      if (controller.signal.aborted) return;
      for (let offset = 1; offset <= lookaheadLimit; offset++) {
        const candidate = DEMO_SCRIPT_STEPS[stepIndex + offset];
        if (!candidate) break;
        const candidateVoice = resolveEdgeVoiceForStep(candidate, voiceMode, selectedVoice);
        demoVoiceEngine.prefetchStep(
          candidate.id,
          candidate.spokenText || candidate.subtitleText,
          voiceMode,
          candidateVoice
        );
      }
    }, 60);

    let cancelled = false;
    (async () => {
      try {
        await api.navigateTo(step.route);
        if (cancelled || controller.signal.aborted || runEpochRef.current !== currentEpoch) return;

        const spoken = step.spokenText || step.subtitleText;
        const speechPromise = demoVoiceEngine.speakStep({
          stepId: step.id,
          text: spoken,
          mode: voiceMode,
          voiceName: activeVoice,
          fallbackDurationMs: step.estimatedMs,
          signal: controller.signal,
          onTierSelected: (tier, voiceLabel) => {
            if (!cancelled && runEpochRef.current === currentEpoch) {
              setActiveTier(tier);
              setActiveVoiceLabel(voiceLabel);
            }
          },
        });

        const choreographyPromise = step.execute(api);
        await Promise.all([choreographyPromise, speechPromise]);

        if (cancelled || controller.signal.aborted || runEpochRef.current !== currentEpoch) return;

        if (stepIndex + 1 < DEMO_SCRIPT_STEPS.length) {
          setStepIndex((idx) => idx + 1);
        } else {
          stopDemo();
        }
      } catch {
        // Ignore expected step abort
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(prefetchTimer);
      controller.abort();
      demoVoiceEngine.stopAll();
    };
  }, [isRunning, isPaused, stepIndex, voiceMode, selectedVoice, createRuntimeApi, stopDemo]);

  const startDemo = useCallback(
    (fromIndex = 0) => {
      demoVoiceEngine.unlockAudio();
      cancelInFlight();
      const clamped = Math.max(0, Math.min(DEMO_SCRIPT_STEPS.length - 1, fromIndex));
      const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const startX = Math.round(winW * 0.5);
      cursorPosRef.current = {
        x: startX,
        y: 120,
        label: 'Starting Edge Neural Tour...',
        clicking: false,
      };
      setStepIndex(clamped);
      setIsPaused(false);
      setCursor({
        ...DEFAULT_CURSOR,
        x: startX,
        y: 120,
        visible: true,
        actionLabel: 'Starting Edge Neural Tour...',
      });
      setIsRunning(true);
    },
    [cancelInFlight]
  );

  const pauseDemo = useCallback(() => {
    if (!isRunning) return;
    cancelInFlight();
    setIsPaused(true);
    syncCursorDom(cursorPosRef.current.x, cursorPosRef.current.y, 'Paused', false);
  }, [isRunning, cancelInFlight, syncCursorDom]);

  const resumeDemo = useCallback(() => {
    if (!isRunning) return;
    demoVoiceEngine.unlockAudio();
    setIsPaused(false);
  }, [isRunning]);

  const nextStep = useCallback(() => {
    if (!isRunning) return;
    demoVoiceEngine.unlockAudio();
    cancelInFlight();
    setIsPaused(false);
    setStepIndex((prev) => (prev + 1 < DEMO_SCRIPT_STEPS.length ? prev + 1 : prev));
  }, [isRunning, cancelInFlight]);

  const prevStep = useCallback(() => {
    if (!isRunning) return;
    demoVoiceEngine.unlockAudio();
    cancelInFlight();
    setIsPaused(false);
    setStepIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }, [isRunning, cancelInFlight]);

  const currentStep = DEMO_SCRIPT_STEPS[stepIndex] || DEMO_SCRIPT_STEPS[0];
  const resolvedVoice = resolveEdgeVoiceForStep(currentStep, voiceMode, selectedVoice);
  const voiceMeta = EDGE_VOICE_MAP.get(resolvedVoice);
  const activeSpeakerRole: 'adam' | 'bella' =
    voiceMeta?.gender === 'female' ? 'bella' : 'adam';
  const activeSpeakerName =
    voiceMode === 'captions'
      ? 'Captions'
      : voiceMode === 'browser'
        ? currentStep.speaker === 'bella'
          ? 'Host B'
          : 'Host A'
        : voiceMeta?.shortName || 'Andrew';

  const value = useMemo<AutonomousDemoContextValue>(
    () => ({
      isRunning,
      isPaused,
      stepIndex,
      totalSteps: DEMO_SCRIPT_STEPS.length,
      currentStep,
      voiceMode,
      selectedVoice,
      activeSpeakerName,
      activeSpeakerRole,
      activeTier,
      activeVoiceLabel,
      cursor,
      registerCursorDom,
      setVoiceMode,
      setSelectedVoice,
      prewarmVoice,
      startDemo,
      stopDemo,
      pauseDemo,
      resumeDemo,
      nextStep,
      prevStep,
    }),
    [
      isRunning,
      isPaused,
      stepIndex,
      currentStep,
      voiceMode,
      selectedVoice,
      activeSpeakerName,
      activeSpeakerRole,
      activeTier,
      activeVoiceLabel,
      cursor,
      registerCursorDom,
      setVoiceMode,
      setSelectedVoice,
      prewarmVoice,
      startDemo,
      stopDemo,
      pauseDemo,
      resumeDemo,
      nextStep,
      prevStep,
    ]
  );

  return (
    <AutonomousDemoContext.Provider value={value}>
      {children}
    </AutonomousDemoContext.Provider>
  );
}
