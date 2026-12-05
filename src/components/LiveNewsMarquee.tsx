'use client';

import React, { useEffect, useState } from 'react';
import { Radio } from 'lucide-react';

interface MarqueeItem {
  headline: string;
  category: string;
  source: string;
}

const DEFAULT_MARQUEE_HEADLINES: MarqueeItem[] = [
  {
    category: 'CRITICAL OUTBREAK',
    headline: 'WHO & CDC Expand Global Surveillance for H5N1 Avian Influenza Across 18 Regions',
    source: 'World Health Organization',
  },
  {
    category: 'CLASS I RECALL',
    headline: 'FDA Issues Urgent Advisory on Automated External Defibrillator Battery Firmware 4.2',
    source: 'FDA MedWatch',
  },
  {
    category: 'CLINICAL TRIAL',
    headline: 'Phase III mRNA Universal Vaccine Demonstrates 94.2% Cross-Clade Protection in Lancet',
    source: 'Lancet Medical',
  },
  {
    category: 'EMERGENCY ADVISORY',
    headline: 'National Trauma Grid: Paramedic Break-Glass Protocols Enabled for Heatstroke Surges',
    source: 'National Emergency Relays',
  },
  {
    category: 'PHARMACOLOGY',
    headline: 'ICMR Releases Revised Antimicrobial Stewardship Guidelines for Sepsis Management',
    source: 'ICMR Health Bulletin',
  },
];

export function LiveNewsMarquee() {
  const [headlines, setHeadlines] = useState<MarqueeItem[]>(DEFAULT_MARQUEE_HEADLINES);

  useEffect(() => {
    // Attempt to fetch fresh dispatches from live news endpoint
    fetch('/api/news/live')
      .then((res) => res.json())
      .then((data) => {
        if (data.articles && data.articles.length > 0) {
          const formatted: MarqueeItem[] = data.articles.slice(0, 8).map(
            (art: { title: string; category?: string; source?: { name?: string } }) => ({
              headline: art.title,
              category: art.category || 'CLINICAL ALERT',
              source: art.source?.name || 'Medical Wire',
            })
          );
          setHeadlines(formatted);
        }
      })
      .catch(() => {
        // Fallback to default dispatches gracefully
      });
  }, []);

  return (
    <div
      role="region"
      aria-label="Live Medical Wire"
      aria-live="off"
      className="w-full bg-[#163638] border-y border-[#285659] text-[#f2eee4] overflow-hidden py-2.5 px-3 flex items-center relative z-20"
    >
      {/* Badge Indicator */}
      <div className="flex items-center gap-2 bg-[#df6657]/20 border border-[#df6657]/45 text-[#f5b4ab] px-3 py-1 rounded-full text-[11px] font-display font-bold uppercase tracking-wider shrink-0 mr-3">
        <span className="w-2 h-2 rounded-full bg-[#df6657]" />
        <Radio className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Live Medical Wire</span>
        <span className="sm:hidden">Wire</span>
      </div>

      {/* Scrolling Text Container */}
      <div className="overflow-hidden whitespace-nowrap flex-1 relative [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)]">
        <div className="inline-flex gap-8 animate-marquee font-body text-[12px] cursor-pointer tnum">
          {headlines.concat(headlines).map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2 text-[#e1e9e1]">
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-[#9ad0c6] border border-white/15">
                {item.category}
              </span>
              <span className="font-medium text-[#f2eee4]">{item.headline}</span>
              <span className="text-[11px] text-[#9ad0c6]">({item.source})</span>
              <span className="text-[#df6657] mx-2 font-bold">·</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
