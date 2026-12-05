'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useAccessibility } from '@/context/AccessibilityContext';

const CareLinkCanvasInner = dynamic(
  () => import('./CareLinkCanvasInner').then((mod) => mod.CareLinkCanvasInner),
  { ssr: false }
);

interface ThreeBridgeContextValue {
  webglReady: boolean;
  highContrastDisabled: boolean;
  reducedMotion: boolean;
  contextLost: boolean;
}

const ThreeBridgeContext = createContext<ThreeBridgeContextValue>({
  webglReady: false,
  highContrastDisabled: false,
  reducedMotion: false,
  contextLost: false,
});

export function useThreeBridge() {
  return useContext(ThreeBridgeContext);
}

export function CareLinkThreeProvider({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { prefs } = useAccessibility();
  const [webglSupported, setWebglSupported] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Detect WebGL support safely without throwing
    try {
      const testCanvas = document.createElement('canvas');
      const gl =
        testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
        testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
      setWebglSupported(Boolean(gl));
    } catch {
      setWebglSupported(false);
    }

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const canRenderWebGL = webglSupported && !prefs.highContrast && !contextLost;

  return (
    <ThreeBridgeContext.Provider
      value={{
        webglReady: canRenderWebGL,
        highContrastDisabled: prefs.highContrast,
        reducedMotion,
        contextLost,
      }}
    >
      <div ref={containerRef} className="relative min-h-full flex flex-col flex-1 w-full">
        {children}
        {canRenderWebGL && (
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
