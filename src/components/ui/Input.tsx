'use client';

import React, { useState, useId } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

type InputState = 'default' | 'success' | 'error';

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  helperText?: string;
  errorText?: string;
  state?: InputState;
  icon?: React.ReactNode;
  rightAction?: React.ReactNode;
  inputSize?: 'sm' | 'md' | 'lg';
}

const stateStyles: Record<InputState, { border: string; ring: string }> = {
  default: {
    border: 'border-[#bacbc1] focus-within:border-[#366f68]',
    ring: 'focus-within:ring-2 focus-within:ring-[#366f68]/20',
  },
  success: {
    border: 'border-[#1f6b56] focus-within:border-[#164e3e]',
    ring: 'focus-within:ring-2 focus-within:ring-[#1f6b56]/20',
  },
  error: {
    border: 'border-[#df6657] focus-within:border-[#c54f40]',
    ring: 'focus-within:ring-2 focus-within:ring-[#df6657]/20',
  },
};

export function Input({
  label,
  helperText,
  errorText,
  state = 'default',
  icon,
  rightAction,
  inputSize = 'md',
  className = '',
  value,
  id: externalId,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = externalId || generatedId;
  const [isFocused, setIsFocused] = useState(false);
  const hasValue = value !== undefined && value !== '';
  const isFloating = isFocused || hasValue;
  const currentState = errorText ? 'error' : state;

  const heightClass = inputSize === 'sm' ? 'h-10' : inputSize === 'lg' ? 'h-14' : 'h-12';

  return (
    <div className={`relative ${className}`}>
      <div
        className={`
          relative ${heightClass} rounded-[10px]
          bg-white border
          transition-all duration-[var(--duration-fast)]
          ${stateStyles[currentState].border}
          ${stateStyles[currentState].ring}
        `}
      >
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#536b60] z-10 pointer-events-none">
            {icon}
          </div>
        )}

        <label
          htmlFor={inputId}
          className={`
            absolute ${icon ? 'left-10' : 'left-3.5'} pointer-events-none
            font-display
            transition-all duration-200 ease-out origin-left
            ${
              isFloating
                ? 'top-1.5 text-[11px] font-semibold text-[#366f68]'
                : 'top-1/2 -translate-y-1/2 text-[14px] text-[#536b60]'
            }
          `}
        >
          {label}
        </label>

        <input
          id={inputId}
          value={value}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          className={`
            w-full h-full bg-transparent
            ${icon ? 'pl-10' : 'pl-3.5'}
            ${rightAction ? 'pr-10' : 'pr-3.5'}
            ${isFloating ? 'pt-4 pb-1' : 'pt-0 pb-0'}
            text-[14px] font-body text-[#17383a]
            placeholder-transparent
            outline-none border-none
            transition-[padding] duration-200
          `}
          {...props}
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {currentState === 'success' && <CheckCircle2 className="w-4 h-4 text-[#1f6b56]" />}
          {currentState === 'error' && <AlertCircle className="w-4 h-4 text-[#df6657]" />}
          {rightAction}
        </div>
      </div>

      {(errorText || helperText) && (
        <p
          className={`mt-1.5 text-[12px] leading-tight ${
            errorText ? 'text-[#c54f40] font-medium' : 'text-[#536b60]'
          }`}
          role={errorText ? 'alert' : undefined}
        >
          {errorText || helperText}
        </p>
      )}
    </div>
  );
}

/* Deep Pine variant for dark console panels */
interface DarkInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  helperText?: string;
  errorText?: string;
  state?: InputState;
  icon?: React.ReactNode;
  rightAction?: React.ReactNode;
}

export function DarkInput({
  label,
  helperText,
  errorText,
  state = 'default',
  icon,
  rightAction,
  className = '',
  value,
  id: externalId,
  ...props
}: DarkInputProps) {
  const generatedId = useId();
  const inputId = externalId || generatedId;
  const [isFocused, setIsFocused] = useState(false);
  const hasValue = value !== undefined && value !== '';
  const isFloating = isFocused || hasValue;
  const currentState = errorText ? 'error' : state;

  const borderColor =
    currentState === 'error'
      ? 'border-[#df6657]'
      : currentState === 'success'
      ? 'border-[#72aaa0]'
      : isFocused
      ? 'border-[#72aaa0]'
      : 'border-white/15';

  return (
    <div className={`relative ${className}`}>
      <div
        className={`
          relative h-12 rounded-[10px]
          bg-white/[0.06]
          border ${borderColor}
          transition-all duration-[var(--duration-fast)]
          ${isFocused ? 'ring-2 ring-[#72aaa0]/25' : ''}
        `}
      >
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#b4ccc8] z-10 pointer-events-none">
            {icon}
          </div>
        )}

        <label
          htmlFor={inputId}
          className={`
            absolute ${icon ? 'left-10' : 'left-3.5'} pointer-events-none
            font-display
            transition-all duration-200 ease-out origin-left
            ${
              isFloating
                ? 'top-1.5 text-[11px] font-medium text-[#9ad0c6]'
                : 'top-1/2 -translate-y-1/2 text-[14px] text-[#b4ccc8]'
            }
          `}
        >
          {label}
        </label>

        <input
          id={inputId}
          value={value}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          className={`
            w-full h-full bg-transparent
            ${icon ? 'pl-10' : 'pl-3.5'}
            ${rightAction ? 'pr-10' : 'pr-3.5'}
            ${isFloating ? 'pt-4 pb-1' : 'pt-0 pb-0'}
            text-[14px] text-[#f2eee4]
            placeholder-transparent
            outline-none border-none
            transition-[padding] duration-200
          `}
          {...props}
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {currentState === 'success' && <CheckCircle2 className="w-4 h-4 text-[#72aaa0]" />}
          {currentState === 'error' && <AlertCircle className="w-4 h-4 text-[#df6657]" />}
          {rightAction}
        </div>
      </div>

      {(errorText || helperText) && (
        <p
          className={`mt-1.5 text-[12px] leading-tight ${
            errorText ? 'text-[#f5b4ab]' : 'text-[#b4ccc8]'
          }`}
          role={errorText ? 'alert' : undefined}
        >
          {errorText || helperText}
        </p>
      )}
    </div>
  );
}
