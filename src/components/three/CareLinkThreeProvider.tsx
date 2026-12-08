'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useAssistive } from '@/context/AssistiveContext';
import { useTelemetry } from '@/context/TelemetryContext';
import type { ExplorerStage } from './PendantExplorer3D';

const CareLinkCanvasInner = dynamic(
  () => import('./CareLinkCanvasInner').then((mod) => mod.CareLinkCanvasInner),
  { ssr: false }
);

export interface HeroCameraHandlers {
  zoomIn: () => void;
  zoomOut: () => void;
  orbitRotate: (azimuthOffsetRad: number) => void;
}

export interface ExplorerCameraHandlers {
  zoomIn: () => void;
  zoomOut: () => void;
  orbitRotate: (azimuthOffsetRad: number) => void;
  triggerExplodedView: (explodeFactor?: number) => void;
  setExplorerStage: (stage: ExplorerStage) => void;
  focusPart: (partId: string) => void;
}

export interface ThreeControllerActions {
  zoomIn: () => void;
  zoomOut: () => void;
  orbitRotate: (azimuthOffsetRad: number) => void;
  triggerExplodedView: (explodeFactor?: number) => void;
  setExplorerStage: (stage: ExplorerStage) => void;
  focusPart: (partId: string) => void;
  setAlertState: (mode: 'standby' | 'sos' | 'fall') => void;
}

interface ThreeBridgeContextValue {
  webglReady: boolean;
  highContrastDisabled: boolean;
  reducedMotion: boolean;
  contextLost: boolean;
  controller: ThreeControllerActions;
  registerHeroHandlers: (handlers: HeroCameraHandlers | null) => void;
  registerExplorerHandlers: (handlers: ExplorerCameraHandlers | null) => void;
  register3DView: () => () => void;
}

const NOOP_CONTROLLER: ThreeControllerActions = {
  zoomIn: () => {},
  zoomOut: () => {},
  orbitRotate: () => {},
  triggerExplodedView: () => {},
  setExplorerStage: () => {},
  focusPart: () => {},
  setAlertState: () => {},
};

const ThreeBridgeContext = createContext<ThreeBridgeContextValue>({
  webglReady: false,
  highContrastDisabled: false,
  reducedMotion: false,
  contextLost: false,
  controller: NOOP_CONTROLLER,
  registerHeroHandlers: () => {},
  registerExplorerHandlers: () => {},
  register3DView: () => () => {},
});

export function useThreeBridge() {
  return useContext(ThreeBridgeContext);
}

export function useThreeController(): ThreeControllerActions {
  return useContext(ThreeBridgeContext).controller;
}

export function CareLinkThreeProvider({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { prefs } = useAssistive();
  const { setScenarioId } = useTelemetry();
  const [webglSupported, setWebglSupported] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [activeViewCount, setActiveViewCount] = useState(0);

  const register3DView = useCallback(() => {
    setActiveViewCount((count) => count + 1);
    return () => {
      setActiveViewCount((count) => Math.max(0, count - 1));
    };
  }, []);

  const heroHandlersRef = useRef<HeroCameraHandlers | null>(null);
  const explorerHandlersRef = useRef<ExplorerCameraHandlers | null>(null);

  const registerHeroHandlers = useCallback((handlers: HeroCameraHandlers | null) => {
    heroHandlersRef.current = handlers;
  }, []);

  const registerExplorerHandlers = useCallback((handlers: ExplorerCameraHandlers | null) => {
    explorerHandlersRef.current = handlers;
  }, []);

  const controller = useMemo<ThreeControllerActions>(
    () => ({
      zoomIn: () => {
        explorerHandlersRef.current?.zoomIn();
        heroHandlersRef.current?.zoomIn();
      },
      zoomOut: () => {
        explorerHandlersRef.current?.zoomOut();
        heroHandlersRef.current?.zoomOut();
      },
      orbitRotate: (azimuthOffsetRad: number) => {
        explorerHandlersRef.current?.orbitRotate(azimuthOffsetRad);
        heroHandlersRef.current?.orbitRotate(azimuthOffsetRad);
      },
      triggerExplodedView: (explodeFactor?: number) => {
        explorerHandlersRef.current?.triggerExplodedView(explodeFactor);
      },
      setExplorerStage: (stage: ExplorerStage) => {
        explorerHandlersRef.current?.setExplorerStage(stage);
      },
      focusPart: (partId: string) => {
        explorerHandlersRef.current?.focusPart(partId);
      },
      setAlertState: (mode: 'standby' | 'sos' | 'fall') => {
        setScenarioId(
          mode === 'sos' ? 'manual-sos' : mode === 'fall' ? 'suspected-fall' : 'normal-day'
        );
      },
    }),
    [setScenarioId]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);

    const timer = window.setTimeout(() => {
      try {
        const testCanvas = document.createElement('canvas');
        const gl =
          testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
          testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
        setWebglSupported(Boolean(gl));
      } catch {
        setWebglSupported(false);
      }
      setReducedMotion(mq.matches);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      mq.removeEventListener?.('change', onChange);
    };
  }, []);

  const canRenderWebGL = webglSupported && !prefs.highContrast && !contextLost;

  return (
    <ThreeBridgeContext.Provider
      value={{
        webglReady: canRenderWebGL,
        highContrastDisabled: prefs.highContrast,
        reducedMotion,
        contextLost,
        controller,
        registerHeroHandlers,
        registerExplorerHandlers,
        register3DView,
      }}
    >
      <div ref={containerRef} className="relative min-h-full flex flex-col flex-1 w-full">
        {children}
        {canRenderWebGL && activeViewCount > 0 && (
          <CareLinkCanvasInner
            eventSource={containerRef as React.RefObject<HTMLElement>}
            onContextLost={() => setContextLost(true)}
            onContextRestored={() => setContextLost(false)}
          />
        )}
      </div>
    </ThreeBridgeContext.Provider>
  );
}
