'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Modal responsivo mobile-first para o Painel Admin EVORAH:
 * - No celular: bottom-sheet / tela cheia (max-h-[92dvh]) com cabeçalho e rodapé fixos
 *   e corpo rolável isolado (impede corte do botão X e do botão Salvar).
 * - No desktop: modal centralizado com mesma hierarquia limpa.
 */
export function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'sm:max-w-xl',
  footer,
  children,
}: AdminModalProps) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-white w-full ${maxWidthClass} max-h-[94dvh] sm:max-h-[90dvh] flex flex-col border-t sm:border border-brand-border shadow-2xl overflow-hidden`}
      >
        {/* Cabeçalho fixo sempre visível */}
        <div className="shrink-0 flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-brand-border bg-white">
          <div className="min-w-0">
            <h3 className="font-serif text-lg sm:text-xl font-medium text-brand-text leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-brand-textMuted mt-0.5 line-clamp-2">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-10 h-10 -mr-2 -mt-1 flex items-center justify-center text-brand-textMuted hover:text-brand-text active:bg-brand-background shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo rolável independente */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </div>

        {/* Rodapé fixo opcional com safe-area mobile */}
        {footer && (
          <div className="shrink-0 px-4 py-3 sm:px-6 sm:py-3.5 border-t border-brand-border bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
