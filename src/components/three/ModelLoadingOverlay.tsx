'use client';

import React from 'react';

interface ModelLoadingOverlayProps {
  progress: number;
  active: boolean;
  label?: string;
  error?: string | null;
  onRetry?: () => void;
}

export function ModelLoadingOverlay({
  progress,
  active,
  label = 'Loading 3D model',
  error,
  onRetry,
}: ModelLoadingOverlayProps) {
  if (!active && !error) return null;

  const percentage = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div className="absolute bottom-5 left-1/2 z-30 w-[85%] max-w-xs -translate-x-1/2 rounded-xl border border-[#dbe3dd] bg-white/95 p-3 shadow-lg backdrop-blur">
      <div className="flex justify-between gap-3 text-xs font-semibold text-[#17383a]">
        <span>{error ? '3D model unavailable' : label}</span>
        {!error && <span>{percentage}%</span>}
      </div>
      {!error ? (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e4ede7]">
          <div
            className="h-full rounded-full bg-[#366f68] transition-[width] duration-200"
            style={{ width: `${percentage}%` }}
          />
        </div>
      ) : (
        <>
          <p className="mt-2 text-xs text-slate-600">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 rounded-lg bg-[#17383a] px-3 py-2 text-xs font-bold text-white hover:bg-[#244e51]"
            >
              Retry loading
            </button>
          )}
        </>
      )}
    </div>
  );
}
