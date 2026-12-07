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
  useGLTF,
} from '@react-three/drei';
import {
  Layers,
  Eye,
  ShieldAlert,
  RotateCcw,
  Cpu,
  BatteryCharging,
  Volume2,
  Activity,
  Monitor,
  Box,
  Sparkles,
} from 'lucide-react';
import { useThreeBridge } from './CareLinkThreeProvider';
import { CareLinkFallbackSvg } from './CareLinkFallbackSvg';

export type ExplorerStage = 'wearable' | 'device' | 'parts';
export type CameraAnglePreset = 'front' | 'side' | 'back' | 'top';

interface ComponentSpec {
  id: string;
  label: string;
  sublabel: string;
  layer: 'outside' | 'inside';
  summary: string;
  specs: string;
}

const COMPONENT_CATALOG: ComponentSpec[] = [
  {
    id: 'front_shell',
    label: 'Front Shell',
    sublabel: 'Chamfered outer chassis & lanyard anchor',
    layer: 'outside',
    summary: 'Protective matte-white housing with molded strap bridge and front OLED window.',
    specs: 'ABS / PETG Prototype Shell · Rounded edges',
  },
  {
    id: 'clear_cover',
    label: 'Clear OLED Shield',
    sublabel: 'Optical viewport lens',
    layer: 'outside',
    summary: 'Transparent acrylic lens guarding the 0.96-inch monochrome OLED telemetry strip.',
    specs: 'Optical Clear PMMA · Scratch-resistant bevel',
  },
  {
    id: 'oled',
    label: '0.96" OLED Display',
    sublabel: 'SSD1306 I2C status readout',
    layer: 'outside',
    summary: 'Displays instant SOS confirmation, fall-verification countdown, Wi-Fi state, and battery.',
    specs: '128x64 I2C OLED (SDA GPIO21 / SCL GPIO22)',
  },
  {
    id: 'sos',
    label: 'Tactile SOS Button',
    sublabel: 'Direct physical emergency trigger',
    layer: 'outside',
    summary: 'Oversized thumb-indexed dome switch for instant manual SOS even without a phone nearby.',
    specs: 'GPIO25 Active-LOW · Hardware Debounce + 250ms Hold',
  },
  {
    id: 'esp32',
    label: 'ESP32-WROOM-32D MCU',
    sublabel: 'Direct Wi-Fi TLS + BLE Dual-Core Controller',
    layer: 'inside',
    summary: 'Establishes direct HTTPS REST sessions with MediSync Backend using per-device Bearer credentials.',
    specs: '240 MHz Dual-Core · Wi-Fi 802.11n + BLE · TLS Client',
  },
  {
    id: 'max',
    label: 'MAX30102 PPG Sensor',
    sublabel: 'Pulse & SpO2 optical breakout',
    layer: 'inside',
    summary: 'Reads reflected red/IR pulse waveform during intentional finger placement; flags prototype accuracy cleanly.',
    specs: 'I2C Optical PPG · Sampled every 30s / SOS burst',
  },
  {
    id: 'mpu',
    label: 'MPU6050 6-Axis IMU',
    sublabel: 'Free-fall + impact fall detector',
    layer: 'inside',
    summary: 'Detects sudden free-fall and impact spikes; starts a local 10s cancellation countdown before alerting.',
    specs: 'I2C 3-Axis Accel + 3-Axis Gyro · Free-fall <0.45g',
  },
  {
    id: 'speaker',
    label: '85dB Piezo Buzzer',
    sublabel: 'Non-blocking local alert siren',
    layer: 'inside',
    summary: 'Provides loud nearby acoustic alert during SOS, countdown warnings, or admin remote locate ping.',
    specs: 'GPIO26 PWM Non-blocking Tone Generator',
  },
  {
    id: 'battery',
    label: '3.7V 320mAh Li-Po',
    sublabel: 'Compact rechargeable cell',
    layer: 'inside',
    summary: 'Sized strictly to the internal cavity CAD geometry; supports extended standby with deep-sleep tuning.',
    specs: '3.7V 320mAh Li-Po Cell + NTC Protection',
  },
  {
    id: 'usbc',
    label: 'USB-C Charge Board',
    sublabel: 'TP4056 / USB-C regulation',
    layer: 'inside',
    summary: 'Recharges the 3.7V 320mAh Li-Po cell cleanly through the bottom port with charge status feedback.',
    specs: '5V USB-C Input · Constant-Current Li-Po Charger',
  },
  {
    id: 'rear_shell',
    label: 'Rear Matte Casing',
    sublabel: 'Sealed back housing',
    layer: 'outside',
    summary: 'Clamps internal electronics cleanly and presents flat skin-safe wear geometry.',
    specs: 'Snap/Screw Fit Matte Enclosure',
  },
];

