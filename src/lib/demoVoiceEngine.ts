'use client';

export type VoiceEngineMode = 'duo-studio' | 'duo-india' | 'single' | 'browser' | 'captions';

export type EdgeVoiceId =
  | 'en-US-AndrewMultilingualNeural'
  | 'en-US-BrianMultilingualNeural'
  | 'en-US-AvaMultilingualNeural'
  | 'en-US-EmmaMultilingualNeural'
  | 'en-IN-PrabhatNeural'
  | 'en-IN-NeerjaExpressiveNeural'
  | 'en-US-ChristopherNeural'
  | 'en-US-GuyNeural'
  | 'en-US-JennyNeural'
  | 'en-GB-RyanNeural'
  | 'en-GB-SoniaNeural'
  | 'en-US-EricNeural'
  | 'en-IN-NeerjaNeural'
  | 'en-GB-ThomasNeural'
  | 'en-GB-LibbyNeural'
  | 'en-AU-WilliamMultilingualNeural'
  | 'en-AU-NatashaNeural'
  | 'en-CA-LiamNeural'
  | 'en-IE-ConnorNeural'
  | 'en-SG-WayneNeural';

export interface EdgeVoiceMeta {
  id: EdgeVoiceId;
  shortName: string;
  tier: 'S-Tier' | 'A-Tier' | 'B-Tier';
  gender: 'male' | 'female';
  label: string;
}

export const EDGE_VOICE_DIRECTORY: ReadonlyArray<EdgeVoiceMeta> = [
  // Tier 1: S-Tier
  {
    id: 'en-US-AndrewMultilingualNeural',
    shortName: 'Andrew',
    tier: 'S-Tier',
    gender: 'male',
    label: '#1 Andrew (S-Tier Male)',
  },
  {
    id: 'en-US-BrianMultilingualNeural',
    shortName: 'Brian',
    tier: 'S-Tier',
    gender: 'male',
    label: '#2 Brian (S-Tier Punchy)',
  },
  {
    id: 'en-US-AvaMultilingualNeural',
    shortName: 'Ava',
    tier: 'S-Tier',
    gender: 'female',
    label: '#3 Ava (S-Tier Female)',
  },
  {
    id: 'en-US-EmmaMultilingualNeural',
    shortName: 'Emma',
    tier: 'S-Tier',
    gender: 'female',
    label: '#4 Emma (S-Tier Academic)',
  },
  {
    id: 'en-IN-PrabhatNeural',
    shortName: 'Prabhat',
    tier: 'S-Tier',
    gender: 'male',
    label: '#5 Prabhat (S-Tier en-IN Male)',
  },
  {
    id: 'en-IN-NeerjaExpressiveNeural',
    shortName: 'Neerja',
    tier: 'S-Tier',
    gender: 'female',
    label: '#6 Neerja Expr (S-Tier en-IN)',
  },
  // Tier 2: A-Tier
  {
    id: 'en-US-ChristopherNeural',
    shortName: 'Christopher',
    tier: 'A-Tier',
    gender: 'male',
    label: '#7 Christopher (Doc Male)',
  },
  {
    id: 'en-US-GuyNeural',
    shortName: 'Guy',
    tier: 'A-Tier',
    gender: 'male',
    label: '#8 Guy (Dynamic Male)',
  },
  {
    id: 'en-US-JennyNeural',
    shortName: 'Jenny',
    tier: 'A-Tier',
    gender: 'female',
    label: '#9 Jenny (Balanced Female)',
  },
  {
    id: 'en-GB-RyanNeural',
    shortName: 'Ryan',
    tier: 'A-Tier',
    gender: 'male',
    label: '#10 Ryan (UK Male)',
  },
  {
    id: 'en-GB-SoniaNeural',
    shortName: 'Sonia',
    tier: 'A-Tier',
    gender: 'female',
    label: '#11 Sonia (UK Female)',
  },
  {
    id: 'en-US-EricNeural',
    shortName: 'Eric',
    tier: 'A-Tier',
    gender: 'male',
    label: '#12 Eric (Engineering Male)',
  },
  // Tier 3: B-Tier Regional
  {
    id: 'en-IN-NeerjaNeural',
    shortName: 'Neerja Classic',
    tier: 'B-Tier',
    gender: 'female',
    label: 'IN · Neerja Female',
  },
  {
    id: 'en-GB-ThomasNeural',
    shortName: 'Thomas',
    tier: 'B-Tier',
    gender: 'male',
    label: 'UK · Thomas Male',
  },
  {
    id: 'en-GB-LibbyNeural',
    shortName: 'Libby',
    tier: 'B-Tier',
    gender: 'female',
    label: 'UK · Libby Female',
  },
  {
    id: 'en-AU-WilliamMultilingualNeural',
    shortName: 'William',
    tier: 'B-Tier',
    gender: 'male',
    label: 'AU · William Male',
  },
  {
    id: 'en-AU-NatashaNeural',
    shortName: 'Natasha',
    tier: 'B-Tier',
    gender: 'female',
    label: 'AU · Natasha Female',
  },
  {
    id: 'en-CA-LiamNeural',
    shortName: 'Liam',
    tier: 'B-Tier',
    gender: 'male',
    label: 'CA · Liam Male',
  },
  {
    id: 'en-IE-ConnorNeural',
    shortName: 'Connor',
    tier: 'B-Tier',
    gender: 'male',
    label: 'IE · Connor Male',
  },
  {
    id: 'en-SG-WayneNeural',
    shortName: 'Wayne',
    tier: 'B-Tier',
    gender: 'male',
    label: 'SG · Wayne Male',
  },
];

