'use client';

export type VoiceEngineMode = 'auto' | 'neural' | 'browser' | 'captions';

export type NeuralVoiceOption = 'Aoede' | 'Kore' | 'Puck' | 'Charon';

export interface SpeakStepResult {
  tierUsed: 'neural' | 'browser' | 'captions';
  aborted: boolean;
}

const VOICE_PRIORITY_PATTERNS: RegExp[] = [
  /Microsoft\s+Aria\s+Online.*Natural/i,
  /Microsoft\s+Jenny/i,
  /Microsoft\s+Neerja/i,
  /Google\s+US\s+English/i,
  /Google\s+UK\s+English\s+Female/i,
  /Samantha/i,
  /en-IN/i,
  /en-US/i,
  /en-GB/i,
];

class DemoVoiceEngine {
  private audioBlobCache = new Map<string, string>();
  private inflightPrefetch = new Map<string, Promise<string | null>>();
  private activeAudio: HTMLAudioElement | null = null;
  private activeTimer: number | null = null;
  private activeResolve: ((res: SpeakStepResult) => void) | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private listenersBound = false;
  private neuralUnavailableSession = false;

  /**
   * Initializes browser voice list listener cleanly once in client context.
   */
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

  /**
   * Selects the highest-clarity studio English voice available on the user's OS/browser.
   */
  public selectBestEnglishVoice(): SpeechSynthesisVoice | null {
    const voices = this.cachedVoices.length > 0 ? this.cachedVoices : this.preloadVoices();
    if (voices.length === 0) return null;

    for (const pattern of VOICE_PRIORITY_PATTERNS) {
      const match = voices.find((v) => pattern.test(v.name) || pattern.test(v.lang));
      if (match) return match;
    }

    return voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0];
  }

  /**
   * Prefetches neural TTS WAV audio for upcoming narration steps so transitions have 0 lag.
   */
  public async prefetchNeural(text: string, voiceName: NeuralVoiceOption = 'Aoede'): Promise<string | null> {
    if (typeof window === 'undefined' || this.neuralUnavailableSession) return null;
    const key = `${voiceName}:${text.trim()}`;
    const existingUrl = this.audioBlobCache.get(key);
    if (existingUrl) return existingUrl;

    const existingPromise = this.inflightPrefetch.get(key);
    if (existingPromise) return existingPromise;

    const task = (async () => {
      try {
        const res = await fetch('/api/tts/narrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, voiceName }),
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || !contentType.includes('audio/')) {
          if (contentType.includes('application/json')) {
            const meta = (await res.json().catch(() => null)) as { mode?: string } | null;
            if (meta?.mode === 'browser-fallback') {
              // Avoid repeated failed neural calls within the same offline/unconfigured session
              this.neuralUnavailableSession = true;
            }
          }
          return null;
        }

        const blob = await res.blob();
        if (blob.size < 64) return null;
        const objectUrl = URL.createObjectURL(blob);
        this.audioBlobCache.set(key, objectUrl);
        return objectUrl;
      } catch {
        return null;
      } finally {
        this.inflightPrefetch.delete(key);
      }
    })();

    this.inflightPrefetch.set(key, task);
    return task;
  }

  /**
   * Stops any active neural HTMLAudio, Web Speech utterance, or caption timer immediately.
   */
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
        // ignore audio stop errors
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
      resolve({ tierUsed: 'captions', aborted: true });
    }
  }

  /**
   * Computes readable caption fallback timing so headless or muted browsers maintain natural demo pacing.
   */
  public estimateReadableMs(text: string, hintMs?: number): number {
    if (hintMs && hintMs > 0) return hintMs;
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(2400, Math.round((words / 2.65) * 1000));
  }

  /**
   * Plays narration through Tier 1 Neural TTS, Tier 2 natural SpeechSynthesis, or Tier 3 caption pacing,
   * awaiting full playback completion (`onended`) or immediate abort signal.
   */
  public async speakStep(options: {
    text: string;
    mode: VoiceEngineMode;
    neuralVoice?: NeuralVoiceOption;
    fallbackDurationMs?: number;
    signal?: AbortSignal;
    onTierSelected?: (tier: 'neural' | 'browser' | 'captions') => void;
  }): Promise<SpeakStepResult> {
    this.stopAll();

    if (options.signal?.aborted) {
      return { tierUsed: 'captions', aborted: true };
    }

    const durationMs = this.estimateReadableMs(options.text, options.fallbackDurationMs);

    if (options.mode === 'captions') {
      options.onTierSelected?.('captions');
      return this.waitTimedCaptions(durationMs, options.signal);
    }

    // Tier 1: Neural TTS WAV Audio
    if (options.mode === 'auto' || options.mode === 'neural') {
      const blobUrl = await this.prefetchNeural(options.text, options.neuralVoice || 'Aoede');
      if (options.signal?.aborted) {
        return { tierUsed: 'neural', aborted: true };
      }

      if (blobUrl) {
        options.onTierSelected?.('neural');
        const played = await this.playAudioUrl(blobUrl, durationMs, options.signal);
        if (played !== null) return played;
      }
    }

    if (options.signal?.aborted) {
      return { tierUsed: 'captions', aborted: true };
    }

    // Tier 2: Browser Web Speech Synthesis (studio-ranked natural voices)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const voices = this.preloadVoices();
      const bestVoice = this.selectBestEnglishVoice();
      if (voices.length > 0 && bestVoice) {
        options.onTierSelected?.('browser');
        const speechResult = await this.playSpeechSynthesis(
          options.text,
          bestVoice,
          durationMs,
          options.signal
        );
        if (speechResult !== null) return speechResult;
      }
    }

    // Tier 3: Readable Caption Timing Fallback (e.g. muted/headless browser with 0 OS voices)
    options.onTierSelected?.('captions');
    return this.waitTimedCaptions(durationMs, options.signal);
  }

  private playAudioUrl(
    url: string,
    maxGuardMs: number,
    signal?: AbortSignal
  ): Promise<SpeakStepResult | null> {
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve({ tierUsed: 'neural', aborted: true });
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
        resolve(failed ? null : { tierUsed: 'neural', aborted });
      };

      const onAbort = () => finish(true, false);
      signal?.addEventListener('abort', onAbort, { once: true });
      this.activeResolve = () => finish(true, false);

      audio.onended = () => finish(false, false);
      audio.onerror = () => finish(false, true);

      // Guard timeout so hung audio elements never stall the walkthrough indefinitely
      this.activeTimer = window.setTimeout(() => finish(false, false), maxGuardMs + 6000);

      audio.play().catch(() => {
        // Autoplay restriction or decode issue -> fall through cleanly to Tier 2/3
        finish(false, true);
      });
    });
  }

  private playSpeechSynthesis(
    text: string,
    voice: SpeechSynthesisVoice,
    fallbackDurationMs: number,
    signal?: AbortSignal
  ): Promise<SpeakStepResult | null> {
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve({ tierUsed: 'browser', aborted: true });
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = voice;
        utterance.lang = voice.lang || 'en-US';
        utterance.rate = 0.98;
        utterance.pitch = 1.02;

        let settled = false;
        let started = false;
        let startWatchdog: number | null = null;

        const finish = (aborted: boolean, fallbackToCaption = false) => {
          if (settled) return;
          settled = true;
          if (startWatchdog !== null) window.clearTimeout(startWatchdog);
          if (this.activeTimer !== null) {
            window.clearTimeout(this.activeTimer);
            this.activeTimer = null;
          }
          signal?.removeEventListener('abort', onAbort);
          this.activeResolve = null;
          resolve(fallbackToCaption ? null : { tierUsed: 'browser', aborted });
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
        };
        utterance.onend = () => finish(false, false);
        utterance.onerror = () => finish(false, true);

        // If browser audio subsystem is silent/blocked and onstart never fires within 900ms, use timed captions
        startWatchdog = window.setTimeout(() => {
          if (!started && !settled) {
            window.speechSynthesis.cancel();
            finish(false, true);
          }
        }, 900);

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
        resolve({ tierUsed: 'captions', aborted: true });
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
        resolve({ tierUsed: 'captions', aborted });
      };

      const onAbort = () => finish(true);
      signal?.addEventListener('abort', onAbort, { once: true });
      this.activeResolve = () => finish(true);

      this.activeTimer = window.setTimeout(() => finish(false), durationMs);
    });
  }
}

export const demoVoiceEngine = new DemoVoiceEngine();