interface HotspotDef {
  id: string;
  label: string;
  leftPct: number;
  topPct: number;
}

const FRONT_HOTSPOTS: HotspotDef[] = [
  { id: 'front_shell', label: 'Strap Loop & Shell', leftPct: 50, topPct: 16 },
  { id: 'oled', label: '0.96" OLED', leftPct: 58, topPct: 33 },
  { id: 'sos', label: 'SOS Button', leftPct: 50, topPct: 67 },
  { id: 'speaker', label: '85dB Buzzer', leftPct: 32, topPct: 51 },
];

interface ExplodedPartSpec {
  key: string;
  url: string;
  assembled: [number, number, number];
  exploded: [number, number, number];
  rotation?: [number, number, number];
  selectionIds: string[];
  transparent?: boolean;
}

const EXPLODED_PARTS: ExplodedPartSpec[] = [
  {
    key: 'front_shell',
    url: '/models/casing_front_white.glb',
    assembled: [0, 0, 0.055],
    exploded: [0, 0, 1.35],
    selectionIds: ['front_shell', 'loop'],
  },
  {
    key: 'clear_cover',
    url: '/models/casing_clear.glb',
    assembled: [0, 0, 0.035],
    exploded: [0, 0, 0.95],
    selectionIds: ['clear_cover'],
    transparent: true,
  },
  {
    key: 'oled',
    url: '/models/oled_display.glb',
    assembled: [0, 0.18, 0.02],
    exploded: [0, 0.22, 0.62],
    selectionIds: ['oled'],
  },
  {
    key: 'sos',
    url: '/models/CareLink_SOS_Button.glb',
    assembled: [0, -0.42, 0.025],
    exploded: [0, -0.46, 0.68],
    selectionIds: ['sos'],
  },
  {
    key: 'esp32_max',
    url: '/models/CareLink_ESP32_MAX30102_Assembly.glb',
    assembled: [0, 0.06, -0.025],
    exploded: [0, 0.06, 0.12],
    selectionIds: ['esp32', 'max'],
  },
  {
    key: 'mpu',
    url: '/models/CareLink_MPU6050_Breakout.glb',
    assembled: [0.2, 0.24, -0.01],
    exploded: [0.58, 0.44, -0.14],
    selectionIds: ['mpu'],
  },
  {
    key: 'speaker',
    url: '/models/CareLink_Buzzer.glb',
    assembled: [-0.22, 0.14, -0.01],
    exploded: [-0.58, 0.44, -0.14],
    selectionIds: ['speaker'],
  },
  {
    key: 'battery',
    url: '/models/CareLink_LiPo_Battery_3V7_320mAh.glb',
    assembled: [0, -0.04, -0.035],
    exploded: [0, -0.08, -0.55],
    selectionIds: ['battery'],
  },
  {
    key: 'usbc',
    url: '/models/usb_c_board.glb',
    assembled: [0, -0.64, -0.015],
    exploded: [0, -0.88, -0.72],
    selectionIds: ['usbc'],
  },
  {
    key: 'rear_shell',
    url: '/models/casing_back_white.glb',
    assembled: [0, 0, -0.055],
    exploded: [0, 0, -1.25],
    rotation: [0, Math.PI, 0],
    selectionIds: ['rear_shell'],
  },
];

//Exact CareLink binary scan geometry parser (/models/carelink-shell.bin + texture)
const SCAN_VERT_COUNT = 206179;
const SCAN_INDEX_COUNT = 1030314;

interface ScanAssetData {
  geometry: THREE.BufferGeometry;
  texture: THREE.Texture | null;
}

let cachedScanPromise: Promise<ScanAssetData | null> | null = null;

