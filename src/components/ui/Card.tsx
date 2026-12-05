'use client';

import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  interactive?: boolean;
  staggerIndex?: number;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

const paddingStyles = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  children,
  className = '',
  hover = true,
  interactive = false,
  staggerIndex,
  padding = 'md',
  onClick,
}: CardProps) {
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      onClick={onClick}
      className={`
        bg-[#fafbf8] rounded-[18px]
        border border-[#dbe3dd]
        shadow-[var(--shadow-sm)]
        ${paddingStyles[padding]}
        ${hover ? 'card-hover' : ''}
        ${interactive || onClick ? 'press-scale cursor-pointer' : ''}
        ${staggerIndex !== undefined ? 'stagger-child' : ''}
        ${className}
      `.trim()}
      style={
        staggerIndex !== undefined
          ? ({ '--stagger-index': staggerIndex } as React.CSSProperties)
          : undefined
      }
    >
      {children}
    </Tag>
  );
}

/* Deep Pine Contrast Card Variant for Auth & Console Panels */
interface DarkCardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  interactive?: boolean;
  selected?: boolean;
  onClick?: () => void;
}

export function DarkCard({
  children,
  className = '',
  hover = false,
  interactive = false,
  selected = false,
  onClick,
}: DarkCardProps) {
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      onClick={onClick}
      className={`
        rounded-[18px] border
        transition-all duration-[var(--duration-fast)]
        ${
          selected
            ? 'bg-[#204c4e] border-[#72aaa0]/60 ring-1 ring-[#72aaa0]/30'
            : 'bg-white/[0.05] border-white/15 hover:border-white/25'
        }
        ${hover ? 'card-hover' : ''}
        ${interactive || onClick ? 'press-scale cursor-pointer' : ''}
        ${className}
      `.trim()}
    >
      {children}
    </Tag>
  );
}
