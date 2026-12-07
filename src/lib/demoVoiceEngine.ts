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

interface CachedAudioAsset {
  blobUrl: string;
  audioBuffer?: AudioBuffer;
}

class DemoVoiceEngine {
  private assetCache = new Map<string, CachedAudioAsset>();
  private inflightAssets = new Map<string, Promise<CachedAudioAsset | null>>();
  private audioCtx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private activeTimer: number | null = null;
  private activeResolve: ((res: SpeakStepResult) => void) | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private listenersBound = false;
  private liveEndpointDegradedUntil = 0;

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        try {
          this.audioCtx = new Ctx({ latencyHint: 'playback' });
        } catch {
          this.audioCtx = null;
        }
      }
    }
    return this.audioCtx;
  }

  /**
   * Unlocks Web Audio hardware thread synchronously inside user gesture handlers
   * (Automate / Next / Prev / Resume / Assistive Read Aloud).
   */
  public unlockAudio() {
    const ctx = this.getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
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

  private rememberAsset(cacheKey: string, asset: CachedAudioAsset) {
    if (this.assetCache.size >= 48) {
      const oldestKey = this.assetCache.keys().next().value;
      if (oldestKey) {
        const old = this.assetCache.get(oldestKey);
        this.assetCache.delete(oldestKey);
        if (old?.blobUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(old.blobUrl);
        }
      }
    }
    this.assetCache.set(cacheKey, asset);
  }

  private async decodeIntoAsset(rawBytes: ArrayBuffer, mimeType = 'audio/mpeg'): Promise<CachedAudioAsset> {
    const blobUrl = URL.createObjectURL(new Blob([rawBytes], { type: mimeType }));
    const asset: CachedAudioAsset = { blobUrl };

    const ctx = this.getAudioContext();
    if (ctx) {
      try {
        // decodeAudioData detaches the passed buffer, so slice a fresh copy
        asset.audioBuffer = await ctx.decodeAudioData(rawBytes.slice(0));
      } catch {
        // fallback seamlessly to HTMLAudioElement via blobUrl
      }
    }
    return asset;
  }

  private async fetchStaticPackAsset(
    pack: 'studio-duo' | 'india-duo',
    stepId: string
  ): Promise<CachedAudioAsset | null> {
    if (typeof window === 'undefined') return null;
    const key = `static:${pack}:${stepId}`;
    const existing = this.assetCache.get(key);
    if (existing) {
      return existing;
    }

    const inflight = this.inflightAssets.get(key);
    if (inflight) return inflight;

    const task = (async () => {
      try {
        const res = await fetch(`/audio/demo/${pack}/${stepId}.mp3`, {
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return null;
        const rawBytes = await res.arrayBuffer();
        if (rawBytes.byteLength < 256) return null;
        const asset = await this.decodeIntoAsset(rawBytes, 'audio/mpeg');
        this.rememberAsset(key, asset);
        return asset;
      } catch {
        return null;
      } finally {
        this.inflightAssets.delete(key);
      }
    })();

    this.inflightAssets.set(key, task);
    return task;
  }

  private async fetchLiveEdgeAsset(
    text: string,
    voiceName: string
  ): Promise<CachedAudioAsset | null> {
    if (typeof window === 'undefined') return null;
    if (Date.now() < this.liveEndpointDegradedUntil) return null;

    const clean = text.trim();
    if (!clean) return null;

    const key = `edge:${voiceName}:${clean}`;
    const existing = this.assetCache.get(key);
    if (existing) return existing;

    const inflight = this.inflightAssets.get(key);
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
            this.liveEndpointDegradedUntil = Date.now() + 12000;
          }
          return null;
        }

        const rawBytes = await res.arrayBuffer();
        if (rawBytes.byteLength < 256) return null;
        const asset = await this.decodeIntoAsset(rawBytes, 'audio/mpeg');
        this.rememberAsset(key, asset);
        return asset;
      } catch {
        this.liveEndpointDegradedUntil = Date.now() + 10000;
        return null;
      } finally {
        this.inflightAssets.delete(key);
      }
    })();

    this.inflightAssets.set(key, task);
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
      void this.fetchStaticPackAsset('studio-duo', stepId);
      return;
    }
    if (mode === 'duo-india') {
      void this.fetchStaticPackAsset('india-duo', stepId);
      return;
    }
    if (mode === 'single') {
      void this.fetchLiveEdgeAsset(text, voiceName);
    }
  }

  public stopAll() {
    if (this.activeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }

    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop(0);
        this.activeSource.disconnect();
      } catch {
        // ignore stop errors
      }
      this.activeSource = null;
    }

    if (this.activeAudio) {
      try {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.onplaying = null;
        this.activeAudio.onloadedmetadata = null;
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // ignore stop errors
      }
      this.activeAudio = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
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

  /**
   * Concise neural speech helper used by AssistiveModeBar ("Read Aloud")
   * and 8-Stage CareInPracticeTour without blocking the UI thread.
   */
  public async speakQuick(text: string, lang: 'en' | 'hi' | 'bn' = 'en') {
    this.stopAll();
    this.unlockAudio();

    const voiceName =
      lang === 'hi'
        ? 'hi-IN-SwaraNeural'
        : lang === 'bn'
        ? 'bn-IN-TanishaaNeural'
        : 'en-IN-NeerjaExpressiveNeural';

    const asset = await this.fetchLiveEdgeAsset(text, voiceName);
    if (asset) {
      const played = await this.playDecodedOrElement(asset, 25000, 'edge-live', voiceName);
      if (played) return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'hi' ? 'hi-IN' : lang === 'bn' ? 'bn-IN' : 'en-IN';
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
      } catch {
        // ignore speechSynthesis failure
      }
    }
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
    this.unlockAudio();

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

    // Tier 1A: Zero-latency static local/CDN MP3 packs (Studio Duo & India Duo)
    if (options.mode === 'duo-studio' || options.mode === 'duo-india') {
      const pack = options.mode === 'duo-india' ? 'india-duo' : 'studio-duo';
      const staticAsset = await this.fetchStaticPackAsset(pack, options.stepId);
      if (options.signal?.aborted) {
        return { tierUsed: 'edge-static', voiceLabel: shortName, aborted: true };
      }
      if (staticAsset) {
        options.onTierSelected?.('edge-static', shortName);
        const res = await this.playDecodedOrElement(
          staticAsset,
          durationMs,
          'edge-static',
          shortName,
          options.signal
        );
        if (res !== null) return res;
      }
    }

    // Tier 1B: Fast Server Edge Neural TTS MP3 for individual S/A/B-Tier voices
    if (
      options.mode === 'duo-studio' ||
      options.mode === 'duo-india' ||
      options.mode === 'single'
    ) {
      const liveAsset = await this.fetchLiveEdgeAsset(options.text, options.voiceName);
      if (options.signal?.aborted) {
        return { tierUsed: 'edge-live', voiceLabel: shortName, aborted: true };
      }
      if (liveAsset) {
        options.onTierSelected?.('edge-live', shortName);
        const res = await this.playDecodedOrElement(
          liveAsset,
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

  private async playDecodedOrElement(
    asset: CachedAudioAsset,
    maxGuardMs: number,
    tierUsed: 'edge-static' | 'edge-live',
    voiceLabel: string,
    signal?: AbortSignal
  ): Promise<SpeakStepResult | null> {
    if (signal?.aborted) {
      return { tierUsed, voiceLabel, aborted: true };
    }

    // Prefer hardware-thread Web Audio API AudioBufferSourceNode when AudioContext is unlocked
    const ctx = this.getAudioContext();
    if (ctx && asset.audioBuffer) {
      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // may fall through cleanly if autoplay restricted
        }
      }
      if (ctx.state === 'running') {
        const played = await this.playWebAudioBuffer(
          ctx,
          asset.audioBuffer,
          tierUsed,
          voiceLabel,
          signal
        );
        if (played !== null) return played;
      }
    }

    // Fallback: HTMLAudioElement with dynamic duration guard (never clips sentences)
    return this.playAudioUrl(asset.blobUrl, maxGuardMs, tierUsed, voiceLabel, signal);
  }

  private playWebAudioBuffer(
    ctx: AudioContext,
    buffer: AudioBuffer,
    tierUsed: 'edge-static' | 'edge-live',
    voiceLabel: string,
    signal?: AbortSignal
  ): Promise<SpeakStepResult | null> {
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve({ tierUsed, voiceLabel, aborted: true });
        return;
      }

      try {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        this.activeSource = source;

        let settled = false;
        const trueMs = Math.max(1200, Math.ceil(buffer.duration * 1000) + 1800);

        const finish = (aborted: boolean, failed = false) => {
          if (settled) return;
          settled = true;
          if (this.activeTimer !== null) {
            window.clearTimeout(this.activeTimer);
            this.activeTimer = null;
          }
          signal?.removeEventListener('abort', onAbort);
          try {
            source.onended = null;
            source.disconnect();
          } catch {
            // ignore
          }
          this.activeSource = null;
          this.activeResolve = null;
          resolve(failed ? null : { tierUsed, voiceLabel, aborted });
        };

        const onAbort = () => {
          try {
            source.stop(0);
          } catch {
            // ignore
          }
          finish(true, false);
        };
        signal?.addEventListener('abort', onAbort, { once: true });
        this.activeResolve = () => finish(true, false);

        source.onended = () => finish(false, false);
        this.activeTimer = window.setTimeout(() => finish(false, false), trueMs);
        source.start(0);
      } catch {
        resolve(null);
      }
    });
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

      const scheduleFailsafe = (durationMs: number) => {
        if (this.activeTimer !== null) {
          window.clearTimeout(this.activeTimer);
        }
        this.activeTimer = window.setTimeout(
          () => finish(false, false),
          Math.min(Math.max(durationMs, 4000), 35000)
        );
      };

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

      // Dynamically honor actual MP3 duration so spoken sentences never cut mid-word
      audio.onloadedmetadata = () => {
        if (!settled && Number.isFinite(audio.duration) && audio.duration > 0) {
          scheduleFailsafe(Math.ceil(audio.duration * 1000) + 2500);
        }
      };

      audio.onplaying = () => {
        started = true;
        if (playStartGuard !== null) {
          window.clearTimeout(playStartGuard);
          playStartGuard = null;
        }
      };
      audio.onended = () => finish(false, false);
      audio.onerror = () => finish(false, true);

      // Fail-fast guard if browser audio sink silently fails to begin playback within 2.5s
      playStartGuard = window.setTimeout(() => {
        if (!started && !settled) {
          finish(false, true);
        }
      }, 2500);

      scheduleFailsafe(maxGuardMs + 10000);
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

        this.activeTimer = window.setTimeout(() => finish(false, false), fallbackDurationMs + 8000);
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
