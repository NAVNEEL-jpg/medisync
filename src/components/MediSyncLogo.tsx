'use client';

import React from 'react';

interface MediSyncLogoProps {
  /** Size of the logo icon in px — always square with asymmetric CareLink squircle corners */
  size?: number;
  /** Show the wordmark "MediSync CareLink" next to the icon (default: true) */
  showWordmark?: boolean;
  /** Subtitle text below the wordmark. Pass null to hide. */
  subtitle?: string | null;
  /** Override for the subtitle text colour */
  subtitleClass?: string;
  /** Wordmark colour override */
  wordmarkClass?: string;
  /** Render for dark pine surfaces */
  inverted?: boolean;
  className?: string;
}

/**
 * CareLink Botanical Clinical Brand Mark & Dual-Font Wordmark.
 * Asymmetric squircle (14px 14px 14px 5px) in Deep Pine (#17383a) housing
 * the silhouette mark in Warm Cream (#f2f6ef) with an Emergency Coral (#df6657) medical cross.
 */
export function MediSyncLogo({
  size = 40,
  showWordmark = true,
  subtitle = 'Technology That Cares. Healthcare That Reaches Everyone.',
  subtitleClass,
  wordmarkClass,
  inverted = false,
  className = '',
}: MediSyncLogoProps) {
  const defaultWordmark = inverted
    ? 'font-display font-bold text-[17px] tracking-tight text-[#f2eee4]'
    : 'font-display font-bold text-[17px] tracking-tight text-[#17383a]';
  const defaultCareLink = inverted
    ? 'font-serif italic text-[19px] font-normal text-[#9ad0c6] leading-none'
    : 'font-serif italic text-[19px] font-normal text-[#366f68] leading-none';
  const defaultSubtitle = inverted
    ? 'text-[11px] text-[#b4ccc8] font-medium'
    : 'text-[11px] text-[#536b60] font-medium';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className="shrink-0 flex items-center justify-center rounded-[14px_14px_14px_5px] overflow-hidden border border-[#17383a]/15"
        style={{ width: size, height: size, backgroundColor: '#17383a' }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 64 64"
          fill="none"
          width={size}
          height={size}
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="18" fill="#17383a" />
          <path
            d="M32 13c-7.5 0-13.5 5.8-13.5 13v17.5c0 4.4 3.5 7.9 7.9 7.9h11.2c4.4 0 7.9-3.5 7.9-7.9V26c0-7.2-6-13-13.5-13Z"
            stroke="#f2f6ef"
            strokeWidth="3.4"
          />
          <path
            d="M32 30v12M26 36h12"
            stroke="#df6657"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="32" cy="24" r="2.2" fill="#f2f6ef" />
        </svg>
      </div>

      {showWordmark && (
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className={wordmarkClass || defaultWordmark}>MediSync</span>
            <span className={defaultCareLink}>CareLink</span>
          </div>
          {subtitle && (
            <p className={`${subtitleClass || defaultSubtitle} block leading-tight mt-0.5 truncate max-w-[320px]`}>
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