export const EDGE_VOICE_MAP = new Map<EdgeVoiceId, EdgeVoiceMeta>(
  EDGE_VOICE_DIRECTORY.map((v) => [v.id, v])
);

export interface SpeakStepResult {
  tierUsed: 'edge-static' | 'edge-live' | 'browser' | 'captions';
  voiceLabel: string;
  aborted: boolean;
}

const MALE_BROWSER_PATTERNS: RegExp[] = [
  /Microsoft\s+Prabhat/i,
  /Microsoft\s+Andrew/i,
  /Microsoft\s+Guy/i,
  /Google\s+UK\s+English\s+Male/i,
  /\b(Rishi|Daniel|Alex|David|George)\b/i,
  /en-IN|en-US|en-GB/i,
];

const FEMALE_BROWSER_PATTERNS: RegExp[] = [
  /Microsoft\s+Neerja/i,
  /Microsoft\s+Ava/i,
  /Microsoft\s+Aria/i,
  /Microsoft\s+Jenny/i,
  /Google\s+US\s+English/i,
  /\b(Samantha|Veena|Zira)\b/i,
  /en-IN|en-US|en-GB/i,
];

class DemoVoiceEngine {
  private audioBlobCache = new Map<string, string>();
  private inflightFetch = new Map<string, Promise<string | null>>();
  private activeAudio: HTMLAudioElement | null = null;
  private activeTimer: number | null = null;
  private activeResolve: ((res: SpeakStepResult) => void) | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private listenersBound = false;
  private liveEndpointDegradedUntil = 0;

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