function getOrLoadCareLinkScan(): Promise<ScanAssetData | null> {
  if (cachedScanPromise) return cachedScanPromise;

  cachedScanPromise = (async () => {
    try {
      const res = await fetch('/models/carelink-shell.bin');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = await res.arrayBuffer();

      const indices = new Uint32Array(buf, 0, SCAN_INDEX_COUNT);
      const posRaw = new Int16Array(buf, 4121256, SCAN_VERT_COUNT * 3);
      const uvRaw = new Uint16Array(buf, 5358330, SCAN_VERT_COUNT * 2);
      const normRaw = new Int8Array(buf, 6183046, SCAN_VERT_COUNT * 3);

      const pos = new Float32Array(SCAN_VERT_COUNT * 3);
      const uv = new Float32Array(SCAN_VERT_COUNT * 2);
      const norm = new Float32Array(SCAN_VERT_COUNT * 3);

      for (let i = 0; i < posRaw.length; i++) pos[i] = (posRaw[i] / 32767) * 0.96;
      for (let i = 0; i < uvRaw.length; i++) uv[i] = uvRaw[i] / 65535;
      for (let i = 0; i < normRaw.length; i++) norm[i] = normRaw[i] / 127;

      const geo = new THREE.BufferGeometry();
      geo.setIndex(new THREE.BufferAttribute(indices, 1));
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
      geo.computeBoundingSphere();

      const texture = await new Promise<THREE.Texture | null>((resolve) => {
        const texLoader = new THREE.TextureLoader();
        texLoader.load(
          '/models/carelink-texture.jpg',
          (tex) => {
            tex.flipY = false;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.needsUpdate = true;
            resolve(tex);
          },
          undefined,
          () => resolve(null)
        );
      });

      return { geometry: geo, texture };
    } catch (err) {
      console.warn('[CareLink 3D] Binary scan load fallback:', err);
      cachedScanPromise = null;
      return null;
    }
  })();

  return cachedScanPromise;
}

function ScannedWearablePendant({
  stage,
  wireframe,
  autoRotate,
  reducedMotion,
  onReady,
}: {
  stage: 'wearable' | 'device';
  wireframe: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  onReady: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [scanData, setScanData] = useState<ScanAssetData | null>(null);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  // 36-particle lanyard Verlet chain (Saptarshi's CareLink Wearable stage)
  const cordPoints = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 35) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.sin(a) * 0.24, 1.05 + Math.cos(a) * 0.65, -0.05));
    }
    return new THREE.CatmullRomCurve3(pts, true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getOrLoadCareLinkScan().then((asset) => {
      if (!cancelled && asset) {
        setScanData(asset);
        onReadyRef.current();
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    if (stage === 'wearable' && !reducedMotion) {
      const t = state.clock.elapsedTime;
      groupRef.current.rotation.z = Math.sin(t * 0.9) * 0.045;
      groupRef.current.rotation.y = Math.sin(t * 0.45) * 0.22;
    } else if (stage === 'device' && autoRotate && !reducedMotion) {
      groupRef.current.rotation.y += delta * 0.4;
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, 0.1);
    } else {
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, 0.12);
    }
  });

  if (!scanData) return null;

  return (
    <group ref={groupRef} position={[0, stage === 'wearable' ? -0.35 : 0, 0]}>
      {stage === 'wearable' && (
        <mesh position={[0, 0.28, 0]}>
          <tubeGeometry args={[cordPoints, 48, 0.024, 10, true]} />
          <meshStandardMaterial color="#234849" roughness={0.68} metalness={0.05} />
        </mesh>
      )}
      <mesh geometry={scanData.geometry}>
        <meshStandardMaterial
          map={wireframe ? null : scanData.texture}
          color={wireframe ? '#366f68' : '#ffffff'}
          wireframe={wireframe}
          roughness={0.35}
          metalness={0.05}
        />
      </mesh>
    </group>
  );
}

