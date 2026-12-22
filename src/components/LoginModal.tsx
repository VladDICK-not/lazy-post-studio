'use client';

import React, { useState } from 'react';
import { Lock, ArrowRight, Loader2, Layers } from 'lucide-react';

interface LoginModalProps {
  onSuccess: () => void;
}

export function LoginModal({ onSuccess }: LoginModalProps) {
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Неверный пароль');
      }

      onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="anim-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Вход в Lazy-Post Studio"
    >
      <div className="anim-modal w-full max-w-sm rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-10 h-10 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-[#fafafa] dark:text-[#141415] flex items-center justify-center mb-4">
            <Layers className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
            Lazy-Post Studio
          </h2>
          <p className="text-xs text-[#737373] dark:text-[#85858b] mt-1">
            Введите пароль для доступа к публикациям
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-[8px] bg-[#dc2626]/[0.08] dark:bg-[#e5484d]/[0.1] border border-[#dc2626]/20 dark:border-[#e5484d]/20 text-[#dc2626] dark:text-[#e5484d] text-xs text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Пароль"
              className="w-full h-10 pl-10 pr-4 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-black/[0.08] dark:border-white/[0.08] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] text-sm focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9] font-mono transition-colors duration-150"
            />
            <Lock
              className="w-4 h-4 text-[#737373] dark:text-[#85858b] absolute left-3 top-3"
              strokeWidth={1.5}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !password}
            className="w-full h-10 flex items-center justify-center gap-2 px-4 rounded-[8px] bg-[#171717] hover:bg-[#2a2a2a] text-[#fafafa] dark:bg-[#ededed] dark:hover:bg-white dark:text-[#141415] font-medium text-xs active:scale-[0.98] transition-[background-color,transform] duration-150 disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <>
                <span>Войти</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
