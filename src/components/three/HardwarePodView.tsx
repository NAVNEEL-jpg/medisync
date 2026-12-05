'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  Environment,
  Lightformer,
  OrbitControls,
  PerspectiveCamera,
  View,
  useGLTF,
} from '@react-three/drei';
import { useThreeBridge } from './CareLinkThreeProvider';
import { CareLinkFallbackSvg } from './CareLinkFallbackSvg';

export type PodStatus = 'ONLINE' | 'OFFLINE' | 'REVOKED' | 'SOS_TRIGGERED' | 'FALL_DETECTED';

interface HardwarePodViewProps {
  deviceId: string;
  status: PodStatus;
  batteryLevel?: number;
  bpm?: number;
  spo2?: number;
  isSimulated?: boolean;
  className?: string;
}

function PodMesh({
  status,
  reducedMotion,
  onReady,
}: {
  status: PodStatus;
  reducedMotion: boolean;
  onReady: () => void;
}) {
  const gltf = useGLTF('/models/carelink-emergency-pendant.glb');
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const normalized = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const scale = 2.0 / (size.y || 1);
    clone.position.copy(center).multiplyScalar(-1);
    return { object: clone, scale };
  }, [gltf.scene]);

  useEffect(() => {
    onReady();
    return () => {
      normalized.object.traverse((c) => {
        const m = c as THREE.Mesh;
        if (m.isMesh) m.geometry?.dispose?.();
      });
    };
  }, [normalized, onReady]);

  const accentHex =
    status === 'SOS_TRIGGERED' || status === 'REVOKED'
      ? '#df6657'
      : status === 'FALL_DETECTED'
      ? '#dfa345'
      : status === 'OFFLINE'
      ? '#7f9389'
      : '#366f68';

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y += delta * (status === 'SOS_TRIGGERED' ? 0.8 : 0.25);
      groupRef.current.position.y = Math.sin(t * 1.5) * 0.03;
    }
    if (ringRef.current && !reducedMotion) {
      const s = status === 'SOS_TRIGGERED' ? 1 + Math.sin(t * 6) * 0.08 : 1;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <>
      <pointLight
        position={[0.8, 0.3, 2.2]}
        color={accentHex}
        intensity={status === 'SOS_TRIGGERED' ? 3.0 : 1.3}
        distance={5}
      />
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]} position={[0, -1.05, 0]}>
        <ringGeometry args={[0.72, 0.84, 48]} />
        <meshBasicMaterial color={accentHex} transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      <group ref={groupRef} scale={normalized.scale}>
        <primitive object={normalized.object} />
      </group>
    </>
  );
}

/**
 * Compact Hardware Digital Twin used inside Patient Device Management,
 * Caregiver Monitoring Hub, and Admin Device Registry.
 * Shares the single `<Canvas>` context and reuses the Hero GLB cache cleanly.
 */
export function HardwarePodView({
  deviceId,
  status,
  batteryLevel = 84,
  bpm = 74,
  spo2 = 98,
  isSimulated = true,
  className = '',
}: HardwarePodViewProps) {
  const { webglReady, reducedMotion } = useThreeBridge();
  const [glbReady, setGlbReady] = useState(false);

  const svgMode =
    status === 'SOS_TRIGGERED'
      ? 'sos'
      : status === 'FALL_DETECTED'
      ? 'fall'
      : status === 'REVOKED'
      ? 'revoked'
      : status === 'OFFLINE'
      ? 'offline'
      : 'standby';

  return (
    <div
      className={`relative rounded-2xl border border-[#dbe3dd] bg-gradient-to-br from-[#f5f7f4] to-[#edf2ed] overflow-hidden ${className}`}
    >
      {/* Top Overlay Badges */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-1.5 pointer-events-none">
        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/95 text-[#17383a] border border-[#dbe3dd] shadow-xs truncate max-w-[150px]">
          {deviceId}
        </span>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
            isSimulated
              ? 'bg-[#fef3c7] text-[#92400e] border-[#fde68a]'
              : 'bg-[#e5f1ec] text-[#164e3e] border-[#b5d9ca]'
          }`}
        >
          {isSimulated ? 'Simulated Twin' : 'Live Telemetry'}
        </span>
      </div>

      {/* Bottom Status Pill */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-1.5 pointer-events-none">
        <span
          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
            status === 'SOS_TRIGGERED' || status === 'REVOKED'
              ? 'bg-[#fdf0ec] text-[#9b2c1f] border-[#f2b7ad]'
              : status === 'FALL_DETECTED'
              ? 'bg-[#fef3c7] text-[#92400e] border-[#fde68a]'
              : status === 'OFFLINE'
              ? 'bg-white text-[#536b60] border-[#dbe3dd]'
              : 'bg-[#e5f1ec] text-[#164e3e] border-[#b5d9ca]'
          }`}
        >
          {status}
        </span>
        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white/95 text-[#17383a] border border-[#dbe3dd]">
          {batteryLevel}% Bat
        </span>
      </div>

      {/* Instant SVG / High Contrast Twin */}
      <div
        className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-400 ${
          webglReady && glbReady ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <CareLinkFallbackSvg
          mode={svgMode}
          bpm={bpm}
          spo2={spo2}
          batteryLevel={batteryLevel}
          compact
        />
      </div>

      {/* Shared <View> Viewport */}
      {webglReady && (
        <View className="w-full h-full min-h-[210px] relative cursor-grab active:cursor-grabbing">
          <PerspectiveCamera makeDefault position={[0, 0, 4.0]} fov={34} />
          <ambientLight intensity={0.9} color="#f5f7f4" />
          <directionalLight position={[2.5, 4, 3]} intensity={1.6} />
          <Environment resolution={64} frames={1}>
            <Lightformer intensity={2} position={[0, 4, 2]} scale={[5, 2, 1]} color="#ffffff" />
          </Environment>
          <Suspense fallback={null}>
            <PodMesh
              status={status}
              reducedMotion={reducedMotion}
              onReady={() => setGlbReady(true)}
            />
          </Suspense>
          <OrbitControls
            makeDefault
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI * 0.25}
            maxPolarAngle={Math.PI * 0.78}
          />
        </View>
      )}
    </div>
  );
}
