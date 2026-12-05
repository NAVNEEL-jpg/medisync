#!/usr/bin/env python3
"""
Inference & Optional FastAPI Microservice for Fine-Tuned Svarah + Whisper ASR.
Rewrites johnanishg/Voice-to-Text/inference_whisper.py cleanly with:
  1. Automatic PEFT LoRA adapter or full merged Whisper model loading.
  2. Multi-format audio preprocessing (WAV, WEBM, M4A, MP3, OGG -> 16kHz mono).
  3. FastAPI `--serve` endpoint matching MediSync's `WHISPER_ASR_ENDPOINT` contract.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import tempfile
from pathlib import Path
from typing import Optional

import librosa
import numpy as np
import soundfile as sf
import torch
from transformers import WhisperForConditionalGeneration, WhisperProcessor


def load_whisper_svarah(model_path: str):
    """Loads either a LoRA PEFT adapter or standard fine-tuned/base Whisper checkpoint."""
    device = "cuda" if torch.cuda.is_available() else "cpu"
    torch_dtype = torch.float16 if device == "cuda" else torch.float32
    adapter_cfg = Path(model_path) / "adapter_config.json"

    if adapter_cfg.exists():
        from peft import PeftConfig, PeftModel

        peft_config = PeftConfig.from_pretrained(model_path)
        processor = WhisperProcessor.from_pretrained(model_path)
        base_model = WhisperForConditionalGeneration.from_pretrained(
            peft_config.base_model_name_or_path, torch_dtype=torch_dtype
        )
        model = PeftModel.from_pretrained(base_model, model_path)
    else:
        processor = WhisperProcessor.from_pretrained(model_path)
        model = WhisperForConditionalGeneration.from_pretrained(model_path, torch_dtype=torch_dtype)

    model.to(device)
    model.eval()
    return processor, model, device, torch_dtype


def load_audio_16k(audio_path: str, target_sr: int = 16000) -> np.ndarray:
    """Converts compressed formats via FFmpeg when needed and returns normalized 16kHz mono float32."""
    ext = Path(audio_path).suffix.lower()
    if ext in {".wav", ".flac"}:
        speech, sr = sf.read(audio_path, dtype="float32")
        if speech.ndim > 1:
            speech = np.mean(speech, axis=1)
        if sr != target_sr:
            speech = librosa.resample(speech, orig_sr=sr, target_sr=target_sr)
    else:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_wav = tmp.name
        try:
            subprocess.run(
                ["ffmpeg", "-i", audio_path, "-ar", str(target_sr), "-ac", "1", "-y", tmp_wav],
                check=True,
                capture_output=True,
            )
            speech, _ = sf.read(tmp_wav, dtype="float32")
        except (subprocess.CalledProcessError, FileNotFoundError):
            speech, _ = librosa.load(audio_path, sr=target_sr, mono=True)
        finally:
            if os.path.exists(tmp_wav):
                os.unlink(tmp_wav)

    return librosa.util.normalize(np.asarray(speech, dtype=np.float32))


def transcribe_array(
    processor: WhisperProcessor,
    model,
    speech: np.ndarray,
    device: str,
    torch_dtype: torch.dtype,
    language: str = "en",
) -> str:
    inputs = processor(speech, sampling_rate=16000, return_tensors="pt")
    features = inputs.input_features.to(device=device, dtype=torch_dtype)

    with torch.no_grad():
        predicted_ids = model.generate(
            features,
            language=language,
            task="transcribe",
            do_sample=False,
            max_length=256,
        )

    return processor.batch_decode(predicted_ids, skip_special_tokens=True)[0].strip()


def run_serve_mode(model_path: str, host: str, port: int):
    from fastapi import FastAPI, File, Form, UploadFile
    import uvicorn

    processor, model, device, torch_dtype = load_whisper_svarah(model_path)
    app = FastAPI(title="MediSync Svarah + Whisper ASR Service")

    @app.get("/health")
    def health():
        return {"status": "ok", "model_path": model_path, "device": device}

    @app.post("/transcribe")
    async def transcribe_endpoint(
        file: UploadFile = File(...),
        language: Optional[str] = Form("en"),
    ):
        suffix = Path(file.filename or "audio.webm").suffix or ".webm"
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(await file.read())
            tmp_path = tmp.name

        try:
            speech = load_audio_16k(tmp_path)
            text = transcribe_array(processor, model, speech, device, torch_dtype, language or "en")
            return {"text": text, "language": language or "en", "model": model_path}
        finally:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)

    uvicorn.run(app, host=host, port=port)


def main():
    parser = argparse.ArgumentParser(description="Svarah + Whisper ASR Inference & HTTP Service")
    parser.add_argument("--model-path", default="whisper_svarah_lora")
    parser.add_argument("--audio", help="Transcribe a single audio file (WAV/WEBM/M4A/MP3)")
    parser.add_argument("--test-samples", action="store_true", help="Batch test local Svarah samples")
    parser.add_argument("--serve", action="store_true", help="Expose FastAPI /transcribe server")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()

    if args.serve:
        run_serve_mode(args.model_path, args.host, args.port)
        return

    processor, model, device, torch_dtype = load_whisper_svarah(args.model_path)

    if args.audio:
        speech = load_audio_16k(args.audio)
        text = transcribe_array(processor, model, speech, device, torch_dtype)
        print(json.dumps({"audio": args.audio, "transcript": text}, indent=2))
        return

    audio_dir = Path("svarah/audio")
    transcript_dir = Path("svarah/transcripts")
    if not audio_dir.exists():
        print(f"No sample audio directory found at {audio_dir}. Pass --audio or --serve.")
        return

    results = []
    for wav in sorted(audio_dir.glob("*.wav"))[:5]:
        speech = load_audio_16k(str(wav))
        pred = transcribe_array(processor, model, speech, device, torch_dtype)
        gt_path = transcript_dir / f"{wav.stem}.txt"
        results.append(
            {
                "file": wav.name,
                "predicted": pred,
                "ground_truth": gt_path.read_text(encoding="utf-8").strip() if gt_path.exists() else "",
            }
        )

    Path("inference_results.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