function ExplodedPartMesh({
  spec,
  explodeFactor,
  selectedId,
  wireframe,
  onSelect,
}: {
  spec: ExplodedPartSpec;
  explodeFactor: number;
  selectedId: string;
  wireframe: boolean;
  onSelect: (id: string) => void;
}) {
  const gltf = useGLTF(spec.url);
  const meshGroupRef = useRef<THREE.Group>(null);
  const currentPos = useRef(new THREE.Vector3(...spec.assembled));
  const targetPos = useMemo(() => new THREE.Vector3(), []);

  const isSelected = spec.selectionIds.includes(selectedId);

  const preparedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh && m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const clonedMats = mats.map((mat) => {
          const next = mat.clone();
          if (spec.transparent && next instanceof THREE.MeshStandardMaterial) {
            next.transparent = true;
            next.opacity = 0.38;
            next.roughness = 0.15;
          }
          return next;
        });
        m.material = clonedMats.length === 1 ? clonedMats[0] : clonedMats;
      }
    });
    return clone;
  }, [gltf.scene, spec.transparent]);

  useEffect(() => {
    preparedScene.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh && m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          if (mat instanceof THREE.MeshStandardMaterial) {
            mat.wireframe = wireframe;
            mat.emissive.set(isSelected ? '#366f68' : '#000000');
            mat.emissiveIntensity = isSelected ? 0.25 : 0;
          }
        });
      }
    });
  }, [preparedScene, wireframe, isSelected]);

  useEffect(() => {
    return () => {
      preparedScene.traverse((child) => {
        const m = child as THREE.Mesh;
        if (m.isMesh && m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material.dispose?.();
        }
      });
    };
  }, [preparedScene]);

  useFrame((_, delta) => {
    if (!meshGroupRef.current) return;
    targetPos.set(
      THREE.MathUtils.lerp(spec.assembled[0], spec.exploded[0], explodeFactor),
      THREE.MathUtils.lerp(spec.assembled[1], spec.exploded[1], explodeFactor),
      THREE.MathUtils.lerp(spec.assembled[2], spec.exploded[2], explodeFactor)
    );
    const step = 1 - Math.exp(-8 * delta);
    currentPos.current.lerp(targetPos, step);
    meshGroupRef.current.position.copy(currentPos.current);
  });

  return (
    <group
      ref={meshGroupRef}
      rotation={spec.rotation || [0, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(spec.selectionIds[0]);
      }}
    >
      <primitive object={preparedScene} scale={22} />
    </group>
  );
}

/**
 * Strictly lazy-mounted ONLY when user enters Exploded Hardware (`parts`) stage.
 * Prevents loading the ~22 MB of CAD GLB files during Landing Page startup!
 */
function PartsExplodedGroup({
  explodeFactor,
  selectedId,
  wireframe,
  autoRotate,
  reducedMotion,
  onSelect,
  onLoaded,
}: {
  explodeFactor: number;
  selectedId: string;
  wireframe: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
  onLoaded: () => void;
}) {
  const containerRef = useRef<THREE.Group>(null);
  const onLoadedRef = useRef(onLoaded);
  const [mountedCount, setMountedCount] = useState(1);

  useEffect(() => {
    onLoadedRef.current = onLoaded;
  }, [onLoaded]);

  useEffect(() => {
    onLoadedRef.current();
    // Stagger CAD GLBs 1-by-1 across idle ticks so heavy GLTF parsing never freezes audio/UI
    if (mountedCount >= EXPLODED_PARTS.length) return;
    const t = window.setTimeout(() => {
      setMountedCount((prev) => Math.min(EXPLODED_PARTS.length, prev + 1));
    }, 75);
    return () => window.clearTimeout(t);
  }, [mountedCount]);

  useFrame((_, delta) => {
    if (containerRef.current && autoRotate && !reducedMotion) {
      containerRef.current.rotation.y += delta * 0.25;
    }
  });

  return (
    <group ref={containerRef}>
      {EXPLODED_PARTS.slice(0, mountedCount).map((part) => (
        <Suspense key={part.key} fallback={null}>
          <ExplodedPartMesh
            spec={part}
            explodeFactor={explodeFactor}
            selectedId={selectedId}
            wireframe={wireframe}
            onSelect={onSelect}
          />
        </Suspense>
      ))}
    </group>
  );
}

