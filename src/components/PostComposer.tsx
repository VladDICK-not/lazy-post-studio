'use client';

import React, { useState } from 'react';
import {
  Send,
  AtSign,
  Calendar,
  Clock,
  Upload,
  X,
  ChevronDown,
  ChevronUp,
  Loader2,
  Settings2,
  Check,
  RotateCcw,
  Pencil,
  Heading1,
  Heading2,
  Heading3,
  Type,
} from 'lucide-react';
import { TipTapEditor } from './TipTapEditor';
import { DateTimePicker } from './DateTimePicker';
import {
  formatForThreads,
  getCharacterCount,
  TitleLevel,
  extractTitleLevel,
  stripTitleLevelMeta,
  embedTitleLevelMeta,
} from '@/lib/text-helpers';
import { Channel, Post } from '@/lib/types';

interface PostComposerProps {
  channels: Channel[];
  editingPost?: Post | null;
  onCancelEdit?: () => void;
  onManageChannels: () => void;
  onPostCreated: () => void;
  onPreviewChange: (data: {
    title: string;
    titleLevel?: TitleLevel;
    contentHtml: string;
    threadsCustomText?: string;
    mediaUrl?: string | null;
  }) => void;
}

export function PostComposer({
  channels,
  editingPost,
  onCancelEdit,
  onManageChannels,
  onPostCreated,
  onPreviewChange,
}: PostComposerProps) {
  const [title, setTitle] = useState('');
  const [titleLevel, setTitleLevel] = useState<TitleLevel>('h1');
  const [contentHtml, setContentHtml] = useState('');
  const [contentPlain, setContentPlain] = useState('');

  // Threads specific custom text
  const [showThreadsCustom, setShowThreadsCustom] = useState(false);
  const [threadsCustomText, setThreadsCustomText] = useState('');

  // Media
  const [mediaUrl, setMediaUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Channels state
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>(() =>
    channels.map((c) => c.id)
  );
  const [publishToTelegram, setPublishToTelegram] = useState(true);
  const [publishToThreads, setPublishToThreads] = useState(true);

  React.useEffect(() => {
    if (channels.length > 0 && selectedChannelIds.length === 0) {
      setSelectedChannelIds(channels.map((c) => c.id));
    }
  }, [channels, selectedChannelIds.length]);

  const toggleChannel = (id: string) => {
    if (selectedChannelIds.includes(id)) {
      setSelectedChannelIds(selectedChannelIds.filter((chId) => chId !== id));
    } else {
      setSelectedChannelIds([...selectedChannelIds, id]);
    }
  };

  // Scheduling
  const getDefaultScheduledTime = () => {
    const d = new Date();
    d.setHours(d.getHours() + 1);
    d.setMinutes(0);
    d.setSeconds(0);
    d.setMilliseconds(0);
    return d.toISOString();
  };

  const [scheduledAt, setScheduledAt] = useState(getDefaultScheduledTime);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (editingPost) {
      const extractedLevel = extractTitleLevel(editingPost.content_html || '');
      const cleanHtml = stripTitleLevelMeta(editingPost.content_html || '');
      setTitle(editingPost.title || '');
      setTitleLevel(extractedLevel);
      setContentHtml(cleanHtml);
      setContentPlain(editingPost.content_plain || '');
      setThreadsCustomText(editingPost.threads_custom_text || '');
      setShowThreadsCustom(Boolean(editingPost.threads_custom_text));
      setMediaUrl(editingPost.media_url || '');
      setScheduledAt(editingPost.scheduled_at);
      if (editingPost.target_channel_ids && editingPost.target_channel_ids.length > 0) {
        setSelectedChannelIds(editingPost.target_channel_ids);
      }
      setPublishToTelegram(editingPost.publish_to_telegram);
      setPublishToThreads(editingPost.publish_to_threads);
      notifyPreview({
        t: editingPost.title,
        level: extractedLevel,
        html: cleanHtml,
        threadsText: editingPost.threads_custom_text || '',
        media: editingPost.media_url || '',
      });
    }
  }, [editingPost]);

  const handleResetForm = () => {
    setTitle('');
    setTitleLevel('h1');
    setContentHtml('');
    setContentPlain('');
    setThreadsCustomText('');
    setMediaUrl('');
    setShowThreadsCustom(false);
    setScheduledAt(getDefaultScheduledTime());
    setErrorMsg(null);
    notifyPreview({ t: '', level: 'h1', html: '', threadsText: '', media: '' });
    if (editingPost && onCancelEdit) {
      onCancelEdit();
    }
  };

  const notifyPreview = (updated: {
    t?: string;
    level?: TitleLevel;
    html?: string;
    threadsText?: string;
    media?: string;
  }) => {
    onPreviewChange({
      title: updated.t !== undefined ? updated.t : title,
      titleLevel: updated.level !== undefined ? updated.level : titleLevel,
      contentHtml: updated.html !== undefined ? updated.html : contentHtml,
      threadsCustomText:
        updated.threadsText !== undefined ? updated.threadsText : threadsCustomText,
      mediaUrl: updated.media !== undefined ? updated.media : mediaUrl,
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка загрузки файла');
      }

      setMediaUrl(data.url);
      notifyPreview({ media: data.url });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleQuickPreset = (minutesFromNow: number, specificHour?: number) => {
    const d = new Date();
    if (specificHour !== undefined) {
      d.setDate(d.getDate() + 1);
      d.setHours(specificHour, 0, 0, 0);
    } else {
      d.setMinutes(d.getMinutes() + minutesFromNow);
      d.setSeconds(0);
      d.setMilliseconds(0);
    }
    setScheduledAt(d.toISOString());
  };

  const isTelegramSelected =
    channels.length > 0
      ? channels.some(
          (c) => selectedChannelIds.includes(c.id) && c.platform === 'telegram'
        )
      : publishToTelegram;

  const isThreadsSelected =
    channels.length > 0
      ? channels.some(
          (c) => selectedChannelIds.includes(c.id) && c.platform === 'threads'
        )
      : publishToThreads;

  const mainThreadsChars = getCharacterCount(formatForThreads(contentHtml));
  const shouldShowThreadsCustomBlock =
    isThreadsSelected &&
    (mainThreadsChars > 500 || showThreadsCustom || Boolean(threadsCustomText.trim()));

  const handleSubmit = async (publishNow: boolean = false) => {
    const hasSelectedChannels =
      channels.length > 0
        ? selectedChannelIds.length > 0
        : publishToTelegram || publishToThreads;

    if (!hasSelectedChannels) {
      setErrorMsg('Выберите хотя бы один канал для публикации');
      return;
    }

    const selectedChannels = channels.filter((c) => selectedChannelIds.includes(c.id));
    const willPublishTelegram =
      channels.length > 0
        ? selectedChannels.some((c) => c.platform === 'telegram')
        : publishToTelegram;
    const willPublishThreads =
      channels.length > 0
        ? selectedChannels.some((c) => c.platform === 'threads')
        : publishToThreads;

    if (willPublishTelegram && !title.trim()) {
      setErrorMsg('Укажите заголовок новости для Telegram');
      return;
    }
    if (!contentHtml.trim() || contentHtml === '<p></p>') {
      setErrorMsg('Введите текст новости');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const payload = {
        title: title.trim(),
        content_html: embedTitleLevelMeta(contentHtml, titleLevel),
        content_plain: contentPlain,
        threads_custom_text:
          shouldShowThreadsCustomBlock && showThreadsCustom && threadsCustomText.trim()
            ? threadsCustomText
            : null,
        media_url: mediaUrl.trim() || null,
        scheduled_at: new Date(scheduledAt).toISOString(),
        publish_to_telegram: willPublishTelegram,
        publish_to_threads: willPublishThreads,
        target_channel_ids: channels.length > 0 ? selectedChannelIds : [],
        publish_now: publishNow,
      };

      const url = editingPost ? `/api/posts/${editingPost.id}` : '/api/posts';
      const method = editingPost ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка при сохранении поста');
      }

      if (publishNow && data.error) {
        throw new Error(data.error);
      }

      handleResetForm();
      setSuccessMsg(
        publishNow
          ? 'Пост опубликован'
          : editingPost
          ? 'Изменения сохранены'
          : 'Пост запланирован'
      );
      setTimeout(() => setSuccessMsg(null), 6000);

      onPostCreated();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const effectiveThreadsText = showThreadsCustom
    ? threadsCustomText
    : formatForThreads(contentHtml);
  const threadsChars = getCharacterCount(effectiveThreadsText);

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isSubmitting) {
      e.preventDefault();
      handleSubmit(false);
    }
  };

  return (
    <div
      onKeyDown={handleComposerKeyDown}
      className="px-5 py-6 lg:px-10 lg:py-8 max-w-3xl mx-auto"
    >
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-base font-semibold text-[#171717] dark:text-[#ededed]">
            {editingPost ? 'Редактирование публикации' : 'Новая публикация'}
          </h2>
          <p className="text-xs text-[#737373] dark:text-[#85858b] mt-1">
            Текст, медиа, каналы и время выхода
          </p>
        </div>

        {(title || contentHtml || mediaUrl) && (
          <button
            type="button"
            onClick={handleResetForm}
            className="h-8 flex items-center gap-2 px-3 rounded-[8px] text-xs font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08] transition-colors duration-150 cursor-pointer"
            title="Очистить поля"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Очистить</span>
          </button>
        )}
      </div>

      {editingPost && (
        <div className="mb-4 p-3 rounded-[8px] bg-[#0284c7]/[0.08] dark:bg-[#0ea5e9]/[0.1] border border-[#0284c7]/20 dark:border-[#0ea5e9]/20 text-[#171717] dark:text-[#ededed] text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Pencil className="w-4 h-4 text-[#0284c7] dark:text-[#0ea5e9] shrink-0" strokeWidth={1.5} />
            <span className="truncate">
              Редактирование: <span className="font-medium">{editingPost.title || 'Без заголовка'}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetForm}
            className="text-xs font-medium text-[#0284c7] dark:text-[#0ea5e9] hover:underline cursor-pointer shrink-0"
          >
            Отменить
          </button>
        </div>
      )}

      {successMsg && (
        <div className="mb-4 p-3 rounded-[8px] bg-[#16a34a]/[0.08] dark:bg-[#4cc38a]/[0.1] border border-[#16a34a]/20 dark:border-[#4cc38a]/20 text-[#16a34a] dark:text-[#4cc38a] text-xs font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg(null)}
            className="p-1 rounded-[6px] opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 p-3 rounded-[8px] bg-[#dc2626]/[0.08] dark:bg-[#e5484d]/[0.1] border border-[#dc2626]/20 dark:border-[#e5484d]/20 text-[#dc2626] dark:text-[#e5484d] text-xs font-medium">
          {errorMsg}
        </div>
      )}

      <div className="space-y-6">
        {/* Title Input */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Заголовок (для Telegram){' '}
              {isTelegramSelected && <span className="text-[#0284c7] dark:text-[#0ea5e9]">*</span>}
            </label>

            <div
              className="flex items-center gap-1 p-1 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08]"
              role="group"
              aria-label="Масштаб заголовка"
            >
              {(
                [
                  { id: 'h1', label: 'Крупный заголовок H1', Icon: Heading1 },
                  { id: 'h2', label: 'Заголовок H2', Icon: Heading2 },
                  { id: 'h3', label: 'Подзаголовок H3', Icon: Heading3 },
                  { id: 'normal', label: 'Обычный жирный текст', Icon: Type },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTitleLevel(id);
                    notifyPreview({ level: id });
                  }}
                  title={label}
                  aria-pressed={titleLevel === id}
                  className={`w-7 h-7 flex items-center justify-center rounded-[6px] transition-colors duration-150 cursor-pointer ${
                    titleLevel === id
                      ? 'bg-[#0284c7]/15 text-[#0284c7] dark:bg-[#0ea5e9]/20 dark:text-[#38bdf8]'
                      : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              notifyPreview({ t: e.target.value });
            }}
            placeholder="Заголовок новости"
            className={`w-full px-0 py-2 bg-transparent border-0 border-b border-black/[0.12] dark:border-white/[0.12] text-[#171717] dark:text-[#ededed] placeholder-[#a1a1aa] dark:placeholder-[#52525b] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9] transition-colors duration-150 ${
              titleLevel === 'h1'
                ? 'text-xl font-semibold'
                : titleLevel === 'h2'
                ? 'text-lg font-semibold'
                : titleLevel === 'h3'
                ? 'text-base font-semibold'
                : 'text-sm font-medium'
            }`}
          />
          <p className="text-xs text-[#737373] dark:text-[#85858b] mt-2">
            В Threads заголовки не отображаются и не отправляются
          </p>
        </div>

        {/* TipTap Visual Editor */}
        <div>
          <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-2">
            Текст новости <span className="text-[#0284c7] dark:text-[#0ea5e9]">*</span>
          </label>
          <TipTapEditor
            content={contentHtml}
            onChange={(html, plain) => {
              setContentHtml(html);
              setContentPlain(plain);
              notifyPreview({ html });
            }}
          />
        </div>

        {/* Threads Custom Text Accordion (shown only when > 500 chars or already set) */}
        {shouldShowThreadsCustomBlock && (
          <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowThreadsCustom(!showThreadsCustom)}
              className="w-full flex items-center justify-between p-4 text-xs font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <AtSign className="w-4 h-4" strokeWidth={1.5} />
                <span>Отдельный текст для Threads</span>
                <span
                  className={`font-mono tabular-nums text-xs ${
                    threadsChars > 500
                      ? 'text-[#dc2626] dark:text-[#e5484d]'
                      : 'text-[#737373] dark:text-[#85858b]'
                  }`}
                >
                  {threadsChars}/500
                </span>
              </div>
              {showThreadsCustom ? (
                <ChevronUp className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>

            {showThreadsCustom && (
              <div className="p-4 border-t border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
                <p className="text-xs text-[#737373] dark:text-[#85858b] mb-2">
                  В Threads отправится этот текст вместо основного текста из редактора выше.
                </p>
                <textarea
                  rows={4}
                  value={threadsCustomText}
                  onChange={(e) => {
                    setThreadsCustomText(e.target.value);
                    notifyPreview({ threadsText: e.target.value });
                  }}
                  placeholder="Сокращённая версия для Threads (до 500 символов)"
                  className="w-full p-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9] transition-colors duration-150"
                />
              </div>
            )}
          </div>
        )}

        {/* Media / Image Attachment */}
        <div className="pt-6 border-t border-black/[0.08] dark:border-white/[0.08]">
          <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-3">
            Изображение
          </label>

          {mediaUrl ? (
            <div className="flex items-center gap-3 p-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-black/[0.08] dark:border-white/[0.08]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaUrl}
                alt="Загруженное изображение"
                className="w-12 h-12 object-cover rounded-[6px] border border-black/[0.08] dark:border-white/[0.08]"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#171717] dark:text-[#ededed] truncate font-mono">
                  {mediaUrl}
                </p>
                <span className="text-xs text-[#16a34a] dark:text-[#4cc38a]">Прикреплено</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMediaUrl('');
                  notifyPreview({ media: '' });
                }}
                className="w-8 h-8 flex items-center justify-center rounded-[6px] text-[#737373] dark:text-[#85858b] hover:text-[#dc2626] dark:hover:text-[#e5484d] transition-colors duration-150 cursor-pointer"
                title="Удалить изображение"
                aria-label="Удалить изображение"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block cursor-pointer">
                <div className="h-10 flex items-center justify-center gap-2 px-4 rounded-[8px] border border-dashed border-black/[0.16] dark:border-white/[0.16] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150 text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                  ) : (
                    <Upload className="w-4 h-4" strokeWidth={1.5} />
                  )}
                  <span>{isUploading ? 'Загрузка' : 'Загрузить файл'}</span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={isUploading}
                />
              </label>

              <input
                type="url"
                placeholder="Ссылка на изображение (https://...)"
                value={mediaUrl}
                onChange={(e) => {
                  setMediaUrl(e.target.value);
                  notifyPreview({ media: e.target.value });
                }}
                className="w-full h-9 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9] transition-colors duration-150"
              />
            </div>
          )}
        </div>

        {/* Dynamic Channels Selection */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Каналы{' '}
              <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                {channels.length > 0 ? `${selectedChannelIds.length}/${channels.length}` : 'по умолчанию'}
              </span>
            </label>
            <button
              type="button"
              onClick={onManageChannels}
              className="text-xs text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] flex items-center gap-1 font-medium transition-colors duration-150 cursor-pointer"
            >
              <Settings2 className="w-4 h-4" strokeWidth={1.5} />
              <span>Настроить</span>
            </button>
          </div>

          {channels.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {channels.map((ch) => {
                const isSelected = selectedChannelIds.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChannel(ch.id)}
                    className={`h-11 flex items-center gap-3 px-3 rounded-[8px] border text-left transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? ch.platform === 'telegram'
                          ? 'bg-[#0284c7]/[0.07] dark:bg-[#0ea5e9]/[0.1] border-[#0284c7] dark:border-[#0ea5e9] text-[#171717] dark:text-[#ededed]'
                          : 'bg-[#171717]/[0.05] dark:bg-white/[0.08] border-[#171717] dark:border-[#ededed] text-[#171717] dark:text-[#ededed]'
                        : 'bg-[#fafafa] dark:bg-[#141415] border-black/[0.08] dark:border-white/[0.08] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors duration-150 ${
                        isSelected
                          ? ch.platform === 'telegram'
                            ? 'bg-[#0284c7] dark:bg-[#0ea5e9] border-[#0284c7] dark:border-[#0ea5e9] text-white'
                            : 'bg-[#171717] dark:bg-[#ededed] border-[#171717] dark:border-[#ededed] text-white dark:text-[#141415]'
                          : 'border-black/[0.16] dark:border-white/[0.16] bg-white dark:bg-[#19191b]'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" strokeWidth={2.25} />}
                    </div>

                    <div className="flex items-center gap-2 min-w-0">
                      {ch.platform === 'telegram' ? (
                        <Send
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-[#0284c7] dark:text-[#38bdf8]' : ''
                          }`}
                          strokeWidth={1.5}
                        />
                      ) : (
                        <AtSign className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                      )}
                      <span className="text-xs font-medium truncate">{ch.name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <label
                className={`h-11 flex items-center gap-3 px-3 rounded-[8px] border cursor-pointer transition-colors duration-150 ${
                  publishToTelegram
                    ? 'bg-[#f4f4f5] dark:bg-[#232325] border-[#0284c7]/50 dark:border-[#0ea5e9]/50 text-[#171717] dark:text-[#ededed]'
                    : 'bg-[#fafafa] dark:bg-[#141415] border-black/[0.08] dark:border-white/[0.08] text-[#737373] dark:text-[#85858b]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={publishToTelegram}
                  onChange={(e) => setPublishToTelegram(e.target.checked)}
                  className="w-4 h-4 rounded-[4px] accent-[#0284c7]"
                />
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4" strokeWidth={1.5} />
                  <span className="text-xs font-medium">Telegram</span>
                </div>
              </label>

              <label
                className={`h-11 flex items-center gap-3 px-3 rounded-[8px] border cursor-pointer transition-colors duration-150 ${
                  publishToThreads
                    ? 'bg-[#f4f4f5] dark:bg-[#232325] border-[#0284c7]/50 dark:border-[#0ea5e9]/50 text-[#171717] dark:text-[#ededed]'
                    : 'bg-[#fafafa] dark:bg-[#141415] border-black/[0.08] dark:border-white/[0.08] text-[#737373] dark:text-[#85858b]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={publishToThreads}
                  onChange={(e) => setPublishToThreads(e.target.checked)}
                  className="w-4 h-4 rounded-[4px] accent-[#0284c7]"
                />
                <div className="flex items-center gap-2">
                  <AtSign className="w-4 h-4" strokeWidth={1.5} />
                  <span className="text-xs font-medium">Threads</span>
                </div>
              </label>
            </div>
          )}
        </div>

        {/* Schedule Time via Interactive Popover */}
        <div>
          <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-2 flex items-center gap-2">
            <Clock className="w-4 h-4" strokeWidth={1.5} />
            Дата и время выхода
          </label>

          <DateTimePicker
            value={scheduledAt}
            onChange={(newVal) => setScheduledAt(newVal)}
            onQuickPreset={handleQuickPreset}
          />
        </div>

        {/* Submit Actions */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit(false)}
            className="flex-1 h-10 flex items-center justify-center gap-2 px-5 rounded-[8px] bg-[#0284c7] hover:bg-[#0369a1] dark:bg-[#0ea5e9] dark:hover:bg-[#38bdf8] text-white dark:text-[#08121a] font-semibold text-xs active:scale-[0.98] transition-[background-color,transform] duration-150 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <Calendar className="w-4 h-4" strokeWidth={1.75} />
            )}
            <span>{editingPost ? 'Сохранить изменения' : 'Запланировать'}</span>
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[10px] font-mono bg-white/20 dark:bg-black/15 leading-none">
              ⌘↵
            </kbd>
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit(true)}
            className="h-10 flex items-center justify-center gap-2 px-5 rounded-[8px] bg-[#f4f4f5] hover:bg-[#e8e8ea] dark:bg-[#232325] dark:hover:bg-[#2c2c2f] text-[#171717] dark:text-[#ededed] text-xs font-medium border border-black/[0.08] dark:border-white/[0.08] active:scale-[0.98] transition-[background-color,border-color,color,transform] duration-150 disabled:opacity-50 cursor-pointer"
            title="Опубликовать сразу без ожидания"
          >
            <Send className="w-4 h-4" strokeWidth={1.5} />
            <span>Опубликовать сейчас</span>
          </button>
        </div>
      </div>
    </div>
  );
}
