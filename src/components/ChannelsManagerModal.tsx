'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Send,
  AtSign,
  Trash2,
  Check,
  Loader2,
  Pencil,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { Channel, PlatformType } from '@/lib/types';

interface ChannelsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  channels: Channel[];
  onRefreshChannels: () => void;
}

export function ChannelsManagerModal({
  isOpen,
  onClose,
  channels,
  onRefreshChannels,
}: ChannelsManagerModalProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingChannelId, setEditingChannelId] = useState<string | null>(null);
  const [deleteChannelId, setDeleteChannelId] = useState<string | null>(null);
  const [platform, setPlatform] = useState<PlatformType>('telegram');

  const [name, setName] = useState('');
  const [telegramChannelId, setTelegramChannelId] = useState('');
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [threadsUserId, setThreadsUserId] = useState('');
  const [threadsAccessToken, setThreadsAccessToken] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleteChannelId) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, deleteChannelId, onClose]);

  if (!isOpen) return null;

  const handleCancel = () => {
    setIsAdding(false);
    setEditingChannelId(null);
    setName('');
    setTelegramChannelId('');
    setTelegramBotToken('');
    setThreadsUserId('');
    setThreadsAccessToken('');
    setErrorMsg(null);
  };

  const handleStartEdit = (channel: Channel) => {
    setEditingChannelId(channel.id);
    setName(channel.name);
    setPlatform(channel.platform);
    setTelegramChannelId(channel.telegram_channel_id || '');
    setTelegramBotToken(channel.telegram_bot_token || '');
    setThreadsUserId(channel.threads_user_id || '');
    setThreadsAccessToken(channel.threads_access_token || '');
    setIsAdding(true);
    setErrorMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Укажите название канала или профиля');
      return;
    }

    if (platform === 'telegram' && !telegramChannelId.trim()) {
      setErrorMsg('Укажите ID или логин Telegram-канала (@my_channel или -100...)');
      return;
    }

    if (platform === 'threads' && (!threadsUserId.trim() || !threadsAccessToken.trim())) {
      setErrorMsg('Укажите Threads User ID и Access Token');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const payload = {
        name: name.trim(),
        platform,
        telegram_channel_id: telegramChannelId.trim(),
        telegram_bot_token: telegramBotToken.trim(),
        threads_user_id: threadsUserId.trim(),
        threads_access_token: threadsAccessToken.trim(),
      };

      const url = editingChannelId ? `/api/channels/${editingChannelId}` : '/api/channels';
      const method = editingChannelId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось сохранить канал');
      }

      handleCancel();
      onRefreshChannels();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteChannelId) return;
    const id = deleteChannelId;
    setDeleteChannelId(null);
    try {
      const res = await fetch(`/api/channels/${id}`, { method: 'DELETE' });
      if (res.ok) {
        onRefreshChannels();
      }
    } catch (err) {
      console.error('Delete channel error:', err);
    }
  };

  const handleToggleActive = async (channel: Channel) => {
    try {
      const res = await fetch(`/api/channels/${channel.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !channel.is_active }),
      });
      if (res.ok) {
        onRefreshChannels();
      }
    } catch (err) {
      console.error('Toggle active error:', err);
    }
  };

  return (
    <div
      className="anim-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Каналы и ключи"
      onClick={onClose}
    >
      <div
        className="anim-modal w-full max-w-xl rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-black/[0.08] dark:border-white/[0.08] mb-5">
          <div>
            <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed]">
              Каналы и ключи
            </h2>
            <p className="text-xs text-[#737373] dark:text-[#85858b] mt-1">
              Подключённые Telegram-каналы и профили Threads
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-[8px] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150 cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-[8px] bg-[#dc2626]/[0.08] dark:bg-[#e5484d]/[0.1] border border-[#dc2626]/20 dark:border-[#e5484d]/20 text-[#dc2626] dark:text-[#e5484d] text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto space-y-4">
          {!isAdding ? (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="w-full h-10 flex items-center justify-center gap-2 px-4 rounded-[8px] border border-dashed border-black/[0.16] dark:border-white/[0.16] bg-[#fafafa] hover:bg-[#f4f4f5] dark:bg-[#141415] dark:hover:bg-[#232325] text-xs font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>Добавить канал</span>
            </button>
          ) : (
            <form
              onSubmit={handleSave}
              className="p-4 rounded-xl bg-[#fafafa] dark:bg-[#141415] border border-black/[0.08] dark:border-white/[0.08] space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
                <span className="text-xs font-medium text-[#171717] dark:text-[#ededed]">
                  {editingChannelId ? 'Редактирование канала' : 'Новый канал'}
                </span>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="text-xs text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
                >
                  Отмена
                </button>
              </div>

              {/* Platform Selector */}
              <div>
                <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-2">
                  Платформа
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setPlatform('telegram')}
                    className={`h-8 flex items-center justify-center gap-2 rounded-[6px] text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      platform === 'telegram'
                        ? 'bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] border border-black/[0.08] dark:border-white/[0.08]'
                        : 'text-[#737373] dark:text-[#85858b] border border-transparent'
                    }`}
                  >
                    <Send className="w-4 h-4" strokeWidth={1.5} />
                    Telegram
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlatform('threads')}
                    className={`h-8 flex items-center justify-center gap-2 rounded-[6px] text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      platform === 'threads'
                        ? 'bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] border border-black/[0.08] dark:border-white/[0.08]'
                        : 'text-[#737373] dark:text-[#85858b] border border-transparent'
                    }`}
                  >
                    <AtSign className="w-4 h-4" strokeWidth={1.5} />
                    Threads
                  </button>
                </div>
              </div>

              {/* Friendly Name */}
              <div>
                <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-1">
                  Название
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={platform === 'telegram' ? 'Название канала' : '@username'}
                  className="w-full h-9 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9] transition-colors duration-150"
                />
              </div>

              {platform === 'telegram' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-1">
                      ID или логин канала
                    </label>
                    <input
                      type="text"
                      value={telegramChannelId}
                      onChange={(e) => setTelegramChannelId(e.target.value)}
                      placeholder="@my_channel или -100123456789"
                      className="w-full h-9 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9] font-mono transition-colors duration-150"
                    />
                  </div>

                  <div>
                    <label className="flex items-center justify-between text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-1">
                      <span>Токен бота Telegram</span>
                      <span className="text-[#737373] dark:text-[#85858b] font-normal">
                        опционально
                      </span>
                    </label>
                    <input
                      type="password"
                      value={telegramBotToken}
                      onChange={(e) => setTelegramBotToken(e.target.value)}
                      placeholder="Пусто — используется токен по умолчанию"
                      className="w-full h-9 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9] font-mono transition-colors duration-150"
                    />
                  </div>
                </>
              )}

              {platform === 'threads' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-1">
                      Threads User ID
                    </label>
                    <input
                      type="text"
                      value={threadsUserId}
                      onChange={(e) => setThreadsUserId(e.target.value)}
                      placeholder="ID профиля из Meta Developers"
                      className="w-full h-9 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9] font-mono transition-colors duration-150"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-1">
                      Threads Access Token
                    </label>
                    <input
                      type="password"
                      value={threadsAccessToken}
                      onChange={(e) => setThreadsAccessToken(e.target.value)}
                      placeholder="THQW..."
                      className="w-full h-9 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9] font-mono transition-colors duration-150"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-9 flex items-center justify-center gap-2 px-4 rounded-[8px] bg-[#171717] hover:bg-[#2a2a2a] text-[#fafafa] dark:bg-[#ededed] dark:hover:bg-white dark:text-[#141415] font-medium text-xs active:scale-[0.98] transition-[background-color,transform] duration-150 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                ) : (
                  <>
                    <Check className="w-4 h-4" strokeWidth={1.5} />
                    <span>{editingChannelId ? 'Сохранить изменения' : 'Сохранить канал'}</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* List of Connected Channels */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center gap-2 text-xs text-[#737373] dark:text-[#85858b]">
              <span>Подключённые каналы</span>
              <span className="font-mono tabular-nums">{channels.length}</span>
            </div>

            {channels.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#fafafa] dark:bg-[#141415] border border-black/[0.08] dark:border-white/[0.08] text-center">
                <p className="text-xs text-[#525252] dark:text-[#a1a1a6] font-medium">
                  Каналов пока нет
                </p>
                <p className="text-xs text-[#737373] dark:text-[#85858b] mt-1">
                  Добавьте Telegram-канал или профиль Threads.
                </p>
              </div>
            ) : (
              channels.map((ch) => (
                <div
                  key={ch.id}
                  className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#fafafa] dark:bg-[#141415] border border-black/[0.08] dark:border-white/[0.08]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] flex items-center justify-center shrink-0">
                      {ch.platform === 'telegram' ? (
                        <Send className="w-4 h-4" strokeWidth={1.5} />
                      ) : (
                        <AtSign className="w-4 h-4" strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#171717] dark:text-[#ededed] truncate">
                          {ch.name}
                        </span>
                        <span className="text-xs font-mono text-[#737373] dark:text-[#85858b]">
                          {ch.platform}
                        </span>
                      </div>
                      <p className="text-xs text-[#737373] dark:text-[#85858b] truncate font-mono tabular-nums mt-1">
                        {ch.platform === 'telegram'
                          ? ch.telegram_channel_id || 'Канал по умолчанию'
                          : ch.threads_user_id || 'ID не указан'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(ch)}
                      className="h-7 px-2 rounded-[6px] flex items-center gap-2 text-xs font-medium border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] transition-colors duration-150 cursor-pointer"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          ch.is_active
                            ? 'bg-[#16a34a] dark:bg-[#4cc38a]'
                            : 'bg-[#737373] dark:bg-[#85858b]'
                        }`}
                      />
                      <span>{ch.is_active ? 'Активен' : 'Отключён'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartEdit(ch)}
                      className="w-7 h-7 flex items-center justify-center rounded-[6px] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150 cursor-pointer"
                      title="Редактировать"
                      aria-label="Редактировать"
                    >
                      <Pencil className="w-4 h-4" strokeWidth={1.5} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteChannelId(ch.id)}
                      className="w-7 h-7 flex items-center justify-center rounded-[6px] text-[#737373] dark:text-[#85858b] hover:text-[#dc2626] dark:hover:text-[#e5484d] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150 cursor-pointer"
                      title="Удалить"
                      aria-label="Удалить"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="pt-4 mt-4 border-t border-black/[0.08] dark:border-white/[0.08] text-center">
          <p className="text-xs text-[#737373] dark:text-[#85858b]">
            Данные каналов хранятся в Supabase.
          </p>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteChannelId)}
        title="Удалить канал"
        description="Канал будет удалён из списка подключённых без возможности восстановления."
        confirmText="Удалить"
        cancelText="Отмена"
        isDanger={true}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteChannelId(null)}
      />
    </div>
  );
}
