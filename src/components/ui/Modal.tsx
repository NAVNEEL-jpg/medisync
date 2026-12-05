'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeStyles = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

export function Modal({
  open,
  onClose,
  children,
  title,
  size = 'md',
  className = '',
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && dialogRef.current) {
      const first = dialogRef.current.querySelector<HTMLElement>(
        'button, [href], input, select, textarea'
      );
      first?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#102e31]/45 backdrop-blur-sm"
        style={{ animation: 'backdrop-in 200ms ease-out both' }}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`
          relative z-10 w-full ${sizeStyles[size]}
          bg-[#fafbf8] rounded-[22px]
          shadow-[var(--shadow-xl)] border border-[#dbe3dd]
          overflow-hidden
          ${className}
        `}
        style={{ animation: 'modal-in 260ms cubic-bezier(0.22, 1, 0.36, 1) both' }}
      >
        {title && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#dbe3dd] bg-white">
            <h2 className="font-serif text-xl text-[#17383a]">{title}</h2>
            <button
              onClick={onClose}
              className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#536b60] hover:bg-[#edf2ed] hover:text-[#17383a] transition-colors cursor-pointer press-scale"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className={title ? '' : 'relative'}>
          {!title && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 w-9 h-9 inline-flex items-center justify-center rounded-full text-[#536b60] hover:bg-[#edf2ed] hover:text-[#17383a] transition-colors cursor-pointer press-scale"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
