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
  const isOverThreadsLimit = threadsCharCount > 500;

  const tgDisplayName = telegramChannelName?.trim() || 'Telegram-канал';
  const thDisplayName = threadsChannelName?.trim() || 'Threads';
  const tgInitial = tgDisplayName.slice(0, 2).toUpperCase();
  const thInitial = thDisplayName.replace(/^@/, '').slice(0, 2).toUpperCase();

  return (
    <div className="surface-card flex flex-col rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 transition-colors duration-150">
      {/* Platform Switcher Header */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-black/[0.08] dark:border-white/[0.08] mb-4">
        <span className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
          Предпросмотр
        </span>
        <div
          role="tablist"
          aria-label="Платформа предпросмотра"
          className="flex p-1 gap-1 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08] text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={platform === 'telegram'}
            onClick={() => setPlatform('telegram')}
            className={`h-7 flex items-center gap-2 px-3 rounded-[6px] font-medium transition-colors duration-150 cursor-pointer ${
              platform === 'telegram'
                ? 'surface-control-active bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] border border-black/[0.08] dark:border-white/[0.08]'
                : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] border border-transparent'
            }`}
          >
            <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
            Telegram
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={platform === 'threads'}
            onClick={() => setPlatform('threads')}
            className={`h-7 flex items-center gap-2 px-3 rounded-[6px] font-medium transition-colors duration-150 cursor-pointer ${
              platform === 'threads'
                ? 'surface-control-active bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] border border-black/[0.08] dark:border-white/[0.08]'
                : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] border border-transparent'
            }`}
          >
            <AtSign className="w-3.5 h-3.5" strokeWidth={1.5} />
            Threads
          </button>
        </div>
      </div>

      {/* Telegram Live View */}
      {platform === 'telegram' && (
        <div className="p-4 rounded-xl bg-[#fafafa] dark:bg-[#141415] border border-black/[0.08] dark:border-white/[0.08] w-full">
          {/* Telegram Channel Info */}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-[#f4f4f5] dark:bg-[#232325] text-[#171717] dark:text-[#ededed] font-medium flex items-center justify-center text-xs border border-black/[0.08] dark:border-white/[0.08] shrink-0">
              {tgInitial}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#171717] dark:text-[#ededed] leading-4 truncate">
                {tgDisplayName}
              </p>
              <p className="text-xs text-[#737373] dark:text-[#85858b] leading-4">
                Telegram-канал
              </p>
            </div>
          </div>

          {/* Media Image */}
          {mediaUrl && (
            <div className="mb-3 rounded-[8px] overflow-hidden border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] aspect-video max-h-52 relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaUrl}
                alt="Вложение к посту"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Content Body */}
          {tgRichHtml ? (
            <div
              className="tg-preview text-sm text-[#171717] dark:text-[#ededed] leading-relaxed break-words"
              dangerouslySetInnerHTML={{ __html: tgRichHtml }}
            />
          ) : (
            <p className="text-xs text-[#737373] dark:text-[#85858b]">
              Здесь появится текст публикации
            </p>
          )}

          <div className="flex justify-end items-center gap-2 mt-4 pt-2 text-xs text-[#737373] dark:text-[#85858b] border-t border-black/[0.08] dark:border-white/[0.08] font-mono tabular-nums">
            <span>{new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</span>
            <span className="text-[#0284c7] dark:text-[#0ea5e9]">✓✓</span>
          </div>
        </div>
      )}

      {/* Threads Live View */}
      {platform === 'threads' && (
        <div className="space-y-3">
          {/* Threads Character Counter */}
          <div className="flex items-center justify-between text-xs px-1">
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

          <div className="p-4 rounded-xl bg-[#fafafa] dark:bg-[#141415] border border-black/[0.08] dark:border-white/[0.08] w-full">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#f4f4f5] dark:bg-[#232325] text-[#171717] dark:text-[#ededed] flex items-center justify-center font-medium text-xs border border-black/[0.08] dark:border-white/[0.08] shrink-0">
                {thInitial}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#171717] dark:text-[#ededed] truncate">
                    {thDisplayName}
                  </span>
                  <span className="text-xs text-[#737373] dark:text-[#85858b] font-mono tabular-nums">
                    1м
                  </span>
                </div>

                {/* Post Content */}
                <div className="mt-2 text-sm text-[#171717] dark:text-[#ededed] leading-relaxed whitespace-pre-wrap break-words">
                  {threadsText || (
                    <span className="text-xs text-[#737373] dark:text-[#85858b]">
                      Здесь появится текст для Threads
                    </span>
                  )}
                </div>

                {/* Media Image */}
                {mediaUrl && (
                  <div className="mt-3 rounded-[8px] overflow-hidden border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] max-h-56">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mediaUrl}
                      alt="Вложение к посту"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Action Icons */}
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
