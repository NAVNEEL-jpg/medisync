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
  KokoroVoiceOption,
  VoiceEngineMode,
} from '@/lib/demoVoiceEngine';
import { useThreeController } from '@/components/three/CareLinkThreeProvider';

export interface CursorVisualState {
  x: number;
  y: number;
  visible: boolean;
  actionLabel: string;
  clicking: boolean;
  rippleId: number;
  rippleX: number;
  rippleY: number;
  badgeFlipLeft: boolean;
}

const SHORT_VOICE_LABEL: Record<KokoroVoiceOption, string> = {
  am_adam: 'Adam',
  af_bella: 'Bella',
  am_michael: 'Michael',
  bm_george: 'George',
  am_onyx: 'Onyx',
  af_heart: 'Heart',
};

interface AutonomousDemoContextValue {
  isRunning: boolean;
  isPaused: boolean;
  stepIndex: number;
  totalSteps: number;
  currentStep: DemoStep;
  voiceMode: VoiceEngineMode;
  kokoroVoice: KokoroVoiceOption;
  activeSpeakerName: string;
  activeSpeakerRole: 'adam' | 'bella';
  activeTier: 'kokoro' | 'browser' | 'captions';
  activeVoiceLabel: string;
  cursor: CursorVisualState;
  setVoiceMode: (mode: VoiceEngineMode) => void;
  setKokoroVoice: (voice: KokoroVoiceOption) => void;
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
  clicking: false,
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
  voiceMode: 'duo',
  kokoroVoice: 'am_adam',
  activeSpeakerName: 'Bella',
  activeSpeakerRole: 'bella',
  activeTier: 'browser',
  activeVoiceLabel: 'Bella',
  cursor: DEFAULT_CURSOR,
  setVoiceMode: () => { },
  setKokoroVoice: () => { },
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

export function AutonomousDemoProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const pathnameRef = useRef(pathname);
  const three = useThreeController();

  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [voiceMode, setVoiceMode] = useState<VoiceEngineMode>('duo');
  const [kokoroVoice, setKokoroVoice] = useState<KokoroVoiceOption>('am_adam');
  const [activeTier, setActiveTier] = useState<'kokoro' | 'browser' | 'captions'>('browser');
  const [activeVoiceLabel, setActiveVoiceLabel] = useState<string>('Bella');
  const [cursor, setCursor] = useState<CursorVisualState>(DEFAULT_CURSOR);

