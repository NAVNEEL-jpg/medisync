'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Lightformer,
  OrbitControls,
  PerspectiveCamera,
  View,
} from '@react-three/drei';
import {
  getOrLoadCareLinkScan,
  resetScanLoader,
  subscribeScanProgress,
  type CareLinkScanAsset,
} from './careLinkModelLoader';
import { ModelLoadingOverlay } from './ModelLoadingOverlay';
import { useThreeBridge } from './CareLinkThreeProvider';
import { CareLinkFallbackSvg } from './CareLinkFallbackSvg';

export type HeroPendantMode = 'standby' | 'sos' | 'fall';

interface HeroPendantViewProps {
  mode: HeroPendantMode;
  bpm?: number;
  spo2?: number;
  className?: string;
}

interface HeroCameraPose {
  distance: number;
  azimuth: number;
  revision: number;
}

function HeroCameraController({ pose }: { pose: HeroCameraPose }) {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3(0, 0, 4.1));
  const activeTweenRef = useRef(false);

  useEffect(() => {
    if (pose.revision === 0) return;
    targetRef.current.set(
      Math.sin(pose.azimuth) * pose.distance,
      0.12,
      Math.cos(pose.azimuth) * pose.distance
    );
    activeTweenRef.current = true;
  }, [pose]);

  useFrame((_, delta) => {
    if (!activeTweenRef.current) return;
    camera.position.lerp(targetRef.current, 1 - Math.exp(-5.5 * delta));
    camera.lookAt(0, 0, 0);
    if (camera.position.distanceTo(targetRef.current) <= 0.03) {
      activeTweenRef.current = false;
    }
  });

  return null;
}

interface HeroPendantMeshProps {
  mode: HeroPendantMode;
  reducedMotion: boolean;
  onLoaded: () => void;
}

