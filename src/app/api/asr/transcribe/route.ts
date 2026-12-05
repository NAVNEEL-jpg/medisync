import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { CANDIDATE_MODELS } from '@/lib/gemini';
import { parseEmergencyVoiceCommand } from '@/lib/voiceCommandParser';

export const runtime = 'nodejs';

const MAX_AUDIO_BYTES = 8 * 1024 * 1024;

function isConfiguredKey(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length < 16) return false;
  const lower = trimmed.toLowerCase();
  return !lower.includes('your_') && !lower.includes('placeholder') && !lower.includes('xxxxx');
}

function buildSuccessResponse(
  mode: 'svarah-whisper' | 'openai-whisper' | 'gemini-audio-asr' | 'browser-asr-en-in',
  engineLabel: string,
  transcript: string
) {
  const cleanText = transcript.trim();
  return NextResponse.json({
    mode,
    engineLabel,
    transcript: cleanText,
    parsed: parseEmergencyVoiceCommand(cleanText),
  });
}

/**
 * Transcribes raw audio cleanly via:
 * 1) External fine-tuned AI4Bharat/Svarah Whisper server (`WHISPER_ASR_ENDPOINT`), if configured.
 * 2) OpenAI Whisper API (`OPENAI_API_KEY`), if configured.
 * 3) Gemini multimodal audio transcription (`GEMINI_API_KEY`), serverless fallback.
 */
async function transcribeAudioServerless(audioFile: File): Promise<{
  mode: 'svarah-whisper' | 'openai-whisper' | 'gemini-audio-asr';
  engineLabel: string;
  transcript: string;
} | null> {
  // Tier 1: External Svarah-tuned Whisper FastAPI endpoint (hosted outside Vercel)
  const customEndpoint = (process.env.WHISPER_ASR_ENDPOINT || '').trim();
  if (customEndpoint) {
    try {
      const forwardForm = new FormData();
      forwardForm.append('file', audioFile, audioFile.name || 'patient-command.webm');
      forwardForm.append('language', 'en');

      const headers: Record<string, string> = {};
      if (process.env.WHISPER_ASR_API_KEY) {
        headers.Authorization = `Bearer ${process.env.WHISPER_ASR_API_KEY}`;
      }

      const res = await fetch(customEndpoint, {
        method: 'POST',
        headers,
        body: forwardForm,
        signal: AbortSignal.timeout(15000),
      });

      if (res.ok) {
        const data = (await res.json()) as { text?: string; transcript?: string };
        const text = (data.text || data.transcript || '').trim();
        if (text) {
          return {
            mode: 'svarah-whisper',
            engineLabel: 'Svarah + Whisper ASR Microservice',
            transcript: text,
          };
        }
      }
    } catch {
      // Fall through cleanly to next ASR tier
    }
  }

  // Tier 2: OpenAI Whisper serverless API
  const openAiKey = process.env.OPENAI_API_KEY;
  if (isConfiguredKey(openAiKey)) {
    try {
      const formData = new FormData();
      formData.append('file', audioFile, audioFile.name || 'patient-command.webm');
      formData.append('model', 'whisper-1');
      formData.append('language', 'en');
      formData.append(
        'prompt',
        'Indian-English emergency voice command: SOS, chest pain, fell down, ambulance, emergency QR, caregiver, ER triage, high contrast.'
      );

      const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openAiKey}`,
        },
        body: formData,
        signal: AbortSignal.timeout(15000),
      });

      if (res.ok) {
        const data = (await res.json()) as { text?: string };
        const text = (data.text || '').trim();
        if (text) {
          return {
            mode: 'openai-whisper',
            engineLabel: 'OpenAI Whisper (whisper-1 · en)',
            transcript: text,
          };
        }
      }
    } catch {
      // Fall through cleanly to Gemini Audio ASR
    }
  }

  // Tier 3: Gemini multimodal audio transcription fallback
  const geminiKey = process.env.GEMINI_API_KEY;
  if (isConfiguredKey(geminiKey)) {
    try {
      const buffer = Buffer.from(await audioFile.arrayBuffer());
      const base64Audio = buffer.toString('base64');
      const mimeType = (audioFile.type || 'audio/webm').split(';')[0] || 'audio/webm';
      const ai = new GoogleGenAI({ apiKey: geminiKey });

      const audioModels = ['gemini-2.5-flash', ...CANDIDATE_MODELS];
      for (const model of audioModels) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: 'Transcribe the Indian-English spoken patient voice command verbatim into plain text only with no quotes or commentary.',
                  },
                  {
                    inlineData: {
                      mimeType,
                      data: base64Audio,
                    },
                  },
                ],
              },
            ],
            config: {
              temperature: 0.1,
            },
          });

          const text = (response.text || '').trim();
          if (text) {
            return {
              mode: 'gemini-audio-asr',
              engineLabel: `Gemini Audio ASR (${model})`,
              transcript: text,
            };
          }
        } catch {
          // Try next Gemini model
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  return null;
}

export async function POST(req: Request) {
  try {
    const contentType = (req.headers.get('content-type') || '').toLowerCase();

    // JSON mode: parses text transcript from client en-IN SpeechRecognition or sample commands
    if (contentType.includes('application/json')) {
      const body = (await req.json()) as { transcript?: string };
      const transcript = (body.transcript || '').trim();
      if (!transcript || transcript.length > 1000) {
        return NextResponse.json(
          { error: 'Please provide a concise spoken transcript (1-1000 characters).' },
          { status: 400 }
        );
      }

      return buildSuccessResponse(
        'browser-asr-en-in',
        'Indian-English Speech Parser (en-IN)',
        transcript
      );
    }

    // Multipart audio upload mode: Whisper / Svarah / Gemini Audio ASR
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const fileEntry = formData.get('audio') || formData.get('file');
      const fallbackTranscript = String(formData.get('browserTranscript') || '').trim();

      if (!(fileEntry instanceof File)) {
        if (fallbackTranscript) {
          return buildSuccessResponse(
            'browser-asr-en-in',
            'Browser SpeechRecognition (en-IN)',
            fallbackTranscript
          );
        }
        return NextResponse.json(
          { error: 'Missing recorded audio file.' },
          { status: 400 }
        );
      }

      if (fileEntry.size === 0 || fileEntry.size > MAX_AUDIO_BYTES) {
        return NextResponse.json(
          { error: 'Recorded audio must be between 1 byte and 8 MB.' },
          { status: 400 }
        );
      }

      const asrResult = await transcribeAudioServerless(fileEntry);
      if (asrResult) {
        return buildSuccessResponse(asrResult.mode, asrResult.engineLabel, asrResult.transcript);
      }

      if (fallbackTranscript) {
        return buildSuccessResponse(
          'browser-asr-en-in',
          'Browser SpeechRecognition (en-IN)',
          fallbackTranscript
        );
      }

      return NextResponse.json(
        {
          mode: 'browser-asr-fallback',
          reason:
            'No external Svarah Whisper endpoint or server ASR key active; use browser en-IN microphone or configure WHISPER_ASR_ENDPOINT.',
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { error: 'Unsupported Content-Type. Send multipart/form-data or application/json.' },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      {
        mode: 'browser-asr-fallback',
        reason: 'ASR service temporarily unavailable; falling back to local browser parser.',
      },
      { status: 200 }
    );
  }
}