const PART_CAMERA_VECTORS: Record<string, [number, number, number]> = {
  front_shell: [0.35, 0.25, 2.7],
  clear_cover: [0.3, 0.3, 2.4],
  oled: [0.22, 0.38, 2.15],
  sos: [0.25, -0.45, 2.15],
  esp32: [0.42, 0.14, 1.95],
  max: [0.55, 0.1, 1.9],
  mpu: [1.05, 0.62, 1.9],
  speaker: [-1.05, 0.62, 1.9],
  battery: [0.85, -0.1, -1.95],
  usbc: [0.65, -0.95, -2.0],
  rear_shell: [0.2, 0.15, -2.6],
};

interface ExplorerCameraCommand {
  distanceScale: number;
  azimuthDelta: number;
  focusedPartId: string | null;
  revision: number;
}

function CameraPresetController({
  preset,
  stage,
  command,
}: {
  preset: CameraAnglePreset;
  stage: ExplorerStage;
  command: ExplorerCameraCommand;
}) {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3(0, 0, 4.1));
  const activeTweenRef = useRef(false);

  useEffect(() => {
    const base = new THREE.Vector3(0, 0, 4.1);
    if (stage === 'parts') {
      const partVec = command.focusedPartId
        ? PART_CAMERA_VECTORS[command.focusedPartId]
        : undefined;
      if (partVec && command.distanceScale < 0.85) {
        base.set(partVec[0], partVec[1], partVec[2]);
      } else {
        base.set(
          2.3 * command.distanceScale,
          0.7 * command.distanceScale,
          3.6 * command.distanceScale
        );
      }
    } else if (preset === 'side') {
      base.set(4.1 * command.distanceScale, 0.2, 0.1);
    } else if (preset === 'back') {
      base.set(0, 0.15, -4.1 * command.distanceScale);
    } else if (preset === 'top') {
      base.set(0, 4.0 * command.distanceScale, 0.6);
    } else {
      base.set(0, 0, 4.1 * command.distanceScale);
    }

    if (Math.abs(command.azimuthDelta) > 0.001) {
      base.applyAxisAngle(new THREE.Vector3(0, 1, 0), command.azimuthDelta);
    }

    targetRef.current.copy(base);
    activeTweenRef.current = true;
  }, [preset, stage, command]);

  useFrame((_, delta) => {
    if (!activeTweenRef.current) return;
    camera.position.lerp(targetRef.current, 1 - Math.exp(-5.2 * delta));
    camera.lookAt(0, 0, 0);
    if (camera.position.distanceTo(targetRef.current) <= 0.025) {
      activeTweenRef.current = false;
    }
  });

  return null;
}

