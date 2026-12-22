'use client';

import React, { useState } from 'react';
import { Send, AtSign, Heart, MessageCircle, Repeat2, Share, AlertTriangle } from 'lucide-react';
import {
  formatForTelegramRichHtml,
  formatForThreads,
  getCharacterCount,
  TitleLevel,
} from '@/lib/text-helpers';

interface LivePreviewProps {
  title: string;
  titleLevel?: TitleLevel;
  contentHtml: string;
  threadsCustomText?: string;
  mediaUrl?: string | null;
  telegramChannelName?: string;
  threadsChannelName?: string;
}

export function LivePreview({
  title,
  titleLevel,
  contentHtml,
  threadsCustomText,
  mediaUrl,
  telegramChannelName,
  threadsChannelName,
}: LivePreviewProps) {
  const [platform, setPlatform] = useState<'telegram' | 'threads'>('telegram');

  const tgRichHtml = formatForTelegramRichHtml(title, contentHtml, false, titleLevel);

  const threadsText = threadsCustomText?.trim()
    ? threadsCustomText.trim()
    : formatForThreads(contentHtml);

  const threadsCharCount = getCharacterCount(threadsText);
  const threadsRatio = Math.min(100, Math.round((threadsCharCount / 500) * 100));
  const isOverThreadsLimit = threadsCharCount > 500;

  const tgDisplayName = telegramChannelName?.trim() || 'Telegram-канал';
  const thDisplayName = threadsChannelName?.trim() || 'Threads';
  const tgInitial = tgDisplayName.slice(0, 2).toUpperCase();
  const thInitial = thDisplayName.replace(/^@/, '').slice(0, 2).toUpperCase();

  return (
    <div className="space-y-4">
      {/* Platform Switcher with smooth sliding indicator */}
      <div
        role="tablist"
        aria-label="Платформа предпросмотра"
        className="relative grid grid-cols-2 p-1 rounded-[10px] bg-white dark:bg-[#19191b] border border-black/[0.08] dark:border-white/[0.08] text-xs"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/2)] rounded-[6px] transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            platform === 'telegram'
              ? 'bg-[#0284c7] dark:bg-[#0ea5e9]'
              : 'bg-[#171717] dark:bg-[#ededed]'
          }`}
          style={{
            transform: `translateX(${platform === 'threads' ? 100 : 0}%)`,
          }}
        />
        <button
          type="button"
          role="tab"
          aria-selected={platform === 'telegram'}
          onClick={() => setPlatform('telegram')}
          className={`relative z-10 h-8 flex items-center justify-center gap-2 rounded-[6px] font-medium transition-colors duration-200 cursor-pointer ${
            platform === 'telegram'
              ? 'text-white dark:text-[#08121a]'
              : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
          }`}
        >
          <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
          Telegram
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={platform === 'threads'}
          onClick={() => setPlatform('threads')}
          className={`relative z-10 h-8 flex items-center justify-center gap-2 rounded-[6px] font-medium transition-colors duration-200 cursor-pointer ${
            platform === 'threads'
              ? 'text-white dark:text-[#141415]'
              : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
          }`}
        >
          <AtSign className="w-3.5 h-3.5" strokeWidth={1.75} />
          Threads
        </button>
      </div>

      {/* Telegram Live View */}
      {platform === 'telegram' && (
        <div className="tg-chat-canvas rounded-2xl p-4 border border-black/[0.08] dark:border-white/[0.08]">
          {/* Channel Bubble */}
          <div className="rounded-2xl rounded-bl-[4px] bg-white dark:bg-[#182533] border border-black/[0.06] dark:border-white/[0.06] p-4 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-none">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-[#0284c7] dark:bg-[#0ea5e9] text-white font-semibold flex items-center justify-center text-xs shrink-0">
                {tgInitial}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8] leading-4 truncate">
                  {tgDisplayName}
                </p>
                <p className="text-[11px] text-[#737373] dark:text-[#8ea1b4] leading-4">
                  Telegram-канал
                </p>
              </div>
            </div>

            {mediaUrl && (
              <div className="mb-3 rounded-xl overflow-hidden border border-black/[0.06] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#0e1621] aspect-video max-h-56 relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mediaUrl}
                  alt="Вложение к посту"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {tgRichHtml ? (
              <div
                className="tg-preview text-sm text-[#171717] dark:text-[#f1f5f9] leading-relaxed break-words"
                dangerouslySetInnerHTML={{ __html: tgRichHtml }}
              />
            ) : (
              <p className="text-xs text-[#737373] dark:text-[#8ea1b4]">
                Здесь появится текст публикации
              </p>
            )}

            <div className="flex justify-end items-center gap-1.5 mt-3 text-[11px] text-[#737373] dark:text-[#8ea1b4] font-mono tabular-nums">
              <span>{new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</span>
              <span className="text-[#0284c7] dark:text-[#38bdf8]">✓✓</span>
            </div>
          </div>
        </div>
      )}

      {/* Threads Live View */}
      {platform === 'threads' && (
        <div className="space-y-3">
          {/* Limit Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#737373] dark:text-[#85858b]">Лимит Threads</span>
              <div className="flex items-center gap-2">
                {isOverThreadsLimit && (
                  <span className="flex items-center gap-1 text-[#dc2626] dark:text-[#e5484d] font-medium">
                    <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Превышен лимит
                  </span>
                )}
                <span
                  className={`font-mono tabular-nums text-xs ${
                    isOverThreadsLimit
                      ? 'text-[#dc2626] dark:text-[#e5484d] font-medium'
                      : threadsCharCount > 450
                      ? 'text-[#d97706] dark:text-[#f59e0b]'
                      : 'text-[#737373] dark:text-[#85858b]'
                  }`}
                >
                  {threadsCharCount} / 500
                </span>
              </div>
            </div>
            <div className="h-1 w-full rounded-full bg-black/[0.08] dark:bg-white/[0.08] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[transform,background-color] duration-150 origin-left ${
                  isOverThreadsLimit
                    ? 'bg-[#dc2626] dark:bg-[#e5484d]'
                    : threadsCharCount > 450
                    ? 'bg-[#d97706] dark:bg-[#f59e0b]'
                    : 'bg-[#171717] dark:bg-[#ededed]'
                }`}
                style={{ width: `${threadsRatio}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-white/[0.08]">
            <div className="flex items-stretch gap-3">
              {/* Avatar + Thread Spine */}
              <div className="flex flex-col items-center shrink-0">
                <div className="w-8 h-8 rounded-full bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] flex items-center justify-center font-semibold text-xs">
                  {thInitial}
                </div>
                <div className="w-0.5 flex-1 bg-black/[0.1] dark:bg-white/[0.12] my-2 min-h-[24px] rounded-full" />
              </div>

              <div className="flex-1 min-w-0 pb-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#171717] dark:text-[#ededed] truncate">
                    {thDisplayName}
                  </span>
                  <span className="text-xs text-[#737373] dark:text-[#85858b] font-mono tabular-nums">
                    1м
                  </span>
                </div>

                <div className="mt-2 text-sm text-[#171717] dark:text-[#ededed] leading-relaxed whitespace-pre-wrap break-words">
                  {threadsText || (
                    <span className="text-xs text-[#737373] dark:text-[#85858b]">
                      Здесь появится текст для Threads
                    </span>
                  )}
                </div>

                {mediaUrl && (
                  <div className="mt-3 rounded-xl overflow-hidden border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] max-h-56">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mediaUrl}
                      alt="Вложение к посту"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="flex items-center gap-4 mt-4 text-[#737373] dark:text-[#85858b]">
                  <Heart className="w-4 h-4" strokeWidth={1.5} />
                  <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                  <Repeat2 className="w-4 h-4" strokeWidth={1.5} />
                  <Share className="w-4 h-4" strokeWidth={1.5} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
