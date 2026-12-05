import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const runtime = 'nodejs';

interface CachedAudioEntry {
  mimeType: string;
  base64: string;
  createdAt: number;
}

const AUDIO_CACHE = new Map<string, CachedAudioEntry>();
const MAX_CACHE_ITEMS = 64;

const SUPPORTED_VOICES = new Set(['Aoede', 'Kore', 'Puck', 'Charon', 'Fenrir']);

/**
 * Wraps raw linear PCM (audio/L16) bytes in a standard 44-byte RIFF/WAVE header
 * so HTMLAudioElement and Web Audio can play Gemini TTS output directly in all browsers.
 */
function wrapPcmWithWavHeader(
  pcmBytes: Buffer,
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBytes.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM subchunk size
  header.writeUInt16LE(1, 20); // Linear PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBytes.length, 40);

  return Buffer.concat([header, pcmBytes]);
}

function parseSampleRateFromMime(mimeType: string): number {
  const match = mimeType.match(/rate=(\d+)/i);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000) {
      return parsed;
    }
  }
  return 24000;
}

function isGeminiKeyLikelyConfigured(rawKey: string | undefined): rawKey is string {
  if (!rawKey) return false;
  const clean = rawKey.trim();
  if (clean.length < 16) return false;
  const lower = clean.toLowerCase();
  if (lower.includes('your_') || lower.includes('placeholder') || lower.includes('xxxxx')) {
    return false;
  }
  return true;
}

function pruneCacheIfNeeded() {
  if (AUDIO_CACHE.size < MAX_CACHE_ITEMS) return;
  const oldestKey = AUDIO_CACHE.keys().next().value;
  if (oldestKey) {
    AUDIO_CACHE.delete(oldestKey);
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { text?: string; voiceName?: string };
    const cleanText = (body.text || '').trim();
    const chosenVoice = SUPPORTED_VOICES.has(body.voiceName || '')
      ? (body.voiceName as string)
      : 'Kore';

    if (!cleanText || cleanText.length > 1500) {
      return NextResponse.json(
        { mode: 'browser-fallback', reason: 'Invalid narration length.' },
        { status: 400 }
      );
    }

    const cacheKey = crypto
      .createHash('sha256')
      .update(`en-IN:${chosenVoice}:${cleanText}`)
      .digest('hex');

    const cached = AUDIO_CACHE.get(cacheKey);
    if (cached) {
      return new Response(Uint8Array.from(Buffer.from(cached.base64, 'base64')), {
        status: 200,
        headers: {
          'Content-Type': cached.mimeType,
          'Cache-Control': 'public, max-age=3600',
          'X-TTS-Tier': 'neural-cached',
        },
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!isGeminiKeyLikelyConfigured(apiKey)) {
      return NextResponse.json(
        {
          mode: 'browser-fallback',
          reason: 'GEMINI_API_KEY not configured for server neural TTS.',
        },
        { status: 200 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    for (const model of ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts']) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              parts: [
                {
                  text: `Read calmly, clearly, and naturally in warm Indian-English (en-IN) healthcare demo narration without adding extra words:\n${cleanText}`,
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: chosenVoice },
              },
            },
          },
        });

        const part = response?.candidates?.[0]?.content?.parts?.[0];
        const inlineData = part?.inlineData;
        if (!inlineData?.data) continue;

        const rawBytes = Buffer.from(inlineData.data, 'base64');
        const rawMime = (inlineData.mimeType || 'audio/L16').toLowerCase();

        let finalBytes: Uint8Array = rawBytes;
        let finalMime = rawMime.split(';')[0] || 'audio/wav';

        if (rawMime.includes('l16') || rawMime.includes('pcm')) {
          const sampleRate = parseSampleRateFromMime(rawMime);
          finalBytes = wrapPcmWithWavHeader(rawBytes, sampleRate, 1, 16);
          finalMime = 'audio/wav';
        }

        pruneCacheIfNeeded();
        AUDIO_CACHE.set(cacheKey, {
          mimeType: finalMime,
          base64: Buffer.from(finalBytes).toString('base64'),
          createdAt: Date.now(),
        });

        return new Response(Uint8Array.from(finalBytes), {
          status: 200,
          headers: {
            'Content-Type': finalMime,
            'Cache-Control': 'public, max-age=3600',
            'X-TTS-Tier': 'neural-live',
          },
        });
      } catch {
        // Continue to next neural model or fall through cleanly to Tier 2
      }
    }

    // Return 200 fallback descriptor so Tier 2 speechSynthesis triggers cleanly with zero console errors
    return NextResponse.json(
      {
        mode: 'browser-fallback',
        reason: 'Neural TTS quota or authentication unavailable; switching to Tier 2 browser voice.',
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        mode: 'browser-fallback',
        reason: 'Unexpected TTS route condition; using local voice engine.',
      },
      { status: 200 }
    );
  }
}
