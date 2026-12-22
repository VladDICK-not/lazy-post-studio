'use client';

import React, { useEffect } from 'react';
import { Trash2, AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmText = 'Удалить',
  cancelText = 'Отмена',
  isDanger = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="anim-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
    >
      <div
        className="anim-modal w-full max-w-sm rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="w-9 h-9 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6]">
            {isDanger ? (
              <Trash2 className="w-4 h-4 text-[#dc2626] dark:text-[#e5484d]" strokeWidth={1.5} />
            ) : (
              <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
            )}
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 flex items-center justify-center rounded-[8px] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150 cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <h3 className="text-sm font-medium text-[#171717] dark:text-[#ededed] mb-1">
          {title}
        </h3>
        <p className="text-xs text-[#737373] dark:text-[#85858b] leading-5 mb-6">
          {description}
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-[8px] text-xs font-medium text-[#525252] dark:text-[#a1a1a6] bg-[#f4f4f5] hover:bg-[#e8e8ea] dark:bg-[#232325] dark:hover:bg-[#2c2c2f] border border-black/[0.08] dark:border-white/[0.08] transition-colors duration-150 cursor-pointer"
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className={`h-9 px-4 rounded-[8px] text-xs font-medium active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer ${
              isDanger
                ? 'bg-[#dc2626] hover:bg-[#b91c1c] dark:bg-[#e5484d] dark:hover:bg-[#dc3c42] text-white'
                : 'bg-[#171717] hover:bg-[#2a2a2a] text-[#fafafa] dark:bg-[#ededed] dark:hover:bg-white dark:text-[#141415]'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
