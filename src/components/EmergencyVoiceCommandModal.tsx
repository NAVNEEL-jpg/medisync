'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Mic,
  Square,
  X,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Volume2,
  Send,
  ShieldAlert,
  ArrowRight,
  Cpu,
} from 'lucide-react';
import {
  INDIAN_ENGLISH_SAMPLE_COMMANDS,
  ParsedVoiceCommand,
  parseEmergencyVoiceCommand,
} from '@/lib/voiceCommandParser';
import { useTelemetry } from '@/context/TelemetryContext';
import { useAssistive } from '@/context/AssistiveContext';
import { useAutonomousDemo } from '@/context/AutonomousDemoContext';

interface BrowserSpeechRecognitionAlternative {
  transcript?: string;
}

interface BrowserSpeechRecognitionResult {
  0?: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
}

interface EmergencyVoiceCommandModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EmergencyVoiceCommandModal({
  isOpen,
  onClose,
}: EmergencyVoiceCommandModalProps) {
  const router = useRouter();
  const { triggerSos, setScenarioId } = useTelemetry();
  const { prefs, setHighContrast, setLanguage } = useAssistive();
  const { startDemo, stopDemo } = useAutonomousDemo();

  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptInput, setTranscriptInput] = useState('');
  const [engineBadge, setEngineBadge] = useState('Whisper / Indian-English ASR Ready');
  const [statusMessage, setStatusMessage] = useState('');
  const [parsedResult, setParsedResult] = useState<ParsedVoiceCommand | null>(null);
  const [executedMessage, setExecutedMessage] = useState('');
  const [wasOpen, setWasOpen] = useState(isOpen);

  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) {
      setIsListening(false);
      setIsTranscribing(false);
    }
  }

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const browserTranscriptRef = useRef('');
  const audioChunksRef = useRef<Blob[]>([]);

  const cleanupCapture = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore recorder stop errors
      }
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      cleanupCapture();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      cleanupCapture();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const executeParsedCommand = async (cmd: ParsedVoiceCommand) => {
    setExecutedMessage('');
    switch (cmd.intent) {
      case 'TRIGGER_SOS': {
        await triggerSos({
          patientId: 'MS-IND-89421',
          patientName: 'Rajesh Sharma (Voice SOS)',
          reason: `Voice Command: "${cmd.normalizedTranscript}"`,
        });
        setScenarioId('manual-sos');
        setExecutedMessage(
          'Emergency SOS dispatched and Caregiver/ER feeds updated. Opening live console...'
        );
        router.push('/simulation');
        break;
      }
      case 'SUSPECTED_FALL': {
        setScenarioId('suspected-fall');
        setExecutedMessage(
          '10-second Fall Check protocol activated across CareLink pod and dashboards.'
        );
        router.push('/simulation');
        break;
      }
      case 'TOGGLE_HIGH_CONTRAST': {
        setHighContrast(!prefs.highContrast);
        setExecutedMessage(
          !prefs.highContrast
            ? 'WCAG AAA High Contrast enabled.'
            : 'Botanical palette restored.'
        );
        break;
      }
      case 'SWITCH_LANGUAGE': {
        const lang = cmd.languageTarget || 'en';
        setLanguage(lang);
        setExecutedMessage(`Assistive interface language switched to ${lang.toUpperCase()}.`);
        break;
      }
      case 'START_AUTOMATE': {
        onClose();
        startDemo(0);
        break;
      }
      case 'STOP_AUTOMATE': {
        stopDemo();
        setExecutedMessage('Automate demo playback stopped.');
        break;
      }
      default: {
        if (cmd.route) {
          setExecutedMessage(`Opening ${cmd.route}...`);
          router.push(cmd.route);
        } else {
          setExecutedMessage(cmd.actionSummary);
        }
      }
    }
  };

  const analyzeTranscriptText = async (rawText: string, autoExecute = false) => {
    const clean = rawText.trim();
    if (!clean) return;
    setIsTranscribing(true);
    setExecutedMessage('');
    setStatusMessage('Analyzing Indian-English voice command...');

    try {
      const res = await fetch('/api/asr/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: clean }),
      });

      const data = (await res.json()) as {
        engineLabel?: string;
        transcript?: string;
        parsed?: ParsedVoiceCommand;
      };

      const parsed = data.parsed || parseEmergencyVoiceCommand(clean);
      setEngineBadge(data.engineLabel || 'Indian-English Speech Parser (en-IN)');
      setParsedResult(parsed);
      setStatusMessage('Emergency voice command parsed cleanly.');

      if (autoExecute) {
        await executeParsedCommand(parsed);
      }
    } catch {
      const fallback = parseEmergencyVoiceCommand(clean);
      setEngineBadge('Local Emergency Command Parser');
      setParsedResult(fallback);
      setStatusMessage('Parsed locally with instant safety matcher.');
      if (autoExecute) {
        await executeParsedCommand(fallback);
      }
    } finally {
      setIsTranscribing(false);
    }
  };

  const submitRecordedBlob = async (blob: Blob) => {
    setIsTranscribing(true);
    setStatusMessage('Transcribing spoken command via Whisper / Svarah ASR pipeline...');

    try {
      const formData = new FormData();
      formData.append('audio', blob, 'patient-command.webm');
      if (browserTranscriptRef.current.trim()) {
        formData.append('browserTranscript', browserTranscriptRef.current.trim());
      }

      const res = await fetch('/api/asr/transcribe', {
        method: 'POST',
        body: formData,
      });

      const data = (await res.json()) as {
        mode?: string;
        engineLabel?: string;
        transcript?: string;
        parsed?: ParsedVoiceCommand;
        reason?: string;
      };

      if (data.transcript && data.parsed) {
        setTranscriptInput(data.transcript);
        setParsedResult(data.parsed);
        setEngineBadge(data.engineLabel || 'Indian-English ASR');
        setStatusMessage('Voice transcribed cleanly. Ready to run command.');
      } else if (browserTranscriptRef.current.trim()) {
        await analyzeTranscriptText(browserTranscriptRef.current.trim());
      } else {
        setEngineBadge('Browser / Sample Command Fallback');
        setStatusMessage(
          data.reason ||
            'Could not detect clear speech or server ASR key. Type a command or select a preset below.'
        );
      }
    } catch {
      if (browserTranscriptRef.current.trim()) {
        await analyzeTranscriptText(browserTranscriptRef.current.trim());
      } else {
        setStatusMessage('Network interrupted during ASR upload; try typing or a quick command.');
      }
    } finally {
      setIsTranscribing(false);
    }
  };

  const startVoiceCapture = async () => {
    setExecutedMessage('');
    setParsedResult(null);
    browserTranscriptRef.current = '';
    audioChunksRef.current = [];
    setStatusMessage('Listening for Indian-English emergency speech (en-IN)...');

    const speechWin = window as SpeechRecognitionWindow;
    const SpeechRec = speechWin.SpeechRecognition || speechWin.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'en-IN';
        rec.continuous = false;
        rec.interimResults = true;
        rec.onresult = (ev) => {
          const joined = Array.from(ev.results)
            .map((r) => r[0]?.transcript || '')
            .join(' ')
            .trim();
          browserTranscriptRef.current = joined;
          setTranscriptInput(joined);
        };
        rec.onerror = () => {
          // Audio recorder path still proceeds cleanly
        };
        rec.start();
        recognitionRef.current = rec;
      } catch {
        // Ignore browser SpeechRecognition setup error
      }
    }

    if (navigator.mediaDevices && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const chunks = audioChunksRef.current;
          stream.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
          setIsListening(false);
          if (chunks.length > 0) {
            const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
            void submitRecordedBlob(blob);
          } else if (browserTranscriptRef.current.trim()) {
            void analyzeTranscriptText(browserTranscriptRef.current.trim());
          }
        };

        recorder.start();
        setIsListening(true);
        return;
      } catch {
        // No physical mic or denied; fall back to SpeechRecognition if active or clean prompt
        if (recognitionRef.current) {
          setIsListening(true);
          return;
        }
        setStatusMessage(
          'Microphone not available in this browser session. Type a spoken phrase or tap a sample command below.'
        );
      }
    } else if (recognitionRef.current) {
      setIsListening(true);
    } else {
      setStatusMessage(
        'Direct mic capture unavailable here — test the Indian-English ASR parser with a phrase below.'
      );
    }
  };

  const stopVoiceCapture = () => {
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else if (browserTranscriptRef.current.trim()) {
      void analyzeTranscriptText(browserTranscriptRef.current.trim());
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-sos-title"
      data-demo-target="voice-cmd-modal"
      className="fixed inset-0 z-[80] bg-[#102e31]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-[26px] bg-[#fafbf8] border border-[#dbe3dd] shadow-2xl overflow-hidden text-[#17383a]">
        {/* Header */}
        <div className="bg-[#102e31] text-[#f2eee4] px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#df6657] text-white flex items-center justify-center shrink-0">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="voice-sos-title" className="text-[17px] font-bold font-display">
                  Patient Voice Command · Indian-English ASR
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/10 text-[#9ad0c6] border border-white/15">
                  Whisper / Svarah Ready
                </span>
              </div>
              <p className="text-[12px] text-[#c7dfd5] mt-0.5">
                Speak emergencies hands-free (en-IN Speech-to-Text), separated cleanly from the Automate TTS narrator.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice command console"
            data-demo-target="voice-cmd-close"
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#f2eee4] transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Architecture Role Pill */}
          <div className="rounded-xl bg-[#edf2ed] border border-[#dbe3dd] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#17383a]">
              <Cpu className="w-3.5 h-3.5 text-[#366f68]" />
              ASR Engine: <strong className="text-[#366f68]">{engineBadge}</strong>
            </span>
            <span className="inline-flex items-center gap-1 text-[#536b60]">
              <Volume2 className="w-3.5 h-3.5 text-[#df6657]" />
              Offline Svarah Whisper fine-tuning documented in{' '}
              <code className="font-mono text-[#17383a]">asr-offline-module/</code>
            </span>
          </div>

          {/* Primary Mic Control + Text Command Bar */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-demo-target="voice-cmd-mic"
              onClick={isListening ? stopVoiceCapture : startVoiceCapture}
              disabled={isTranscribing}
              className={`min-h-[46px] px-4 py-2.5 rounded-xl font-bold text-[13px] inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0 shadow-xs ${
                isListening
                  ? 'bg-[#df6657] text-white animate-pulse'
                  : 'bg-[#17383a] hover:bg-[#102e31] text-[#f2eee4]'
              } disabled:opacity-50`}
            >
              {isListening ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop &amp; Transcribe</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>Speak Command (en-IN)</span>
                </>
              )}
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void analyzeTranscriptText(transcriptInput, false);
              }}
              className="flex-1 flex gap-2"
            >
              <input
                type="text"
                data-demo-target="voice-cmd-input"
                value={transcriptInput}
                onChange={(e) => setTranscriptInput(e.target.value)}
                placeholder='Say or type e.g. "Help SOS chest pain" or "I fell down"'
                aria-label="Spoken emergency command transcript"
                className="flex-1 min-h-[46px] px-3.5 rounded-xl border border-[#bacbc1] bg-white text-[13px] text-[#17383a] placeholder:text-[#7c9085] focus:outline-none focus:border-[#366f68]"
              />
              <button
                type="submit"
                data-demo-target="voice-cmd-parse-btn"
                disabled={isTranscribing || !transcriptInput.trim()}
                className="min-h-[46px] px-3.5 rounded-xl bg-[#366f68] hover:bg-[#2a5953] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Parse</span>
              </button>
            </form>
          </div>

          {statusMessage && (
            <p className="text-[12px] text-[#536b60] font-medium px-1">{statusMessage}</p>
          )}

          {/* Quick Indian-English Emergency Phrase Presets */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#536b60]">
              Quick Indian-English ASR Command Samples
            </p>
            <div className="flex flex-wrap gap-1.5">
              {INDIAN_ENGLISH_SAMPLE_COMMANDS.map((sample, idx) => (
                <button
                  key={sample}
                  type="button"
                  data-demo-target={`voice-sample-${idx}`}
                  onClick={() => {
                    setTranscriptInput(sample);
                    void analyzeTranscriptText(sample, false);
                  }}
                  className="text-[11.5px] px-2.5 py-1.5 rounded-full bg-white hover:bg-[#edf2ed] border border-[#dbe3dd] text-[#17383a] font-medium transition cursor-pointer text-left"
                >
                  &ldquo;{sample}&rdquo;
                </button>
              ))}
            </div>
          </div>

          {/* Parsed Intent Preview & Execution Box */}
          {parsedResult && (
            <div
              data-demo-target="voice-parsed-card"
              className={`rounded-2xl p-4 border space-y-3 ${
                parsedResult.severity === 'CRITICAL'
                  ? 'bg-[#fff3f1] border-[#e8a39a]'
                  : parsedResult.severity === 'WARN'
                  ? 'bg-[#fff9eb] border-[#ecd08b]'
                  : 'bg-[#edf5f1] border-[#b7d6c8]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {parsedResult.severity === 'CRITICAL' ? (
                      <ShieldAlert className="w-4 h-4 text-[#b93829]" />
                    ) : parsedResult.severity === 'WARN' ? (
                      <AlertTriangle className="w-4 h-4 text-[#a16207]" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-[#366f68]" />
                    )}
                    <h3 className="text-[14px] font-bold text-[#17383a]">
                      {parsedResult.title}
                    </h3>
                  </div>
                  <p className="text-[12px] text-[#536b60]">{parsedResult.actionSummary}</p>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                    parsedResult.severity === 'CRITICAL'
                      ? 'bg-[#df6657] text-white'
                      : parsedResult.severity === 'WARN'
                      ? 'bg-amber-200 text-amber-900'
                      : 'bg-[#366f68] text-white'
                  }`}
                >
                  {parsedResult.intent}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-mono text-[#536b60]">
                  Heard: &ldquo;{parsedResult.normalizedTranscript}&rdquo;
                </span>

                <button
                  type="button"
                  data-demo-target="voice-execute-btn"
                  onClick={() => void executeParsedCommand(parsedResult)}
                  className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#17383a] hover:bg-[#102e31] text-[#f2eee4] text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <span>Execute Action</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {executedMessage && (
            <div
              role="status"
              data-demo-target="voice-executed-banner"
              className="rounded-xl bg-[#163638] text-[#f2eee4] px-3.5 py-2.5 text-[12px] font-semibold flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#9ad0c6] shrink-0" />
              <span>{executedMessage}</span>
            </div>
          )}

          <div className="pt-1 border-t border-[#dbe3dd] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#536b60]">
            <span>Server routes run cleanly on Vercel; heavy LoRA fine-tuning is decoupled.</span>
            <Link
              href="/architecture"
              onClick={onClose}
              className="font-semibold text-[#366f68] hover:underline"
            >
              View Voice &amp; ESP32 Architecture →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