  public selectBrowserVoice(preferFemale: boolean): SpeechSynthesisVoice | null {
    const voices = this.cachedVoices.length > 0 ? this.cachedVoices : this.preloadVoices();
    if (voices.length === 0) return null;

    const patterns = preferFemale ? FEMALE_BROWSER_PATTERNS : MALE_BROWSER_PATTERNS;
    for (const pattern of patterns) {
      const match = voices.find((v) => pattern.test(v.name) || pattern.test(v.lang));
      if (match) return match;
    }

    return voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0];
  }

  private rememberBlobUrl(cacheKey: string, url: string) {
    if (this.audioBlobCache.size >= 48) {
      const oldestKey = this.audioBlobCache.keys().next().value;
      if (oldestKey) {
        const oldUrl = this.audioBlobCache.get(oldestKey);
        this.audioBlobCache.delete(oldestKey);
        if (oldUrl && oldUrl.startsWith('blob:')) {
          URL.revokeObjectURL(oldUrl);
        }
      }
    }
    this.audioBlobCache.set(cacheKey, url);
  }

  private async fetchStaticPackMp3(stepId: string): Promise<string | null> {
    if (typeof window === 'undefined') return null;
    const key = `static:${stepId}`;
    const existing = this.audioBlobCache.get(key);
    if (existing) return existing;

    const inflight = this.inflightFetch.get(key);
    if (inflight) return inflight;

    const task = (async () => {
      try {
        const res = await fetch(`/audio/demo/studio-duo/${stepId}.mp3`, {
          signal: AbortSignal.timeout(3500),
        });
        if (!res.ok) return null;
        const blob = await res.blob();
        if (blob.size < 256) return null;
        const url = URL.createObjectURL(blob);
        this.rememberBlobUrl(key, url);
        return url;
      } catch {
        return null;
      } finally {
        this.inflightFetch.delete(key);
      }
    })();

    this.inflightFetch.set(key, task);
    return task;
  }

  private async fetchLiveEdgeMp3(
    text: string,
    voiceName: EdgeVoiceId
  ): Promise<string | null> {
    if (typeof window === 'undefined') return null;
    if (Date.now() < this.liveEndpointDegradedUntil) return null;

    const clean = text.trim();
    if (!clean) return null;

    const key = `edge:${voiceName}:${clean}`;
    const existing = this.audioBlobCache.get(key);
    if (existing) return existing;

    const inflight = this.inflightFetch.get(key);
    if (inflight) return inflight;

    const task = (async () => {
      try {
        const res = await fetch('/api/tts/narrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: clean, voiceName, rate: '+5%' }),
          signal: AbortSignal.timeout(9500),
        });
        const ctype = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || !ctype.includes('audio/')) {
          if (ctype.includes('application/json')) {
            this.liveEndpointDegradedUntil = Date.now() + 20000;
          }
          return null;
        }

        const blob = await res.blob();
        if (blob.size < 256) return null;
        const url = URL.createObjectURL(blob);
        this.rememberBlobUrl(key, url);
        return url;
      } catch {
        this.liveEndpointDegradedUntil = Date.now() + 15000;
        return null;
      } finally {
        this.inflightFetch.delete(key);
      }
    })();

    this.inflightFetch.set(key, task);
    return task;
  }

  public prefetchStep(
    stepId: string,
    text: string,
    mode: VoiceEngineMode,
    voiceName: EdgeVoiceId
  ) {
    if (typeof window === 'undefined') return;
    if (mode === 'duo-studio') {
      void this.fetchStaticPackMp3(stepId);
      return;
    }
    if (mode === 'duo-india' || mode === 'single') {
      void this.fetchLiveEdgeMp3(text, voiceName);
    }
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
        this.activeAudio.onplaying = null;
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
    return Math.max(2600, Math.round((words / 2.5) * 1000));
  }

  public async speakStep(options: {
    stepId: string;
    text: string;
    mode: VoiceEngineMode;
    voiceName: EdgeVoiceId;
    fallbackDurationMs?: number;
    signal?: AbortSignal;
    onTierSelected?: (
      tier: 'edge-static' | 'edge-live' | 'browser' | 'captions',
      voiceLabel: string
    ) => void;
  }): Promise<SpeakStepResult> {
    this.stopAll();

    if (options.signal?.aborted) {
      return { tierUsed: 'captions', voiceLabel: 'Captions', aborted: true };
    }

    const durationMs = this.estimateReadableMs(options.text, options.fallbackDurationMs);
    const meta = EDGE_VOICE_MAP.get(options.voiceName);
    const shortName = meta?.shortName || options.voiceName;
    const preferFemale = meta?.gender === 'female';

    if (options.mode === 'captions') {
      options.onTierSelected?.('captions', 'Captions');
      return this.waitTimedCaptions(durationMs, options.signal);
    }

    // Tier 1A: Zero-latency static CDN MP3 for default Studio Duo (Andrew + Ava)
    if (options.mode === 'duo-studio') {
      const staticUrl = await this.fetchStaticPackMp3(options.stepId);
      if (options.signal?.aborted) {
        return { tierUsed: 'edge-static', voiceLabel: shortName, aborted: true };
      }
      if (staticUrl) {
        options.onTierSelected?.('edge-static', shortName);
        const res = await this.playAudioUrl(
          staticUrl,
          durationMs,
          'edge-static',
          shortName,
          options.signal
        );
        if (res !== null) return res;
      }
    }

    // Tier 1B: Fast Server Edge Neural TTS MP3 (any S-Tier / A-Tier / B-Tier / India Duo)
    if (
      options.mode === 'duo-studio' ||
      options.mode === 'duo-india' ||
      options.mode === 'single'
    ) {
      const liveUrl = await this.fetchLiveEdgeMp3(options.text, options.voiceName);
      if (options.signal?.aborted) {
        return { tierUsed: 'edge-live', voiceLabel: shortName, aborted: true };
      }
      if (liveUrl) {
        options.onTierSelected?.('edge-live', shortName);
        const res = await this.playAudioUrl(
          liveUrl,
          durationMs,
          'edge-live',
          shortName,
          options.signal
        );
        if (res !== null) return res;
      }
    }

    if (options.signal?.aborted) {
      return { tierUsed: 'captions', voiceLabel: 'Captions', aborted: true };
    }

    // Tier 2: Non-blocking Browser SpeechSynthesis Fallback
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const voices = this.preloadVoices();
      const matched = this.selectBrowserVoice(preferFemale);
      if (voices.length > 0 && matched) {
        options.onTierSelected?.('browser', matched.name);
        const speechRes = await this.playSpeechSynthesis(
          options.text,
          matched,
          preferFemale,
          durationMs,
          options.signal
        );
        if (speechRes !== null) return speechRes;
      }
    }

    // Tier 3: Timed Captions Fallback
    options.onTierSelected?.('captions', 'Captions');
    return this.waitTimedCaptions(durationMs, options.signal);
  }

  private playAudioUrl(
    url: string,
    maxGuardMs: number,
    tierUsed: 'edge-static' | 'edge-live',
    voiceLabel: string,
    signal?: AbortSignal
  ): Promise<SpeakStepResult | null> {
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve({ tierUsed, voiceLabel, aborted: true });
        return;
      }

      const audio = new Audio(url);
      audio.preload = 'auto';
      this.activeAudio = audio;
      let settled = false;
      let started = false;
      let playStartGuard: number | null = null;

      const finish = (aborted: boolean, failed = false) => {
        if (settled) return;
        settled = true;
        if (playStartGuard !== null) {
          window.clearTimeout(playStartGuard);
          playStartGuard = null;
        }
        if (this.activeTimer !== null) {
          window.clearTimeout(this.activeTimer);
          this.activeTimer = null;
        }
        signal?.removeEventListener('abort', onAbort);
        this.activeAudio = null;
        this.activeResolve = null;
        resolve(failed ? null : { tierUsed, voiceLabel, aborted });
      };

      const onAbort = () => finish(true, false);
      signal?.addEventListener('abort', onAbort, { once: true });
      this.activeResolve = () => finish(true, false);

      audio.onplaying = () => {
        started = true;
        if (playStartGuard !== null) {
          window.clearTimeout(playStartGuard);
          playStartGuard = null;
        }
      };
      audio.onended = () => finish(false, false);
      audio.onerror = () => finish(false, true);

      // Fail-fast guard if browser audio sink silently fails to begin playback within 2.4s
      playStartGuard = window.setTimeout(() => {
        if (!started && !settled) {
          finish(false, true);
        }
      }, 2400);

      // Hard upper deadline so playback never hangs a step indefinitely
      this.activeTimer = window.setTimeout(
        () => finish(false, false),
        Math.min(maxGuardMs + 4500, 30000)
      );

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
        utterance.rate = 1.03;
        utterance.pitch = preferFemale ? 1.05 : 0.95;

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
          }, 8000);
        };
        utterance.onend = () => finish(false, false);
        utterance.onerror = () => finish(false, true);

        startWatchdog = window.setTimeout(() => {
          if (!started && !settled) {
            window.speechSynthesis.cancel();
            finish(false, true);
          }
        }, 850);

        this.activeTimer = window.setTimeout(() => finish(false, false), fallbackDurationMs + 4000);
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
