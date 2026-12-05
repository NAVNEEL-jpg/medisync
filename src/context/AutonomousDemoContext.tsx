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
import {
  DEMO_SCRIPT_STEPS,
  DemoRuntimeApi,
  DemoStep,
  TOTAL_ESTIMATED_DEMO_MS,
} from '@/lib/demoScript';
import {
  demoVoiceEngine,
  NeuralVoiceOption,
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

interface AutonomousDemoContextValue {
  isRunning: boolean;
  isPaused: boolean;
  stepIndex: number;
  totalSteps: number;
  currentStep: DemoStep;
  elapsedMs: number;
  targetTotalMs: number;
  voiceMode: VoiceEngineMode;
  neuralVoice: NeuralVoiceOption;
  activeTier: 'neural' | 'browser' | 'captions';
  activeVoiceLabel: string;
  cursor: CursorVisualState;
  setVoiceMode: (mode: VoiceEngineMode) => void;
  setNeuralVoice: (voice: NeuralVoiceOption) => void;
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
  elapsedMs: 0,
  targetTotalMs: TOTAL_ESTIMATED_DEMO_MS,
  voiceMode: 'auto',
  neuralVoice: 'Kore',
  activeTier: 'browser',
  activeVoiceLabel: 'en-IN Voice Ready',
  cursor: DEFAULT_CURSOR,
  setVoiceMode: () => {},
  setNeuralVoice: () => {},
  startDemo: () => {},
  stopDemo: () => {},
  pauseDemo: () => {},
  resumeDemo: () => {},
  nextStep: () => {},
  prevStep: () => {},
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
  const [elapsedMs, setElapsedMs] = useState(0);
  const [voiceMode, setVoiceMode] = useState<VoiceEngineMode>('auto');
  const [neuralVoice, setNeuralVoice] = useState<NeuralVoiceOption>('Kore');
  const [activeTier, setActiveTier] = useState<'neural' | 'browser' | 'captions'>('browser');
  const [activeVoiceLabel, setActiveVoiceLabel] = useState<string>('en-IN Voice Ready');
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

  // Track active runtime seconds cleanly when running and unpaused
  useEffect(() => {
    if (!isRunning || isPaused) return;
    const interval = window.setInterval(() => {
      setElapsedMs((prev) => prev + 250);
    }, 250);
    return () => window.clearInterval(interval);
  }, [isRunning, isPaused]);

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

  // Global Escape hotkey immediately halts Automate demo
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

  // Cleanup on unmount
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
          actionLabel: `Navigating to ${path}...`,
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
        await waitMs(480);
        if (signal.aborted) return false;
        const rect = el.getBoundingClientRect();
        const tx = Math.min(window.innerWidth - 28, Math.max(24, rect.left + rect.width * 0.5));
        const ty = Math.min(window.innerHeight - 28, Math.max(24, rect.top + rect.height * 0.35));
        await animateCursorTo(tx, ty, label, 360);
        return true;
      };

      const moveToTarget = async (targetId: string, label?: string): Promise<HTMLElement | null> => {
        const el = await waitForElement(targetId);
        if (!el || signal.aborted) return null;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await waitMs(280);
        if (signal.aborted) return null;
        const rect = el.getBoundingClientRect();
        const tx = Math.min(window.innerWidth - 24, Math.max(20, rect.left + rect.width / 2));
        const ty = Math.min(window.innerHeight - 24, Math.max(20, rect.top + rect.height / 2));
        await animateCursorTo(tx, ty, label, 420);
        return el;
      };

      const clickTarget = async (targetId: string, label?: string): Promise<boolean> => {
        const el = await moveToTarget(targetId, label);
        if (!el || signal.aborted) return false;

        const rect = el.getBoundingClientRect();
        const rx = Math.min(window.innerWidth - 24, Math.max(20, rect.left + rect.width / 2));
        const ry = Math.min(window.innerHeight - 24, Math.max(20, rect.top + rect.height / 2));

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
        await waitMs(240);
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
            actionLabel: label || 'Scrolling page...',
          }));
          window.scrollBy({ top: deltaY, behavior: 'smooth' });
          await waitMs(520);
        },
        scrollToTop: async (label?: string) => {
          if (signal.aborted) return;
          if (label) {
            setCursor((prev) => ({ ...prev, visible: true, actionLabel: label }));
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
          await waitMs(400);
        },
        fillInput,
      };
    },
    [router, three]
  );

  // Execute active step whenever running, unpaused, or stepIndex changes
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

    // Warm prefetch next step audio while current step plays
    const nextStepCandidate = DEMO_SCRIPT_STEPS[stepIndex + 1];
    if (nextStepCandidate && (voiceMode === 'auto' || voiceMode === 'neural')) {
      void demoVoiceEngine.prefetchNeural(nextStepCandidate.narration, neuralVoice);
    }

    let cancelled = false;
    (async () => {
      try {
        await api.navigateTo(step.route);
        if (cancelled || controller.signal.aborted || runEpochRef.current !== currentEpoch) return;

        const speechPromise = demoVoiceEngine.speakStep({
          text: step.narration,
          mode: voiceMode,
          neuralVoice,
          fallbackDurationMs: step.estimatedMs,
          signal: controller.signal,
          onTierSelected: (tier, voiceLabel) => {
            if (!cancelled && runEpochRef.current === currentEpoch) {
              setActiveTier(tier);
              setActiveVoiceLabel(
                voiceLabel ||
                  (tier === 'captions'
                    ? 'Synchronized Subtitles'
                    : demoVoiceEngine.getSelectedBrowserVoiceLabel())
              );
            }
          },
        });

        const choreographyPromise = step.execute(api);

        // Wait cleanly for both visual choreography and full voice narration end before advancing
        await Promise.all([choreographyPromise, speechPromise]);

        if (cancelled || controller.signal.aborted || runEpochRef.current !== currentEpoch) return;

        if (stepIndex + 1 < DEMO_SCRIPT_STEPS.length) {
          setStepIndex((idx) => idx + 1);
        } else {
          stopDemo();
        }
      } catch {
        // Ignore expected step abort on stop/next/prev
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      demoVoiceEngine.stopAll();
    };
  }, [isRunning, isPaused, stepIndex, voiceMode, neuralVoice, createRuntimeApi, stopDemo]);

  const startDemo = useCallback(
    (fromIndex = 0) => {
      cancelInFlight();
      const clamped = Math.max(0, Math.min(DEMO_SCRIPT_STEPS.length - 1, fromIndex));
      const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
      cursorPosRef.current = { x: Math.round(winW * 0.5), y: 120 };
      setElapsedMs(0);
      setStepIndex(clamped);
      setIsPaused(false);
      setCursor({
        ...DEFAULT_CURSOR,
        x: cursorPosRef.current.x,
        y: cursorPosRef.current.y,
        visible: true,
        actionLabel: 'Starting MediSync CareLink Tour...',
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
    setStepIndex((prev) =>
      prev + 1 < DEMO_SCRIPT_STEPS.length ? prev + 1 : prev
    );
  }, [isRunning, cancelInFlight]);

  const prevStep = useCallback(() => {
    if (!isRunning) return;
    cancelInFlight();
    setIsPaused(false);
    setStepIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }, [isRunning, cancelInFlight]);

  const value = useMemo<AutonomousDemoContextValue>(
    () => ({
      isRunning,
      isPaused,
      stepIndex,
      totalSteps: DEMO_SCRIPT_STEPS.length,
      currentStep: DEMO_SCRIPT_STEPS[stepIndex] || DEMO_SCRIPT_STEPS[0],
      elapsedMs,
      targetTotalMs: TOTAL_ESTIMATED_DEMO_MS,
      voiceMode,
      neuralVoice,
      activeTier,
      activeVoiceLabel,
      cursor,
      setVoiceMode,
      setNeuralVoice,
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
      elapsedMs,
      voiceMode,
      neuralVoice,
      activeTier,
      activeVoiceLabel,
      cursor,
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
