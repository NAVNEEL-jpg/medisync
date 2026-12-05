'use client';

import React from 'react';

interface CareLinkFallbackSvgProps {
  mode?: 'standby' | 'sos' | 'fall' | 'offline' | 'revoked';
  bpm?: number;
  spo2?: number;
  batteryLevel?: number;
  compact?: boolean;
  label?: string;
}

/**
 * Lightweight botanical-clinical SVG twin of the CareLink pendant.
 * Shown instantaneously while the GLB streams, and used as a WCAG AAA High Contrast
 * or WebGL-unavailable fallback without losing live status or vitals feedback.
 */
export function CareLinkFallbackSvg({
  mode = 'standby',
  bpm = 74,
  spo2 = 98,
  batteryLevel = 84,
  compact = false,
  label,
}: CareLinkFallbackSvgProps) {
  const accent =
    mode === 'sos' || mode === 'revoked'
      ? '#df6657'
      : mode === 'fall'
      ? '#dfa345'
      : mode === 'offline'
      ? '#7f9389'
      : '#366f68';

  const statusText =
    mode === 'sos'
      ? 'SOS ALERT'
      : mode === 'fall'
      ? 'FALL CHK'
      : mode === 'offline'
      ? 'OFFLINE'
      : mode === 'revoked'
      ? 'REVOKED'
      : 'READY';

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center select-none relative"
      role="img"
      aria-label={`CareLink Wearable Pendant schematic showing status ${statusText}`}
    >
      <svg
        viewBox="0 0 220 260"
        className={compact ? 'w-32 h-40 drop-shadow-sm' : 'w-48 h-60 drop-shadow-md'}
      >
        {/* Top Lanyard Strap */}
        <path
          d="M84,10 C84,0 136,0 136,10 L132,38 L88,38 Z"
          fill="#264b4c"
        />
        <rect x="97" y="34" width="26" height="12" rx="4" fill="#bacbc1" stroke="#17383a" strokeWidth="1.5" />

        {/* Pendant White Enclosure */}
        <rect
          x="45"
          y="42"
          width="130"
          height="194"
          rx="28"
          fill="#fafbf8"
          stroke="#17383a"
          strokeWidth="3"
        />
        <rect
          x="53"
          y="50"
          width="114"
          height="178"
          rx="22"
          fill="#f5f7f4"
          stroke="#dbe3dd"
          strokeWidth="1.5"
        />

        {/* Clear OLED Viewport & Screen */}
        <rect x="65" y="64" width="90" height="58" rx="10" fill="#102e31" stroke="#366f68" strokeWidth="2" />
        <text
          x="110"
          y="83"
          textAnchor="middle"
          fill={accent === '#df6657' ? '#ff9f94' : '#9ad0c6'}
          fontSize="10"
          fontFamily="monospace"
          fontWeight="bold"
        >
          {statusText}
        </text>
        <text
          x="110"
          y="102"
          textAnchor="middle"
          fill="#f2eee4"
          fontSize="13"
          fontFamily="sans-serif"
          fontWeight="bold"
        >
          {mode === 'offline' ? '-- BPM' : `${bpm} BPM`}
        </text>
        <text
          x="110"
          y="116"
          textAnchor="middle"
          fill="#c7dfd5"
          fontSize="9"
          fontFamily="monospace"
        >
          {mode === 'offline' ? 'WAIT SYNC' : `SpO2 ${spo2}% · ${batteryLevel}%`}
        </text>

        {/* Speaker Grille */}
        <g fill="#536b60" opacity="0.65">
          <circle cx="98" cy="136" r="2" />
          <circle cx="110" cy="136" r="2" />
          <circle cx="122" cy="136" r="2" />
        </g>

        {/* Tactile Red SOS Button */}
        <circle cx="110" cy="178" r="27" fill="#edf2ed" stroke="#bacbc1" strokeWidth="2" />
        <circle cx="110" cy="178" r="21" fill={accent} stroke="#9b2c1f" strokeWidth="2" />
        <text
          x="110"
          y="182"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="12"
          fontFamily="sans-serif"
          fontWeight="bold"
          letterSpacing="1"
        >
          SOS
        </text>

        {/* Bottom USB-C Cutout */}
        <rect x="99" y="232" width="22" height="5" rx="2.5" fill="#536b60" />
      </svg>

      {label && (
        <span className="mt-1 text-[11px] font-mono text-[#536b60] font-semibold">
          {label}
        </span>
      )}
    </div>
  );
}
