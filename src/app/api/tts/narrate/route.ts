import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const runtime = 'nodejs';

interface CachedAudioEntry {
  mimeType: string;
  base64: string;
}

const AUDIO_CACHE = new Map<string, CachedAudioEntry>();
const MAX_CACHE_ITEMS = 128;

const ALLOWED_EDGE_VOICES = new Set([
  // Tier 1 (S-Tier)
  'en-US-AndrewMultilingualNeural',
  'en-US-BrianMultilingualNeural',
  'en-US-AvaMultilingualNeural',
  'en-US-EmmaMultilingualNeural',
  'en-IN-PrabhatNeural',
  'en-IN-NeerjaExpressiveNeural',
  // Tier 2 (A-Tier)
  'en-US-ChristopherNeural',
  'en-US-GuyNeural',
  'en-US-JennyNeural',
  'en-GB-RyanNeural',
  'en-GB-SoniaNeural',
  'en-US-EricNeural',
  // Tier 3 Regional
  'en-IN-NeerjaNeural',
  'en-GB-ThomasNeural',
  'en-GB-LibbyNeural',
  'en-GB-MaisieNeural',
  'en-AU-WilliamMultilingualNeural',
  'en-AU-NatashaNeural',
  'en-CA-LiamNeural',
  'en-CA-ClaraNeural',
  'en-IE-ConnorNeural',
  'en-IE-EmilyNeural',
  'en-SG-WayneNeural',
  'en-PH-JamesNeural',
  // Indian Regional Neural Voices (Assistive Mode Hi / Bn)
  'hi-IN-SwaraNeural',
  'bn-IN-TanishaaNeural',
]);

const VOICE_RESILIENCE_FALLBACKS: Partial<Record<string, string>> = {
  'en-US-AndrewMultilingualNeural': 'en-US-AndrewNeural',
  'en-IN-PrabhatNeural': 'en-US-AndrewNeural',
  'en-US-BrianMultilingualNeural': 'en-US-ChristopherNeural',
};

function escapeSsmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function pruneCacheIfNeeded() {
  if (AUDIO_CACHE.size < MAX_CACHE_ITEMS) return;
  const oldestKey = AUDIO_CACHE.keys().next().value;
  if (oldestKey) AUDIO_CACHE.delete(oldestKey);
}

/**
 * Synthesizes fast Edge Neural MP3 audio via WebSocket with bounded per-attempt timeout
 * and XML-escaped text so UI narration never stalls or blocks browser rendering.
 */
async function attemptEdgeTtsMp3(
  text: string,
  voiceName: string,
  rate = '+5%',
  timeoutMs = 4500
): Promise<{ buffer: Buffer | null; errorReason?: string }> {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 3800, synthesisTimeoutMs: timeoutMs });
  try {
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeSsmlText(text), { rate });

    const audioBuffer = await Promise.race<Buffer | null>([
      new Promise<Buffer>((resolve, reject) => {
        const chunks: Buffer[] = [];
        audioStream.on('data', (chunk: Buffer) => chunks.push(chunk));
        audioStream.on('end', () => resolve(Buffer.concat(chunks)));
        audioStream.on('error', (err: Error) => reject(err));
      }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs + 300)),
    ]);

    if (!audioBuffer || audioBuffer.length < 128) {
      return { buffer: null, errorReason: 'timeout-or-empty-stream' };
    }
    return { buffer: audioBuffer };
  } catch (err) {
    return {
      buffer: null,
      errorReason: err instanceof Error ? err.message : 'edge-tts-unknown-error',
    };
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close error
    }
  }
}

async function synthesizeEdgeTtsMp3(
  text: string,
  voiceName: string,
  rate = '+5%'
): Promise<{ buffer: Buffer; actualVoice: string } | { buffer: null; lastError: string }> {
  const primary = await attemptEdgeTtsMp3(text, voiceName, rate, 4500);
  if (primary.buffer) {
    return { buffer: primary.buffer, actualVoice: voiceName };
  }

  const fallbackVoice = VOICE_RESILIENCE_FALLBACKS[voiceName];
  if (fallbackVoice) {
    const fb = await attemptEdgeTtsMp3(text, fallbackVoice, rate, 4200);
    if (fb.buffer) {
      return { buffer: fb.buffer, actualVoice: fallbackVoice };
    }
    return { buffer: null, lastError: fb.errorReason || primary.errorReason || 'fallback-failed' };
  }

  return { buffer: null, lastError: primary.errorReason || 'primary-failed' };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      text?: string;
      voiceName?: string;
      rate?: string;
    };
    const cleanText = (body.text || '').trim();
    const chosenVoice = ALLOWED_EDGE_VOICES.has(body.voiceName || '')
      ? (body.voiceName as string)
      : 'en-US-AndrewMultilingualNeural';
    const rate = /^[-+]\d{1,2}%$/.test(body.rate || '') ? (body.rate as string) : '+5%';

    if (!cleanText || cleanText.length > 1500) {
      return NextResponse.json(
        { mode: 'browser-fallback', reason: 'Invalid narration text length.' },
        { status: 400 }
      );
    }

    const cacheKey = crypto
      .createHash('sha256')
      .update(`${chosenVoice}:${rate}:${cleanText}`)
      .digest('hex');

    const cached = AUDIO_CACHE.get(cacheKey);
    if (cached) {
      return new Response(Uint8Array.from(Buffer.from(cached.base64, 'base64')), {
        status: 200,
        headers: {
          'Content-Type': cached.mimeType,
          'Cache-Control': 'public, max-age=86400',
          'X-TTS-Engine': 'edge-tts-cached',
        },
      });
    }

    const synthResult = await synthesizeEdgeTtsMp3(cleanText, chosenVoice, rate);
    if (synthResult.buffer) {
      pruneCacheIfNeeded();
      AUDIO_CACHE.set(cacheKey, {
        mimeType: 'audio/mpeg',
        base64: synthResult.buffer.toString('base64'),
      });

      return new Response(Uint8Array.from(synthResult.buffer), {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=86400',
          'X-TTS-Engine': 'edge-tts-live',
          'X-TTS-Voice': synthResult.actualVoice,
        },
      });
    }

    return NextResponse.json(
      {
        mode: 'browser-fallback',
        reason: 'Edge Neural TTS unreachable right now; switching smoothly to local browser speech.',
        detail: synthResult.lastError,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        mode: 'browser-fallback',
        reason: 'Fallback to browser SpeechSynthesis.',
      },
      { status: 200 }
    );
  }
}
