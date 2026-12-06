'use client';

export type VoiceEngineMode = 'duo' | 'single' | 'browser' | 'captions';

export type KokoroVoiceOption =
  | 'am_adam'
  | 'af_bella'
  | 'am_michael'
  | 'bm_george'
  | 'am_onyx'
  | 'af_heart';

export const KOKORO_VOICE_CHOICES: ReadonlyArray<{
  id: KokoroVoiceOption;
  label: string;
}> = [
  { id: 'am_adam', label: 'Adam (Male)' },
  { id: 'af_bella', label: 'Bella (Female)' },
  { id: 'am_michael', label: 'Michael (Male)' },
  { id: 'bm_george', label: 'George (UK Male)' },
  { id: 'am_onyx', label: 'Onyx (Deep Male)' },
  { id: 'af_heart', label: 'Heart (Female)' },
];

export interface SpeakStepResult {
  tierUsed: 'kokoro' | 'browser' | 'captions';
  voiceLabel: string;
  aborted: boolean;
}

interface KokoroRawAudio {
  toBlob?: () => Blob;
  toWav?: () => ArrayBuffer;
  audio?: Float32Array;
  sampling_rate?: number;
}

interface KokoroInstance {
  generate: (
    text: string,
    options?: { voice?: string; speed?: number }
  ) => Promise<KokoroRawAudio>;
}

const KOKORO_MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';

const MALE_VOICE_PRIORITY_PATTERNS: RegExp[] = [
  /Microsoft\s+Prabhat/i,
  /Microsoft\s+Guy\s+Online.*Natural/i,
  /Microsoft\s+Andrew/i,
  /Microsoft\s+Brian/i,
  /Microsoft\s+Ryan/i,
  /Google\s+UK\s+English\s+Male/i,
  /\b(Rishi|Daniel|Alex|Oliver|Arthur)\b/i,
  /Microsoft\s+David/i,
  /Microsoft\s+George/i,
  /Microsoft\s+Mark/i,
  /en-IN/i,
  /en-GB/i,
  /en-US/i,
];

const FEMALE_VOICE_PRIORITY_PATTERNS: RegExp[] = [
  /Microsoft\s+Neerja\s+Online.*Natural/i,
  /Microsoft\s+Neerja/i,
  /Microsoft\s+Aria\s+Online.*Natural/i,
  /Microsoft\s+Jenny/i,
  /Google\s+UK\s+English\s+Female/i,
  /Google\s+US\s+English/i,
  /\b(Veena|Samantha|Zira|Hazel|Susan)\b/i,
  /en-IN/i,
  /en-US/i,
  /en-GB/i,
];

function isFemaleKokoroVoice(voice: KokoroVoiceOption): boolean {
  return voice.startsWith('af_') || voice.startsWith('bf_');
}

function float32PcmToWavBlob(samples: Float32Array, sampleRate = 24000): Blob {
  const dataLen = samples.length * 2;
  const buf = new ArrayBuffer(44 + dataLen);
  const view = new DataView(buf);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLen, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buf], { type: 'audio/wav' });
}

class DemoVoiceEngine {
  private kokoroModel: KokoroInstance | null = null;
  private kokoroInitPromise: Promise<KokoroInstance | null> | null = null;
  private kokoroStatus: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
  private audioBlobCache = new Map<string, string>();
  private inflightSynth = new Map<string, Promise<string | null>>();
  private activeAudio: HTMLAudioElement | null = null;
  private activeTimer: number | null = null;
  private activeResolve: ((res: SpeakStepResult) => void) | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private listenersBound = false;

  public getKokoroStatus(): 'idle' | 'loading' | 'ready' | 'failed' {
    return this.kokoroStatus;
  }

