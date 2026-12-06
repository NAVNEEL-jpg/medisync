# MediSync External ASR Module: AI4Bharat/Svarah + OpenAI Whisper Fine-Tuning

> **Architectural Separation (TTS vs. ASR)**
> - **Automate Demo Narrator (Text-to-Speech):** Runs with zero browser WASM/ONNX hang via [`src/lib/demoVoiceEngine.ts`](../src/lib/demoVoiceEngine.ts) and [`src/app/api/tts/narrate/route.ts`](../src/app/api/tts/narrate/route.ts), streaming pre-generated static `duo-studio` MP3s (`Andrew` + `Ava`) and 20 ranked Microsoft Edge Neural TTS S/A/B-tier voices (`msedge-tts`) including **Indian-English (`en-IN`)** hosts (`Prabhat` & `Neerja Expressive`).
> - **Patient Voice Input (Speech-to-Text / ASR):** [`openai/whisper`](https://github.com/openai/whisper) fine-tuned on [`AI4Bharat/Svarah`](https://github.com/AI4Bharat/Svarah) is **Speech-to-Text only**. Because PyTorch + CUDA Whisper weights exceed Vercel's serverless bundle budget, training and custom checkpoint hosting live in this decoupled external module and plug into [`POST /api/asr/transcribe`](../src/app/api/asr/transcribe/route.ts) via `WHISPER_ASR_ENDPOINT`.

---

## 1. Setup External Python Environment (Local GPU / Colab / Cloud VM)

```bash
cd asr-offline-module
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate

# Install PyTorch matching your CUDA toolkit (example CUDA 12.4)
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124

# Install Whisper + PEFT LoRA + Svarah dataset dependencies
pip install -r requirements.txt
```

FFmpeg is required for compressed `.m4a` / `.webm` microphone recordings.

---

## 2. Fine-Tune `openai/whisper` on `AI4Bharat/Svarah`

Modernized from [`johnanishg/Voice-to-Text`](https://github.com/johnanishg/Voice-to-Text/blob/main/README.md) with Hugging Face Hub dataset loading (`ai4bharat/Svarah`), updated Transformers `Seq2SeqTrainer` arguments (`eval_strategy`, `processing_class`), and **LoRA / PEFT (`r=16`)** so training fits cleanly on 6–8 GB VRAM GPUs (e.g., NVIDIA RTX 3050 6 GB).

### Option A — Hugging Face Dataset (`gated: auto`)

1. Accept dataset terms at `https://huggingface.co/datasets/ai4bharat/Svarah`.
2. Export your Hugging Face token (`HF_TOKEN`) and launch LoRA fine-tuning:

```bash
huggingface-cli login
python train_whisper_svarah.py --source hf --base-model openai/whisper-small --output-dir whisper_svarah_lora --epochs 3
```

### Option B — Local Extracted WAV/TXT Folder

Place 16 kHz `.wav` clips in `svarah/audio/` and matching `.txt` transcripts in `svarah/transcripts/`, then run:

```bash
python train_whisper_svarah.py --source local --audio-dir svarah/audio --transcript-dir svarah/transcripts
```

Pass `--full-finetune` on 16 GB+ VRAM GPUs if you want full un-adaptered weight tuning instead of LoRA.

---

## 3. Serve Fine-Tuned Svarah Whisper to MediSync

Run a local or cloud GPU FastAPI microservice backed by your trained adapter:

```bash
python inference_whisper_svarah.py --model-path whisper_svarah_lora --serve --port 8000
```

Then configure MediSync's Next.js `.env` (or Vercel environment variables):

```env
WHISPER_ASR_ENDPOINT=http://localhost:8000/transcribe
# Optional if running behind a bearer proxy:
# WHISPER_ASR_API_KEY=your_asr_gateway_secret
```

When `WHISPER_ASR_ENDPOINT` is unset in cloud previews, [`/api/asr/transcribe`](../src/app/api/asr/transcribe/route.ts) falls through gracefully to `OPENAI_API_KEY` (`whisper-1`), Gemini multimodal audio ASR (`GEMINI_API_KEY`), or browser `SpeechRecognition` (`lang="en-IN"`).
