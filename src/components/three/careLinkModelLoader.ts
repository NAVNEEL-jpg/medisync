import * as THREE from 'three';

const SCAN_VERT_COUNT = 206179;
const SCAN_INDEX_COUNT = 1030314;

export interface CareLinkScanAsset {
  geometry: THREE.BufferGeometry;
  texture: THREE.Texture | null;
}

export interface ScanProgressState {
  progress: number;
  error: string | null;
}

type ProgressListener = (state: ScanProgressState) => void;

let cachedScanPromise: Promise<CareLinkScanAsset | null> | null = null;
let currentState: ScanProgressState = { progress: 0, error: null };
const listeners = new Set<ProgressListener>();

function emitProgress(next: ScanProgressState) {
  currentState = next;
  listeners.forEach((listener) => listener(next));
}

export function subscribeScanProgress(listener: ProgressListener): () => void {
  listeners.add(listener);
  listener(currentState);
  return () => {
    listeners.delete(listener);
  };
}

export function resetScanLoader(): void {
  cachedScanPromise = null;
  emitProgress({ progress: 0, error: null });
}

/**
 * Loads and caches the CareLink binary pendant scan (/models/carelink-shell.bin)
 * and its texture (/models/carelink-texture.jpg) so Hero, HardwarePod, and
 * PendantExplorer3D share a single parsed BufferGeometry and Texture instance.
 * Reports real download byte progress when Content-Length is available.
 */
export function getOrLoadCareLinkScan(): Promise<CareLinkScanAsset | null> {
  if (cachedScanPromise) return cachedScanPromise;

  emitProgress({ progress: 0, error: null });

  cachedScanPromise = (async () => {
    let geometry: THREE.BufferGeometry | null = null;
    let texture: THREE.Texture | null = null;

    try {
      const res = await fetch('/models/carelink-shell.bin');
      if (!res.ok) {
        throw new Error(`Failed to load CareLink scan: HTTP ${res.status}`);
      }

      const contentLength = Number(res.headers.get('content-length') || 0);
      let buf: ArrayBuffer;

      if (res.body && contentLength > 0) {
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let received = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            const pct = Math.min(85, Math.round((received / contentLength) * 85));
            emitProgress({ progress: pct, error: null });
          }
        }

        const merged = new Uint8Array(received);
        let offset = 0;
        for (const chunk of chunks) {
          merged.set(chunk, offset);
          offset += chunk.byteLength;
        }
        buf = merged.buffer;
      } else {
        buf = await res.arrayBuffer();
        emitProgress({ progress: 85, error: null });
      }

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

      geometry = new THREE.BufferGeometry();
      geometry.setIndex(new THREE.BufferAttribute(indices, 1));
      geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geometry.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();

      emitProgress({ progress: 90, error: null });

      texture = await new Promise<THREE.Texture | null>((resolve) => {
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

      emitProgress({ progress: 100, error: null });
      return { geometry, texture };
    } catch (err) {
      geometry?.dispose();
      texture?.dispose();
      const message = err instanceof Error ? err.message : 'Failed to load 3D scan';
      console.warn('[CareLink 3D] Binary scan load failed:', err);
      cachedScanPromise = null;
      emitProgress({ progress: 0, error: message });
      return null;
    }
  })();

  return cachedScanPromise;
}
