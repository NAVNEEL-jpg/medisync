'use client';

import React, { Component, useEffect } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { View } from '@react-three/drei';

interface CanvasErrorBoundaryProps {
  onError: () => void;
  children: React.ReactNode;
}

class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  { hasError: boolean }
> {
  constructor(props: CanvasErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('[CareLink 3D] Falling back to accessible SVG view due to WebGL error:', error);
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

interface CareLinkCanvasInnerProps {
  eventSource: React.RefObject<HTMLElement>;
  onContextLost: () => void;
  onContextRestored: () => void;
}

/**
 * Single shared WebGL `<Canvas>` instance across all MediSync CareLink views.
 * Uses `@react-three/drei` `<View.Port />` so Hero Pendant, Hardware Explorer,
 * and logged-in device twin views share 1 WebGL context (preventing Chrome context limits).
 */
export function CareLinkCanvasInner({
  eventSource,
  onContextLost,
  onContextRestored,
}: CareLinkCanvasInnerProps) {
  useEffect(() => {
    const handleGlobalLoss = (e: Event) => {
      e.preventDefault();
      onContextLost();
    };
    window.addEventListener('webglcontextlost', handleGlobalLoss, false);
    return () => {
      window.removeEventListener('webglcontextlost', handleGlobalLoss, false);
    };
  }, [onContextLost]);

  return (
    <CanvasErrorBoundary onError={onContextLost}>
      <Canvas
        frameloop="demand"
        dpr={[1, 1.25]}
        eventSource={eventSource}
        eventPrefix="client"
        camera={{ fov: 35, position: [0, 0, 4.1] }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          dom.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            onContextLost();
          });
          dom.addEventListener('webglcontextrestored', () => {
            onContextRestored();
          });
        }}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 15,
        }}
      >
        <View.Port />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