function HeroPendantMesh({ mode, reducedMotion, onLoaded }: HeroPendantMeshProps) {
  const [scanData, setScanData] = useState<CareLinkScanAsset | null>(null);
  const rootRef = useRef<THREE.Group>(null);
  const pulseLightRef = useRef<THREE.PointLight>(null);
  const onLoadedRef = useRef(onLoaded);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    onLoadedRef.current = onLoaded;
  }, [onLoaded]);

  useEffect(() => {
    let cancelled = false;
    void getOrLoadCareLinkScan().then((asset) => {
      if (!cancelled && asset) {
        setScanData(asset);
        onLoadedRef.current();
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const normalized = useMemo(() => {
    if (!scanData) return null;
    if (!scanData.geometry.boundingBox) {
      scanData.geometry.computeBoundingBox();
    }
    const box = scanData.geometry.boundingBox;
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    if (box) {
      box.getSize(size);
      box.getCenter(center);
    }
    const scale = 2.15 / (size.y || 1);
    return { scale, offset: [-center.x, -center.y, -center.z] as [number, number, number] };
  }, [scanData]);

  useFrame((state, delta) => {
    if (!rootRef.current) return;
    const t = state.clock.elapsedTime;
    if (!reducedMotion) {
      rootRef.current.rotation.y += delta * (mode === 'sos' ? 0.55 : 0.25);
      rootRef.current.position.y = Math.sin(t * 1.4) * 0.045;
      rootRef.current.rotation.z =
        mode === 'fall' ? Math.sin(t * 4.5) * 0.08 : Math.sin(t * 0.9) * 0.02;
      invalidate();
    }

    if (pulseLightRef.current) {
      const base = mode === 'sos' ? 3.2 : mode === 'fall' ? 2.4 : 1.1;
      const pulse = reducedMotion ? 1 : 0.75 + 0.25 * Math.sin(t * (mode === 'sos' ? 7.5 : 2.2));
      pulseLightRef.current.intensity = base * pulse;
    }
  });

  const accentHex =
    mode === 'sos' ? '#df6657' : mode === 'fall' ? '#dfa345' : '#366f68';

  return (
    <>
      <pointLight
        ref={pulseLightRef}
        position={[0.7, -0.4, 2.2]}
        color={accentHex}
        distance={6}
        intensity={1.4}
      />
      {scanData && normalized && (
        <group ref={rootRef} scale={normalized.scale}>
          <mesh geometry={scanData.geometry} position={normalized.offset}>
            <meshStandardMaterial
              map={scanData.texture}
              roughness={0.48}
              metalness={0.12}
            />
          </mesh>
        </group>
      )}
    </>
  );
}

/**
 * Hero CareLink Wearable 3D view rendered through the single shared `<Canvas>` `<View>` portal.
 * Exposes imperative zoom & orbit controls to CareLinkThreeProvider without recreating the canvas.
 */
export function HeroPendantView({
  mode,
  bpm = 74,
  spo2 = 98,
  className = '',
}: HeroPendantViewProps) {
  const { webglReady, reducedMotion, registerHeroHandlers, register3DView } = useThreeBridge();

  useEffect(() => register3DView(), [register3DView]);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const [glbReady, setGlbReady] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanError, setScanError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    return subscribeScanProgress(({ progress, error }) => {
      setScanProgress(progress);
      setScanError(error);
    });
  }, []);
  const [cameraPose, setCameraPose] = useState<HeroCameraPose>({
    distance: 4.1,
    azimuth: 0,
    revision: 0,
  });

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '220px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    registerHeroHandlers({
      zoomIn: () =>
        setCameraPose((prev) => ({
          ...prev,
          distance: 2.75,
          revision: prev.revision + 1,
        })),
      zoomOut: () =>
        setCameraPose((prev) => ({
          distance: 4.1,
          azimuth: 0,
          revision: prev.revision + 1,
        })),
      orbitRotate: (azimuthOffsetRad: number) =>
        setCameraPose((prev) => ({
          ...prev,
          azimuth: prev.azimuth + azimuthOffsetRad,
          revision: prev.revision + 1,
        })),
    });

    return () => registerHeroHandlers(null);
  }, [registerHeroHandlers]);

  return (
    <div ref={hostRef} className={`relative w-full h-full overflow-hidden rounded-[26px] ${className}`}>
      {/* Instant lightweight SVG placeholder (stays visible in High Contrast or before GLB stream finishes) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 flex items-center justify-center pointer-events-none ${
          webglReady && glbReady ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <CareLinkFallbackSvg
          mode={mode}
          bpm={bpm}
          spo2={spo2}
          label={webglReady ? 'Loading 3D Pendant Mesh...' : 'Accessible High-Contrast Twin'}
        />
      </div>

      {/* Real download & parse progress indicator */}
      <ModelLoadingOverlay
        progress={scanProgress}
        active={webglReady && !glbReady && !scanError}
        label="Loading 3D Pendant Mesh"
        error={scanError}
        onRetry={() => {
          resetScanLoader();
          setGlbReady(false);
          setRetryToken((n) => n + 1);
          void getOrLoadCareLinkScan();
        }}
      />

      {/* Shared Single-Context 3D Portal Viewport (pauses WebGL work when scrolled off-screen) */}
      {webglReady && (
        <View
          visible={inView}
          frames={inView ? Infinity : 1}
          className="w-full h-full relative cursor-grab active:cursor-grabbing"
        >
          <PerspectiveCamera makeDefault position={[0, 0, 4.1]} fov={34} />
          <HeroCameraController pose={cameraPose} />
          <ambientLight intensity={0.9} color="#f5f7f4" />
          <directionalLight position={[3, 4.5, 4]} intensity={1.7} color="#ffffff" />
          <directionalLight position={[-3, 1.5, -3]} intensity={0.8} color="#9ad0c6" />
          <Environment resolution={32} frames={1}>
            <Lightformer intensity={2.2} position={[0, 4, 3]} scale={[6, 2, 1]} color="#ffffff" />
            <Lightformer intensity={1.5} position={[-4, 1, 2]} scale={[3, 4, 1]} color="#c7dfd5" />
            <Lightformer intensity={1.2} position={[4, -2, -2]} scale={[3, 4, 1]} color="#f5e4dc" />
          </Environment>

          <Suspense fallback={null}>
            <HeroPendantMesh
              mode={mode}
              reducedMotion={reducedMotion}
              onLoaded={() => setGlbReady(true)}
            />
          </Suspense>

          <OrbitControls
            makeDefault
            enableZoom={false}
            enablePan={false}
            enableDamping
            dampingFactor={0.07}
            minPolarAngle={Math.PI * 0.25}
            maxPolarAngle={Math.PI * 0.78}
          />
        </View>
      )}
    </div>
  );
}