export function PendantExplorer3D() {
  const { webglReady, reducedMotion, registerExplorerHandlers } = useThreeBridge();
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const [stage, setStage] = useState<ExplorerStage>('wearable');
  const [anglePreset, setAnglePreset] = useState<CameraAnglePreset>('front');
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [explodeFactor, setExplodeFactor] = useState(0.75);
  const [selectedId, setSelectedId] = useState<string>('esp32');
  const [scanLoaded, setScanLoaded] = useState(false);
  const [partsLoadedOnce, setPartsLoadedOnce] = useState(false);
  const [cameraCommand, setCameraCommand] = useState<ExplorerCameraCommand>({
    distanceScale: 1,
    azimuthDelta: 0,
    focusedPartId: null,
    revision: 0,
  });

  useEffect(() => {
    const el = stageHostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '240px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    registerExplorerHandlers({
      zoomIn: () =>
        setCameraCommand((prev) => ({
          ...prev,
          distanceScale: 0.65,
          revision: prev.revision + 1,
        })),
      zoomOut: () =>
        setCameraCommand((prev) => ({
          distanceScale: 1,
          azimuthDelta: 0,
          focusedPartId: null,
          revision: prev.revision + 1,
        })),
      orbitRotate: (azimuthOffsetRad: number) =>
        setCameraCommand((prev) => ({
          ...prev,
          azimuthDelta: prev.azimuthDelta + azimuthOffsetRad,
          revision: prev.revision + 1,
        })),
      triggerExplodedView: (factor = 0.85) => {
        setStage('parts');
        setExplodeFactor(factor);
        setCameraCommand((prev) => ({
          ...prev,
          distanceScale: 0.92,
          focusedPartId: null,
          revision: prev.revision + 1,
        }));
      },
      setExplorerStage: (nextStage: ExplorerStage) => {
        setStage(nextStage);
        if (nextStage === 'device') {
          setAnglePreset('front');
        }
      },
      focusPart: (partId: string) => {
        setStage('parts');
        setExplodeFactor(0.9);
        setSelectedId(partId);
        setCameraCommand((prev) => ({
          ...prev,
          distanceScale: 0.64,
          azimuthDelta: 0,
          focusedPartId: partId,
          revision: prev.revision + 1,
        }));
      },
    });

    return () => registerExplorerHandlers(null);
  }, [registerExplorerHandlers]);

  const selectedSpec = useMemo(
    () => COMPONENT_CATALOG.find((c) => c.id === selectedId) || COMPONENT_CATALOG[0],
    [selectedId]
  );

  const outsideSpecs = useMemo(() => COMPONENT_CATALOG.filter((c) => c.layer === 'outside'), []);
  const insideSpecs = useMemo(() => COMPONENT_CATALOG.filter((c) => c.layer === 'inside'), []);

  const iconForSpec = (id: string) => {
    if (id === 'sos') return <ShieldAlert className="w-4 h-4 text-[#df6657]" />;
    if (id === 'oled') return <Monitor className="w-4 h-4 text-[#366f68]" />;
    if (id === 'battery') return <BatteryCharging className="w-4 h-4 text-[#164e3e]" />;
    if (id === 'speaker') return <Volume2 className="w-4 h-4 text-[#df6657]" />;
    if (id === 'max' || id === 'mpu') return <Activity className="w-4 h-4 text-[#366f68]" />;
    if (id === 'esp32' || id === 'usbc') return <Cpu className="w-4 h-4 text-[#17383a]" />;
    return <Box className="w-4 h-4 text-[#536b60]" />;
  };

  return (
    <div
      data-demo-target="cad-explorer"
      className="bg-white rounded-[26px] border border-[#dbe3dd] shadow-lg overflow-hidden"
    >
      {/* Top Stage Header Bar */}
      <div className="px-4 sm:px-6 py-4 bg-[#fafbf8] border-b border-[#dbe3dd] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#eaf1e9] text-[#164e3e] border border-[#b5d9ca]">
              <Sparkles className="w-3 h-3 text-[#366f68]" />
              Interactive 3D CAD · Saptarshi Adhikari
            </span>
            <span className="text-[11px] font-mono text-[#536b60] hidden sm:inline">
              Prototype Scan &amp; Illustrative BOM (Non-Diagnostic)
            </span>
          </div>
          <h3 className="font-hero text-2xl sm:text-3xl text-[#17383a] mt-1">
            Explore CareLink Inside &amp; Out
          </h3>
        </div>

        {/* 3 Stage Switcher */}
        <div
          role="tablist"
          aria-label="CareLink 3D Viewer Stage"
          className="inline-flex p-1 rounded-full bg-[#edf2ed] border border-[#dbe3dd] gap-1"
        >
          <button
            role="tab"
            data-demo-target="cad-tab-wearable"
            aria-selected={stage === 'wearable'}
            onClick={() => setStage('wearable')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              stage === 'wearable'
                ? 'bg-[#17383a] text-[#f2eee4] shadow-sm'
                : 'text-[#536b60] hover:text-[#17383a]'
            }`}
          >
            1. Wearable Lanyard
          </button>
          <button
            role="tab"
            data-demo-target="cad-tab-device"
            aria-selected={stage === 'device'}
            onClick={() => {
              setStage('device');
              setAnglePreset('front');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              stage === 'device'
                ? 'bg-[#17383a] text-[#f2eee4] shadow-sm'
                : 'text-[#536b60] hover:text-[#17383a]'
            }`}
          >
            2. Inspect Exterior
          </button>
          <button
            role="tab"
            data-demo-target="cad-tab-parts"
            aria-selected={stage === 'parts'}
            onClick={() => setStage('parts')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              stage === 'parts'
                ? 'bg-[#366f68] text-white shadow-sm'
                : 'text-[#536b60] hover:text-[#17383a]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            3. Exploded Parts (10 CAD GLBs)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: 3D Interactive Stage */}
        <div
          ref={stageHostRef}
          className="lg:col-span-7 relative min-h-[380px] sm:min-h-[460px] bg-gradient-to-br from-[#f5f7f4] via-[#edf2ed] to-[#e4ede7] border-b lg:border-b-0 lg:border-r border-[#dbe3dd]"
        >
          {/* SVG Fallback before mesh streams or in High Contrast */}
          <div
            className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-500 ${
              webglReady && (stage === 'parts' ? partsLoadedOnce : scanLoaded)
                ? 'opacity-0'
                : 'opacity-100'
            }`}
          >
            <CareLinkFallbackSvg
              mode="standby"
              label={
                stage === 'parts'
                  ? 'Streaming 10 Exploded CAD Models on demand...'
                  : webglReady
                  ? 'Loading Prototype 3D Scan...'
                  : 'Accessible Hardware Schematic'
              }
            />
          </div>

          {/* Interactive Hotspots (only in Front Device view for accessible DOM clicks too) */}
          {stage === 'device' && anglePreset === 'front' && (
            <div className="absolute inset-0 pointer-events-none z-20">
              {FRONT_HOTSPOTS.map((hs) => (
                <button
                  key={hs.id}
                  type="button"
                  onClick={() => setSelectedId(hs.id)}
                  style={{ left: `${hs.leftPct}%`, top: `${hs.topPct}%` }}
                  className={`pointer-events-auto -translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1 rounded-full text-[11px] font-bold border shadow-sm transition-all cursor-pointer flex items-center gap-1 ${
                    selectedId === hs.id
                      ? 'bg-[#df6657] text-white border-[#9b2c1f] scale-105'
                      : 'bg-white/95 text-[#17383a] border-[#bacbc1] hover:border-[#366f68]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {hs.label}
                </button>
              ))}
            </div>
          )}

          {/* Top Left Camera & Material Controls */}
          <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto inline-flex items-center gap-1 bg-white/95 px-2 py-1 rounded-full border border-[#dbe3dd] shadow-xs">
              {(['front', 'side', 'back', 'top'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    if (stage === 'wearable') setStage('device');
                    setAnglePreset(preset);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize transition-all cursor-pointer ${
                    anglePreset === preset && stage !== 'wearable'
                      ? 'bg-[#17383a] text-[#f2eee4]'
                      : 'text-[#536b60] hover:text-[#17383a]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="pointer-events-auto inline-flex items-center gap-1.5 bg-white/95 px-2 py-1 rounded-full border border-[#dbe3dd] shadow-xs">
              <button
                type="button"
                data-demo-target="cad-wireframe-btn"
                onClick={() => setWireframe((w) => !w)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                  wireframe ? 'bg-[#366f68] text-white' : 'text-[#536b60] hover:text-[#17383a]'
                }`}
              >
                <Eye className="w-3 h-3" />
                Wireframe
              </button>
              <button
                type="button"
                data-demo-target="cad-auto-btn"
                onClick={() => setAutoRotate((r) => !r)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                  autoRotate ? 'bg-[#17383a] text-white' : 'text-[#536b60] hover:text-[#17383a]'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                Auto
              </button>
            </div>
          </div>

          {/* Bottom Explode Slider when in Parts Mode */}
          {stage === 'parts' && (
            <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center gap-3 bg-white/95 px-4 py-2.5 rounded-2xl border border-[#dbe3dd] shadow-sm">
              <span className="text-xs font-bold text-[#17383a] whitespace-nowrap">
                Explode View
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(explodeFactor * 100)}
                onChange={(e) => setExplodeFactor(Number(e.target.value) / 100)}
                aria-label="Exploded view separation percentage"
                className="flex-1 accent-[#366f68] cursor-pointer"
              />
              <span className="font-mono text-xs font-bold text-[#366f68] w-10 text-right tnum">
                {Math.round(explodeFactor * 100)}%
              </span>
            </div>
          )}

          {/* Shared Canvas Portal View (pauses off-screen when user is in upper sections) */}
          {webglReady && (
            <View
              visible={inView}
              frames={inView ? Infinity : 1}
              className="w-full h-[380px] sm:h-[460px] relative cursor-grab active:cursor-grabbing"
            >
              <PerspectiveCamera makeDefault position={[0, 0, 4.1]} fov={35} />
              <CameraPresetController
                preset={anglePreset}
                stage={stage}
                command={cameraCommand}
              />

              <ambientLight intensity={0.9} color="#f5f7f4" />
              <directionalLight position={[3.2, 4.5, 4]} intensity={1.75} />
              <directionalLight position={[-3.5, 1.5, -3]} intensity={0.85} color="#c7dfd5" />
              <Environment resolution={32} frames={1}>
                <Lightformer intensity={2} position={[0, 5, 2]} scale={[6, 2, 1]} color="#ffffff" />
                <Lightformer intensity={1.4} position={[-4, 1, 2]} scale={[3, 4, 1]} color="#c7dfd5" />
              </Environment>

              {stage === 'parts' ? (
                <Suspense fallback={null}>
                  <PartsExplodedGroup
                    explodeFactor={explodeFactor}
                    selectedId={selectedId}
                    wireframe={wireframe}
                    autoRotate={autoRotate}
                    reducedMotion={reducedMotion}
                    onSelect={setSelectedId}
                    onLoaded={() => setPartsLoadedOnce(true)}
                  />
                </Suspense>
              ) : (
                <ScannedWearablePendant
                  stage={stage}
                  wireframe={wireframe}
                  autoRotate={autoRotate}
                  reducedMotion={reducedMotion}
                  onReady={() => setScanLoaded(true)}
                />
              )}

              <OrbitControls
                makeDefault
                enableZoom={false}
                enablePan={false}
                enableDamping
                dampingFactor={0.07}
              />
            </View>
          )}
        </div>

        {/* Right: Selected Component Details & 11-Part Hardware Selector */}
        <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-5 bg-[#fafbf8]">
          {/* Active Component Detail Card */}
          <div
            data-demo-target="cad-detail-card"
            className="p-4 sm:p-5 rounded-2xl bg-white border border-[#dbe3dd] shadow-xs space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#eaf1e9] border border-[#c7dfd5] flex items-center justify-center shrink-0">
                  {iconForSpec(selectedSpec.id)}
                </div>
                <div>
                  <h4 className="font-display font-bold text-base text-[#17383a] leading-tight">
                    {selectedSpec.label}
                  </h4>
                  <p className="text-[11px] font-medium text-[#536b60]">{selectedSpec.sublabel}</p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                  selectedSpec.layer === 'inside'
                    ? 'bg-[#e5f1ec] text-[#164e3e] border border-[#b5d9ca]'
                    : 'bg-[#edf2ed] text-[#536b60] border border-[#dbe3dd]'
                }`}
              >
                {selectedSpec.layer}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#17383a]/90 leading-relaxed">
              {selectedSpec.summary}
            </p>
            <div className="pt-2 border-t border-[#edf2ed] text-[11px] font-mono text-[#366f68] font-semibold">
              {selectedSpec.specs}
            </div>
          </div>

          {/* 11-Component Interactive Selector */}
          <div className="space-y-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#536b60] block mb-1.5">
                Outer Shell &amp; Interface
              </span>
              <div className="flex flex-wrap gap-1.5">
                {outsideSpecs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-demo-target={`cad-part-${item.id}`}
                    onClick={() => {
                      setSelectedId(item.id);
                      if (stage === 'wearable') setStage('parts');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                      selectedId === item.id
                        ? 'bg-[#17383a] text-[#f2eee4] border-[#17383a]'
                        : 'bg-white text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#536b60] block mb-1.5">
                Internal Electronics (Launches Exploded View)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {insideSpecs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-demo-target={`cad-part-${item.id}`}
                    onClick={() => {
                      setSelectedId(item.id);
                      setStage('parts');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                      selectedId === item.id
                        ? 'bg-[#366f68] text-white border-[#366f68]'
                        : 'bg-white text-[#17383a] border-[#dbe3dd] hover:border-[#366f68]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Truthful BOM Footnote */}
          <div className="text-[11px] text-[#536b60] bg-[#edf2ed] px-3.5 py-2.5 rounded-xl border border-[#dbe3dd] leading-relaxed">
            <strong>Direct Wi-Fi Architecture:</strong> ESP32-WROOM-32D connects directly to MediSync
            HTTPS API using per-device Bearer credentials (3.7V 320mAh Li-Po cell). No mandatory phone
            or external bridge required; BLE companion remains optional.
          </div>
        </div>
      </div>
    </div>
  );
}