  public preloadVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return [];
    }

    const load = () => {
      try {
        this.cachedVoices = window.speechSynthesis.getVoices() || [];
      } catch {
        this.cachedVoices = [];
      }
    };

    load();
    if (!this.listenersBound) {
      this.listenersBound = true;
      window.speechSynthesis.onvoiceschanged = load;
    }

    return this.cachedVoices;
  }

  public selectBestBrowserVoice(preferFemale = false): SpeechSynthesisVoice | null {
    const voices = this.cachedVoices.length > 0 ? this.cachedVoices : this.preloadVoices();
    if (voices.length === 0) return null;

    const patterns = preferFemale ? FEMALE_VOICE_PRIORITY_PATTERNS : MALE_VOICE_PRIORITY_PATTERNS;
    for (const pattern of patterns) {
      const match = voices.find((v) => pattern.test(v.name) || pattern.test(v.lang));
      if (match) return match;
    }

    return voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0];
  }

  public prewarmKokoro(): Promise<KokoroInstance | null> {
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (this.kokoroModel) return Promise.resolve(this.kokoroModel);
    if (this.kokoroInitPromise) return this.kokoroInitPromise;

    this.kokoroStatus = 'loading';
    this.kokoroInitPromise = (async () => {
      try {
        const mod = await import('kokoro-js');
        const KokoroTTS = mod?.KokoroTTS;
        if (!KokoroTTS) {
          this.kokoroStatus = 'failed';
          return null;
        }

        const instance = (await KokoroTTS.from_pretrained(KOKORO_MODEL_ID, {
          dtype: 'q8',
        })) as unknown as KokoroInstance;

        this.kokoroModel = instance;
        this.kokoroStatus = 'ready';
        return instance;
      } catch {
        this.kokoroStatus = 'failed';
        return null;
      }
    })();

    return this.kokoroInitPromise;
  }

  public async prefetchAudio(
    spokenText: string,
    voice: KokoroVoiceOption = 'am_adam'
  ): Promise<string | null> {
    if (typeof window === 'undefined') return null;
    const clean = spokenText.trim();
    if (!clean) return null;

    const cacheKey = `${voice}:${clean}`;
    const cachedUrl = this.audioBlobCache.get(cacheKey);
    if (cachedUrl) return cachedUrl;

    const existing = this.inflightSynth.get(cacheKey);
    if (existing) return existing;

    if (!this.kokoroModel) {
      void this.prewarmKokoro();
      return null;
    }

    const task = (async () => {
      try {
        const model = this.kokoroModel;
        if (!model) return null;
        const rawAudio = await model.generate(clean, { voice, speed: 1.0 });
        let blob: Blob | null = null;
        if (typeof rawAudio.toBlob === 'function') {
          blob = rawAudio.toBlob();
        } else if (typeof rawAudio.toWav === 'function') {
          blob = new Blob([rawAudio.toWav()], { type: 'audio/wav' });
        } else if (rawAudio.audio) {
          blob = float32PcmToWavBlob(rawAudio.audio, rawAudio.sampling_rate || 24000);
        }

        if (!blob || blob.size < 64) return null;
        const url = URL.createObjectURL(blob);
        this.audioBlobCache.set(cacheKey, url);
        return url;
      } catch {
        return null;
      } finally {
        this.inflightSynth.delete(cacheKey);
      }
    })();

    this.inflightSynth.set(cacheKey, task);
    return task;
  }

  public stopAll() {
    if (this.activeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }

    if (this.activeAudio) {
      try {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // ignore stop errors
      }
      this.activeAudio = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    if (this.activeResolve) {
      const resolve = this.activeResolve;
      this.activeResolve = null;
      resolve({ tierUsed: 'captions', voiceLabel: 'Stopped', aborted: true });
    }
  }

  public estimateReadableMs(text: string, hintMs?: number): number {
    if (hintMs && hintMs > 0) return hintMs;
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(2600, Math.round((words / 2.4) * 1000));
  }

  public async speakStep(options: {
    text: string;
    mode: VoiceEngineMode;
    kokoroVoice?: KokoroVoiceOption;
    fallbackDurationMs?: number;
    signal?: AbortSignal;
    onTierSelected?: (tier: 'kokoro' | 'browser' | 'captions', voiceLabel: string) => void;
  }): Promise<SpeakStepResult> {
    this.stopAll();

    if (options.signal?.aborted) {
      return { tierUsed: 'captions', voiceLabel: 'Captions', aborted: true };
    }

    const voice = options.kokoroVoice || 'am_adam';
    const preferFemale = isFemaleKokoroVoice(voice);
    const durationMs = this.estimateReadableMs(options.text, options.fallbackDurationMs);

    if (options.mode === 'captions') {
      options.onTierSelected?.('captions', 'Captions');
      return this.waitTimedCaptions(durationMs, options.signal);
    }

    // Tier 1: Kokoro-82M (q8 quantized client ONNX)
    if (options.mode === 'duo' || options.mode === 'single') {
      void this.prewarmKokoro();

      let blobUrl = this.audioBlobCache.get(`${voice}:${options.text.trim()}`) || null;
      if (!blobUrl && this.kokoroModel) {
        blobUrl = await Promise.race([
          this.prefetchAudio(options.text, voice),
          new Promise<null>((r) => window.setTimeout(() => r(null), 9000)),
        ]);
      }

      if (options.signal?.aborted) {
        return { tierUsed: 'kokoro', voiceLabel: `Kokoro · ${voice}`, aborted: true };
      }

      if (blobUrl) {
        const label = `Kokoro · ${voice}`;
        options.onTierSelected?.('kokoro', label);
        const played = await this.playAudioUrl(blobUrl, durationMs, label, options.signal);
        if (played !== null) return played;
      }
    }

    if (options.signal?.aborted) {
      return { tierUsed: 'captions', voiceLabel: 'Captions', aborted: true };
    }

    // Tier 2: Matching Male/Female Browser SpeechSynthesis Fallback
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const voices = this.preloadVoices();
      const matchedVoice = this.selectBestBrowserVoice(preferFemale);
      if (voices.length > 0 && matchedVoice) {
        options.onTierSelected?.('browser', matchedVoice.name);
        const speechRes = await this.playSpeechSynthesis(
          options.text,
          matchedVoice,
          preferFemale,
          durationMs,
          options.signal
        );
        if (speechRes !== null) return speechRes;
      }
    }

    // Tier 3: Timed Caption Cadence
    options.onTierSelected?.('captions', 'Captions');
    return this.waitTimedCaptions(durationMs, options.signal);
  }

  private playAudioUrl(
    url: string,
    maxGuardMs: number,
    voiceLabel: string,
    signal?: AbortSignal
  ): Promise<SpeakStepResult | null> {
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve({ tierUsed: 'kokoro', voiceLabel, aborted: true });
        return;
      }

      const audio = new Audio(url);
      this.activeAudio = audio;
      let settled = false;

      const finish = (aborted: boolean, failed = false) => {
        if (settled) return;
        settled = true;
        if (this.activeTimer !== null) {
          window.clearTimeout(this.activeTimer);
          this.activeTimer = null;
        }
        signal?.removeEventListener('abort', onAbort);
        this.activeAudio = null;
        this.activeResolve = null;
        resolve(failed ? null : { tierUsed: 'kokoro', voiceLabel, aborted });
      };

      const onAbort = () => finish(true, false);
      signal?.addEventListener('abort', onAbort, { once: true });
      this.activeResolve = () => finish(true, false);

      audio.onended = () => finish(false, false);
      audio.onerror = () => finish(false, true);

      this.activeTimer = window.setTimeout(() => finish(false, false), maxGuardMs + 7000);

      audio.play().catch(() => finish(false, true));
    });
  }

  private playSpeechSynthesis(
    text: string,
    voice: SpeechSynthesisVoice,
    preferFemale: boolean,
    fallbackDurationMs: number,
    signal?: AbortSignal
  ): Promise<SpeakStepResult | null> {
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve({ tierUsed: 'browser', voiceLabel: voice.name, aborted: true });
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = voice;
        utterance.lang = voice.lang || 'en-US';
        utterance.rate = 0.99;
        utterance.pitch = preferFemale ? 1.06 : 0.94;

        let settled = false;
        let started = false;
        let startWatchdog: number | null = null;
        let resumeGuard: number | null = null;

        const finish = (aborted: boolean, fallbackToCaption = false) => {
          if (settled) return;
          settled = true;
          if (startWatchdog !== null) window.clearTimeout(startWatchdog);
          if (resumeGuard !== null) window.clearInterval(resumeGuard);
          if (this.activeTimer !== null) {
            window.clearTimeout(this.activeTimer);
            this.activeTimer = null;
          }
          signal?.removeEventListener('abort', onAbort);
          this.activeResolve = null;
          resolve(
            fallbackToCaption
              ? null
              : { tierUsed: 'browser', voiceLabel: voice.name, aborted }
          );
        };

        const onAbort = () => {
          window.speechSynthesis.cancel();
          finish(true, false);
        };
        signal?.addEventListener('abort', onAbort, { once: true });
        this.activeResolve = () => finish(true, false);

        utterance.onstart = () => {
          started = true;
          if (startWatchdog !== null) {
            window.clearTimeout(startWatchdog);
            startWatchdog = null;
          }
          resumeGuard = window.setInterval(() => {
            try {
              if (window.speechSynthesis.paused) window.speechSynthesis.resume();
            } catch {
              // ignore
            }
          }, 9000);
        };
        utterance.onend = () => finish(false, false);
        utterance.onerror = () => finish(false, true);

        startWatchdog = window.setTimeout(() => {
          if (!started && !settled) {
            window.speechSynthesis.cancel();
            finish(false, true);
          }
        }, 850);

        this.activeTimer = window.setTimeout(() => finish(false, false), fallbackDurationMs + 5000);
        window.speechSynthesis.speak(utterance);
      } catch {
        resolve(null);
      }
    });
  }

  private waitTimedCaptions(durationMs: number, signal?: AbortSignal): Promise<SpeakStepResult> {
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve({ tierUsed: 'captions', voiceLabel: 'Captions', aborted: true });
        return;
      }

      let settled = false;
      const finish = (aborted: boolean) => {
        if (settled) return;
        settled = true;
        if (this.activeTimer !== null) {
          window.clearTimeout(this.activeTimer);
          this.activeTimer = null;
        }
        signal?.removeEventListener('abort', onAbort);
        this.activeResolve = null;
        resolve({ tierUsed: 'captions', voiceLabel: 'Captions', aborted });
      };

      const onAbort = () => finish(true);
      signal?.addEventListener('abort', onAbort, { once: true });
      this.activeResolve = () => finish(true);

      this.activeTimer = window.setTimeout(() => finish(false), durationMs);
    });
  }
}

export const demoVoiceEngine = new DemoVoiceEngine();
