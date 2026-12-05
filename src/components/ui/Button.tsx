'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'google' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] focus-visible:ring-2 focus-visible:ring-[#366f68]/40',
  secondary:
    'bg-[#edf2ed] text-[#17383a] border border-[#dbe3dd] hover:bg-[#e1e9e1] hover:border-[#bacbc1] focus-visible:ring-2 focus-visible:ring-[#366f68]/35',
  ghost:
    'bg-transparent text-[#536b60] hover:bg-[#edf2ed] hover:text-[#17383a]',
  danger:
    'bg-[#df6657] text-white hover:bg-[#c54f40] focus-visible:ring-2 focus-visible:ring-[#df6657]/40',
  google:
    'bg-white text-[#17383a] border border-[#bacbc1] hover:bg-[#fafbf8] hover:border-[#17383a]/40',
  outline:
    'bg-transparent text-[#17383a] border border-[#bacbc1] hover:bg-[#edf2ed] hover:border-[#366f68]',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3.5 py-1.5 text-[13px] gap-1.5 rounded-full',
  md: 'min-h-[42px] px-5 py-2.5 text-[14px] gap-2 rounded-full',
  lg: 'min-h-[48px] px-6 py-3 text-[15px] gap-2.5 rounded-full',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconRight,
  fullWidth = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      disabled={isDisabled}
      className={`
        inline-flex items-center justify-center font-display font-semibold
        cursor-pointer select-none
        transition-all duration-[var(--duration-fast)]
        press-scale
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${fullWidth ? 'w-full' : ''}
        ${isDisabled ? 'opacity-55 cursor-not-allowed !transform-none' : ''}
        ${className}
      `.trim()}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}
      {children && <span>{children}</span>}
      {iconRight && !loading && <span className="shrink-0">{iconRight}</span>}
    </button>
  );
}
