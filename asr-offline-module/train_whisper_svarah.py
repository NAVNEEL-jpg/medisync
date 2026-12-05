#!/usr/bin/env python3
"""
Modernized Fine-Tuning Pipeline for OpenAI Whisper on AI4Bharat/Svarah (Indian-Accented English).
Based on johnanishg/Voice-to-Text (vtt_model/train_whisper.py) and adapted cleanly for:
  1. Direct Hugging Face `ai4bharat/Svarah` dataset loading (gated: auto -> HF_TOKEN) OR local WAV/TXT dirs.
  2. Modern Hugging Face Transformers API (`eval_strategy`, `processing_class`, `generation_config`).
  3. Memory-efficient PEFT LoRA fine-tuning (fits 6-8 GB VRAM GPUs such as RTX 3050 6GB), plus optional full fine-tuning.
  4. Strict external/offline separation from the MediSync Vercel Next.js serverless deployment.
"""

from __future__ import annotations

import argparse
import gc
import logging
import os
import random
from pathlib import Path
from typing import Dict, List, Optional

import evaluate
import librosa
import numpy as np
import soundfile as sf
import torch
from datasets import Audio, load_dataset
from peft import LoraConfig, get_peft_model
from torch.utils.data import Dataset as TorchDataset
from transformers import (
    Seq2SeqTrainer,
    Seq2SeqTrainingArguments,
    WhisperForConditionalGeneration,
    WhisperProcessor,
)

torch.backends.cudnn.benchmark = True
if torch.cuda.is_available():
    torch.backends.cuda.matmul.allow_tf32 = True

logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(message)s")
logger = logging.getLogger("svarah-whisper-train")


class LocalSvarahWavDataset(TorchDataset):
    """Dataset adapter matching johnanishg/Voice-to-Text local audio/ + transcripts/ layout."""

    def __init__(
        self,
        audio_dir: Path,
        transcript_dir: Path,
        processor: WhisperProcessor,
        files: List[str],
    ):
        self.audio_dir = audio_dir
        self.transcript_dir = transcript_dir
        self.processor = processor
        self.files = files

    def __len__(self) -> int:
        return len(self.files)

    def __getitem__(self, idx: int) -> Dict[str, torch.Tensor]:
        filename = self.files[idx]
        audio_path = self.audio_dir / filename
        transcript_path = self.transcript_dir / f"{Path(filename).stem}.txt"

        speech, sr = sf.read(str(audio_path), dtype="float32")
        if speech.ndim > 1:
            speech = np.mean(speech, axis=1)
        if sr != 16000:
            speech = librosa.resample(speech, orig_sr=sr, target_sr=16000)

        text = transcript_path.read_text(encoding="utf-8").strip() or "<|nospeech|>"
        inputs = self.processor(speech, sampling_rate=16000, return_tensors="pt")
        labels = self.processor.tokenizer(
            text, return_tensors="pt", padding=False, truncation=True, max_length=448
        )
        return {
            "input_features": inputs["input_features"].squeeze(0),
            "labels": labels["input_ids"].squeeze(0),
        }


class HFSvarahDataset(TorchDataset):
    """Hugging Face ai4bharat/Svarah streaming/cached adapter."""

    def __init__(self, hf_split, processor: WhisperProcessor):
        self.dataset = hf_split
        self.processor = processor

    def __len__(self) -> int:
        return len(self.dataset)

    def __getitem__(self, idx: int) -> Dict[str, torch.Tensor]:
        row = self.dataset[idx]
        audio_info = row["audio_filepath"] if "audio_filepath" in row else row["audio"]
        speech = np.asarray(audio_info["array"], dtype=np.float32)
        sr = int(audio_info["sampling_rate"])
        if sr != 16000:
            speech = librosa.resample(speech, orig_sr=sr, target_sr=16000)

        text = str(row.get("text") or row.get("transcript") or "<|nospeech|>").strip()
        inputs = self.processor(speech, sampling_rate=16000, return_tensors="pt")
        labels = self.processor.tokenizer(
            text, return_tensors="pt", padding=False, truncation=True, max_length=448
        )
        return {
            "input_features": inputs["input_features"].squeeze(0),
            "labels": labels["input_ids"].squeeze(0),
        }


class WhisperSpeechCollator:
    def __init__(self, processor: WhisperProcessor, model_dtype: Optional[torch.dtype] = None):
        self.processor = processor
        self.model_dtype = model_dtype

    def __call__(self, features: List[Dict[str, torch.Tensor]]) -> Dict[str, torch.Tensor]:
        input_features = [f["input_features"] for f in features]
        batch = self.processor.feature_extractor.pad(
            {"input_features": input_features}, return_tensors="pt"
        )
        if self.model_dtype is not None:
            batch["input_features"] = batch["input_features"].to(dtype=self.model_dtype)

        label_features = [{"input_ids": f["labels"]} for f in features]
        labels_batch = self.processor.tokenizer.pad(label_features, return_tensors="pt")
        labels = labels_batch["input_ids"].masked_fill(labels_batch.attention_mask.ne(1), -100)

        # Strip BOS token if tokenizer prepended it; Whisper adds decoder_start_token_id itself
        bos_id = self.processor.tokenizer.bos_token_id
        if bos_id is not None and (labels[:, 0] == bos_id).all().cpu().item():
            labels = labels[:, 1:]

        batch["labels"] = labels
        return batch