  const cursorPosRef = useRef({ x: 160, y: 120 });
  const runEpochRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    demoVoiceEngine.preloadVoices();
  }, []);

  const prewarmVoice = useCallback(() => {
    void demoVoiceEngine.prewarmKokoro();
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
        timeoutMs = 5500
      ): Promise<HTMLElement | null> => {
        const deadline = performance.now() + timeoutMs;
        while (!signal.aborted && performance.now() < deadline) {
          const el = findDemoElement(targetId);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 || rect.height > 0) return el;
          }
          await waitMs(85);
        }
        return findDemoElement(targetId);
      };

      const animateCursorTo = (tx: number, ty: number, label?: string, durationMs = 420) =>
        new Promise<void>((resolve) => {
          if (signal.aborted) {
            resolve();
            return;
          }

          const startX = cursorPosRef.current.x;
          const startY = cursorPosRef.current.y;
          const startTime = performance.now();

          if (label) {
            setCursor((prev) => ({ ...prev, visible: true, actionLabel: label }));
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
            cursorPosRef.current = { x, y };
            setCursor((prev) => ({
              ...prev,
              x,
              y,
              visible: true,
              badgeFlipLeft: x > window.innerWidth - 205,
              actionLabel: label ?? prev.actionLabel,
            }));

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
        setCursor((prev) => ({
          ...prev,
          visible: true,
          actionLabel: `Opening ${path}...`,
        }));
        router.push(path);
        const deadline = performance.now() + 4500;
        while (!signal.aborted && performance.now() < deadline) {
          if (pathnameRef.current === path) break;
          await waitMs(70);
        }
        await waitMs(220);
      };

      const scrollToTarget = async (targetId: string, label?: string): Promise<boolean> => {
        const el = await waitForElement(targetId);
        if (!el || signal.aborted) return false;
        if (label) {
          setCursor((prev) => ({ ...prev, visible: true, actionLabel: label }));
        }
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await waitMs(460);
        if (signal.aborted) return false;
        const rect = el.getBoundingClientRect();
        const tx = Math.min(window.innerWidth - 28, Math.max(24, rect.left + rect.width * 0.5));
        const ty = Math.min(window.innerHeight - 90, Math.max(24, rect.top + rect.height * 0.35));
        await animateCursorTo(tx, ty, label, 360);
        return true;
      };

      const moveToTarget = async (targetId: string, label?: string): Promise<HTMLElement | null> => {
        const el = await waitForElement(targetId);
        if (!el || signal.aborted) return null;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await waitMs(260);
        if (signal.aborted) return null;
        const rect = el.getBoundingClientRect();
        const tx = Math.min(window.innerWidth - 24, Math.max(20, rect.left + rect.width / 2));
        const ty = Math.min(window.innerHeight - 90, Math.max(20, rect.top + rect.height / 2));
        await animateCursorTo(tx, ty, label, 400);
        return el;
      };

      const clickTarget = async (targetId: string, label?: string): Promise<boolean> => {
        const el = await moveToTarget(targetId, label);
        if (!el || signal.aborted) return false;

        const rect = el.getBoundingClientRect();
        const rx = Math.min(window.innerWidth - 24, Math.max(20, rect.left + rect.width / 2));
        const ry = Math.min(window.innerHeight - 90, Math.max(20, rect.top + rect.height / 2));

        setCursor((prev) => ({
          ...prev,
          x: rx,
          y: ry,
          visible: true,
          clicking: true,
          rippleId: prev.rippleId + 1,
          rippleX: rx,
          rippleY: ry,
          badgeFlipLeft: rx > window.innerWidth - 205,
          actionLabel: label ?? prev.actionLabel,
        }));

        await waitMs(150);
        if (signal.aborted) return false;

        el.click();
        await waitMs(180);
        if (!signal.aborted) {
          setCursor((prev) => ({ ...prev, clicking: false }));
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
        await waitMs(220);
        return true;
      };

      return {
        signal,
        three,
        getCurrentPath: () => pathnameRef.current,
        navigateTo,
        waitMs,
        setActionLabel: (label: string) =>
          setCursor((prev) => ({ ...prev, visible: true, actionLabel: label })),
        moveToTarget,
        clickTarget,
        scrollToTarget,
        scrollByY: async (deltaY: number, label?: string) => {
          if (signal.aborted) return;
          setCursor((prev) => ({
            ...prev,
            visible: true,
            actionLabel: label || 'Scrolling...',
          }));
          window.scrollBy({ top: deltaY, behavior: 'smooth' });
          await waitMs(480);
        },
        scrollToTop: async (label?: string) => {
          if (signal.aborted) return;
          if (label) {
            setCursor((prev) => ({ ...prev, visible: true, actionLabel: label }));
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
          await waitMs(380);
        },
        fillInput,
      };
    },
    [router, three]
  );

  // Execute active step and prefetch the NEXT speaker turn's Kokoro audio in background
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

    const resolveVoiceForStep = (s: DemoStep): KokoroVoiceOption => {
      if (voiceMode === 'duo') {
        return s.speaker === 'bella' ? 'af_bella' : 'am_adam';
      }
      return kokoroVoice;
    };

    const currentHostVoice = resolveVoiceForStep(step);

    if (voiceMode === 'duo' || voiceMode === 'single') {
      void demoVoiceEngine.prewarmKokoro();
      const nextStepCandidate = DEMO_SCRIPT_STEPS[stepIndex + 1];
      if (nextStepCandidate) {
        const nextText = nextStepCandidate.spokenText || nextStepCandidate.subtitleText;
        void demoVoiceEngine.prefetchAudio(nextText, resolveVoiceForStep(nextStepCandidate));
      }
    }

    let cancelled = false;
    (async () => {
      try {
        await api.navigateTo(step.route);
        if (cancelled || controller.signal.aborted || runEpochRef.current !== currentEpoch) return;

        const spoken = step.spokenText || step.subtitleText;
        const speechPromise = demoVoiceEngine.speakStep({
          text: spoken,
          mode: voiceMode,
          kokoroVoice: currentHostVoice,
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

        // Strictly synchronize audio `onended` + visual choreography before advancing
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
      controller.abort();
      demoVoiceEngine.stopAll();
    };
  }, [isRunning, isPaused, stepIndex, voiceMode, kokoroVoice, createRuntimeApi, stopDemo]);

  const startDemo = useCallback(
    (fromIndex = 0) => {
      cancelInFlight();
      void demoVoiceEngine.prewarmKokoro();
      const clamped = Math.max(0, Math.min(DEMO_SCRIPT_STEPS.length - 1, fromIndex));
      const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
      cursorPosRef.current = { x: Math.round(winW * 0.5), y: 120 };
      setStepIndex(clamped);
      setIsPaused(false);
      setCursor({
        ...DEFAULT_CURSOR,
        x: cursorPosRef.current.x,
        y: cursorPosRef.current.y,
        visible: true,
        actionLabel: 'Starting Dialogue Tour...',
      });
      setIsRunning(true);
    },
    [cancelInFlight]
  );

  const pauseDemo = useCallback(() => {
    if (!isRunning) return;
    cancelInFlight();
    setIsPaused(true);
    setCursor((prev) => ({ ...prev, clicking: false, actionLabel: 'Paused' }));
  }, [isRunning, cancelInFlight]);

  const resumeDemo = useCallback(() => {
    if (!isRunning) return;
    setIsPaused(false);
  }, [isRunning]);

  const nextStep = useCallback(() => {
    if (!isRunning) return;
    cancelInFlight();
    setIsPaused(false);
    setStepIndex((prev) => (prev + 1 < DEMO_SCRIPT_STEPS.length ? prev + 1 : prev));
  }, [isRunning, cancelInFlight]);

  const prevStep = useCallback(() => {
    if (!isRunning) return;
    cancelInFlight();
    setIsPaused(false);
    setStepIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }, [isRunning, cancelInFlight]);

  const currentStep = DEMO_SCRIPT_STEPS[stepIndex] || DEMO_SCRIPT_STEPS[0];
  const activeSpeakerRole: 'adam' | 'bella' =
    voiceMode === 'duo'
      ? currentStep.speaker
      : kokoroVoice === 'af_bella' || kokoroVoice === 'af_heart'
      ? 'bella'
      : 'adam';
  const activeSpeakerName =
    voiceMode === 'duo'
      ? currentStep.speaker === 'bella'
        ? 'Bella'
        : 'Adam'
      : SHORT_VOICE_LABEL[kokoroVoice];

  const value = useMemo<AutonomousDemoContextValue>(
    () => ({
      isRunning,
      isPaused,
      stepIndex,
      totalSteps: DEMO_SCRIPT_STEPS.length,
      currentStep,
      voiceMode,
      kokoroVoice,
      activeSpeakerName,
      activeSpeakerRole,
      activeTier,
      activeVoiceLabel,
      cursor,
      setVoiceMode,
      setKokoroVoice,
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
      kokoroVoice,
      activeSpeakerName,
      activeSpeakerRole,
      activeTier,
      activeVoiceLabel,
      cursor,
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
