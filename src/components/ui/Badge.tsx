'use client';

import React from 'react';

type BadgeVariant = 'info' | 'success' | 'warning' | 'danger' | 'neutral' | 'primary';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string; dot: string }> = {
  info: {
    bg: 'bg-[#e7f1ee] border-[#c7dfd5]',
    text: 'text-[#17383a]',
    dot: 'bg-[#366f68]',
  },
  success: {
    bg: 'bg-[#e5f1ec] border-[#b5d9ca]',
    text: 'text-[#164e3e]',
    dot: 'bg-[#1f6b56]',
  },
  warning: {
    bg: 'bg-[#fef3c7] border-[#f2cf79]',
    text: 'text-[#854d0e]',
    dot: 'bg-[#dfa345]',
  },
  danger: {
    bg: 'bg-[#f5e4dc] border-[#f2b7ad]',
    text: 'text-[#9b2c1f]',
    dot: 'bg-[#df6657]',
  },
  neutral: {
    bg: 'bg-[#edf2ed] border-[#dbe3dd]',
    text: 'text-[#536b60]',
    dot: 'bg-[#647976]',
  },
  primary: {
    bg: 'bg-[#17383a] border-[#17383a]',
    text: 'text-[#f2eee4]',
    dot: 'bg-[#72aaa0]',
  },
};

export function Badge({
  children,
  variant = 'neutral',
  dot = false,
  size = 'sm',
  className = '',
}: BadgeProps) {
  const styles = variantStyles[variant];
  const sizeClass =
    size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-[12px]';

  return (
    <span
      className={`
        inline-flex items-center gap-1.5 rounded-full border
        font-display font-semibold leading-none
        ${styles.bg} ${styles.text}
        ${sizeClass}
        ${className}
      `}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${styles.dot} shrink-0`} />}
      {children}
    </span>
  );
}