def prepare_datasets(args: argparse.Namespace, processor: WhisperProcessor):
    if args.source == "local":
        audio_dir = Path(args.audio_dir)
        transcript_dir = Path(args.transcript_dir)
        if not audio_dir.exists() or not transcript_dir.exists():
            raise FileNotFoundError(
                f"Expected local Svarah dirs at {audio_dir} and {transcript_dir}."
            )

        valid_files = [
            f.name
            for f in sorted(audio_dir.glob("*.wav"))
            if (transcript_dir / f"{f.stem}.txt").exists()
        ]
        if not valid_files:
            raise ValueError(f"No matching .wav/.txt pairs found in {audio_dir}")

        random.Random(args.seed).shuffle(valid_files)
        if args.max_samples:
            valid_files = valid_files[: args.max_samples]

        split_idx = max(1, int(len(valid_files) * 0.9))
        train_files = valid_files[:split_idx]
        val_files = valid_files[split_idx:] or valid_files[-1:]

        logger.info("Local Svarah pairs: train=%d, val=%d", len(train_files), len(val_files))
        return (
            LocalSvarahWavDataset(audio_dir, transcript_dir, processor, train_files),
            LocalSvarahWavDataset(audio_dir, transcript_dir, processor, val_files),
        )

    hf_token = args.hf_token or os.environ.get("HF_TOKEN")
    logger.info("Loading Hugging Face dataset ai4bharat/Svarah (split=test)...")
    ds = load_dataset("ai4bharat/Svarah", split="test", token=hf_token)

    audio_col = "audio_filepath" if "audio_filepath" in ds.column_names else "audio"
    ds = ds.cast_column(audio_col, Audio(sampling_rate=16000))

    if args.max_samples and args.max_samples < len(ds):
        ds = ds.shuffle(seed=args.seed).select(range(args.max_samples))

    split = ds.train_test_split(test_size=0.1, seed=args.seed)
    logger.info("HF Svarah pairs: train=%d, val=%d", len(split["train"]), len(split["test"]))
    return (
        HFSvarahDataset(split["train"], processor),
        HFSvarahDataset(split["test"], processor),
    )


def main():
    parser = argparse.ArgumentParser(
        description="Fine-tune OpenAI Whisper on AI4Bharat/Svarah for Indian-Accented English ASR"
    )
    parser.add_argument("--base-model", default="openai/whisper-small")
    parser.add_argument("--source", choices=["hf", "local"], default="hf")
    parser.add_argument("--hf-token", default=None)
    parser.add_argument("--audio-dir", default="svarah/audio")
    parser.add_argument("--transcript-dir", default="svarah/transcripts")
    parser.add_argument("--output-dir", default="whisper_svarah_lora")
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=2)
    parser.add_argument("--grad-accum", type=int, default=4)
    parser.add_argument("--lr", type=float, default=1e-4)
    parser.add_argument("--max-samples", type=int, default=None)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--full-finetune", action="store_true", help="Disable LoRA (needs >=16GB VRAM)")
    args = parser.parse_args()

    processor = WhisperProcessor.from_pretrained(args.base_model, language="English", task="transcribe")
    model = WhisperForConditionalGeneration.from_pretrained(args.base_model)
    model.generation_config.language = "english"
    model.generation_config.task = "transcribe"
    model.generation_config.forced_decoder_ids = None
    model.config.use_cache = False

    has_cuda = torch.cuda.is_available()
    use_bf16 = has_cuda and torch.cuda.is_bf16_supported()
    model_dtype = torch.bfloat16 if use_bf16 else (torch.float16 if has_cuda else torch.float32)

    if not args.full_finetune:
        lora_cfg = LoraConfig(
            r=16,
            lora_alpha=32,
            target_modules=["q_proj", "v_proj"],
            lora_dropout=0.05,
            bias="none",
        )
        model = get_peft_model(model, lora_cfg)
        model.print_trainable_parameters()

    model.to(device="cuda" if has_cuda else "cpu", dtype=model_dtype)

    train_dataset, val_dataset = prepare_datasets(args, processor)
    wer_metric = evaluate.load("wer")

    def compute_metrics(pred):
        pred_ids = pred.predictions
        label_ids = np.where(pred.label_ids == -100, processor.tokenizer.pad_token_id, pred.label_ids)
        pred_str = processor.tokenizer.batch_decode(pred_ids, skip_special_tokens=True)
        label_str = processor.tokenizer.batch_decode(label_ids, skip_special_tokens=True)
        return {"wer": round(100 * wer_metric.compute(predictions=pred_str, references=label_str), 2)}

    training_args = Seq2SeqTrainingArguments(
        output_dir=args.output_dir,
        per_device_train_batch_size=args.batch_size,
        per_device_eval_batch_size=args.batch_size,
        gradient_accumulation_steps=args.grad_accum,
        learning_rate=args.lr,
        warmup_steps=100,
        num_train_epochs=args.epochs,
        gradient_checkpointing=not args.full_finetune,
        fp16=has_cuda and not use_bf16,
        bf16=use_bf16,
        eval_strategy="steps",
        eval_steps=250,
        save_steps=500,
        logging_steps=25,
        predict_with_generate=True,
        generation_max_length=225,
        save_total_limit=2,
        load_best_model_at_end=True,
        metric_for_best_model="wer",
        greater_is_better=False,
        remove_unused_columns=False,
        report_to=[],
    )

    trainer = Seq2SeqTrainer(
        args=training_args,
        model=model,
        train_dataset=train_dataset,
        eval_dataset=val_dataset,
        data_collator=WhisperSpeechCollator(processor, model_dtype=model_dtype),
        compute_metrics=compute_metrics,
        processing_class=processor.feature_extractor,
    )

    logger.info("Starting Svarah + Whisper fine-tuning -> %s", args.output_dir)
    trainer.train()
    model.save_pretrained(args.output_dir)
    processor.save_pretrained(args.output_dir)

    if has_cuda:
        torch.cuda.empty_cache()
    gc.collect()
    logger.info("Saved Svarah fine-tuned Whisper checkpoint to %s", args.output_dir)


if __name__ == "__main__":
    main()
