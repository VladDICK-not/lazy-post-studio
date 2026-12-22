'use client';

import React, { useState } from 'react';
import {
  Calendar,
  Send,
  AtSign,
  Trash2,
  RotateCw,
  Loader2,
  Pencil,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { Post } from '@/lib/types';

interface PostsListProps {
  posts: Post[];
  isLoading: boolean;
  onRefresh: () => void;
  onEditPost?: (post: Post) => void;
}

export function PostsList({ posts, isLoading, onRefresh, onEditPost }: PostsListProps) {
  const [activeTab, setActiveTab] = useState<'scheduled' | 'published' | 'failed'>('scheduled');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [deletePostId, setDeletePostId] = useState<string | null>(null);

  const filteredPosts = posts.filter((p) => {
    if (activeTab === 'scheduled') {
      return (
        p.status === 'scheduled' ||
        p.status === 'draft' ||
        p.status === 'publishing'
      );
    }
    if (activeTab === 'published') return p.status === 'published';
    if (activeTab === 'failed') return p.status === 'failed';
    return true;
  });

  filteredPosts.sort((a, b) => {
    if (activeTab === 'scheduled') {
      return new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime();
    }
    if (activeTab === 'published') {
      const timeA = new Date(a.published_at || a.created_at).getTime();
      const timeB = new Date(b.published_at || b.created_at).getTime();
      return timeB - timeA;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const confirmDelete = async () => {
    if (!deletePostId) return;
    const id = deletePostId;
    setDeletePostId(null);
    setProcessingId(id);

    try {
      const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setProcessingId(null);
    }
  };

  const handlePublishNow = async (id: string) => {
    setProcessingId(id);
    try {
      const res = await fetch(`/api/posts/${id}`, { method: 'POST' });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error('Manual publish error:', err);
    } finally {
      setProcessingId(null);
    }
  };

  const scheduledCount = posts.filter(
    (p) => p.status === 'scheduled' || p.status === 'publishing'
  ).length;
  const publishedCount = posts.filter((p) => p.status === 'published').length;
  const failedCount = posts.filter((p) => p.status === 'failed').length;

  const nextScheduled = posts
    .filter((p) => p.status === 'scheduled')
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0];

  const nextScheduledLabel = nextScheduled
    ? new Date(nextScheduled.scheduled_at).toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#737373] dark:text-[#85858b] flex items-center gap-2 min-w-0">
          {nextScheduledLabel ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7] dark:bg-[#0ea5e9] shrink-0" />
              <span className="truncate">
                Ближайший выход:{' '}
                <span className="font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                  {nextScheduledLabel}
                </span>
              </span>
            </>
          ) : (
            <span>Запланированные посты и история</span>
          )}
        </p>

        <button
          type="button"
          onClick={onRefresh}
          className="w-8 h-8 flex items-center justify-center rounded-[8px] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors duration-150 cursor-pointer shrink-0"
          title="Обновить список"
          aria-label="Обновить список"
        >
          <RotateCw
            className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
            strokeWidth={1.5}
          />
        </button>
      </div>

      {/* Navigation Tabs with smooth sliding indicator */}
      <div
        role="tablist"
        aria-label="Статус публикаций"
        className="relative grid grid-cols-3 p-1 rounded-[10px] bg-white dark:bg-[#19191b] border border-black/[0.08] dark:border-white/[0.08] text-xs"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-[6px] transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            activeTab === 'scheduled'
              ? 'bg-[#0284c7] dark:bg-[#0ea5e9]'
              : activeTab === 'published'
              ? 'bg-[#171717] dark:bg-[#ededed]'
              : 'bg-[#dc2626] dark:bg-[#e5484d]'
          }`}
          style={{
            transform: `translateX(${
              activeTab === 'scheduled' ? 0 : activeTab === 'published' ? 100 : 200
            }%)`,
          }}
        />
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'scheduled'}
          onClick={() => setActiveTab('scheduled')}
          className={`relative z-10 h-8 flex items-center justify-center gap-2 px-2 rounded-[6px] font-medium transition-colors duration-200 cursor-pointer ${
            activeTab === 'scheduled'
              ? 'text-white dark:text-[#08121a]'
              : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
          }`}
        >
          <span>План</span>
          <span className="font-mono tabular-nums opacity-80">
            {scheduledCount}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'published'}
          onClick={() => setActiveTab('published')}
          className={`relative z-10 h-8 flex items-center justify-center gap-2 px-2 rounded-[6px] font-medium transition-colors duration-200 cursor-pointer ${
            activeTab === 'published'
              ? 'text-white dark:text-[#141415]'
              : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
          }`}
        >
          <span>Вышли</span>
          <span className="font-mono tabular-nums opacity-80">
            {publishedCount}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'failed'}
          onClick={() => setActiveTab('failed')}
          className={`relative z-10 h-8 flex items-center justify-center gap-2 px-2 rounded-[6px] font-medium transition-colors duration-200 cursor-pointer ${
            activeTab === 'failed'
              ? 'text-white'
              : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
          }`}
        >
          <span>Ошибки</span>
          {failedCount > 0 && (
            <span
              className={`font-mono tabular-nums ${
                activeTab === 'failed' ? 'opacity-90' : 'text-[#dc2626] dark:text-[#e5484d]'
              }`}
            >
              {failedCount}
            </span>
          )}
        </button>
      </div>

      {/* Posts Items */}
      <div className="space-y-3">
        {isLoading && posts.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-xs text-[#737373] dark:text-[#85858b]">
            <Loader2 className="w-4 h-4 animate-spin mr-2" strokeWidth={1.5} />
            Загрузка
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl bg-white dark:bg-[#18181b] border border-dashed border-black/[0.1] dark:border-white/[0.1]">
            <div className="w-9 h-9 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325] flex items-center justify-center text-[#737373] dark:text-[#85858b] mb-3">
              <Calendar className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6] font-medium">
              Публикаций нет
            </p>
            <p className="text-xs text-[#737373] dark:text-[#85858b] mt-1">
              {activeTab === 'scheduled'
                ? 'Запланируйте пост в редакторе слева'
                : 'История появится после отправки'}
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => {
            const formattedTime = new Date(post.scheduled_at).toLocaleString('ru-RU', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={post.id}
                className="p-4 rounded-xl bg-white dark:bg-[#18181b] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/[0.16] dark:hover:border-white/[0.16] transition-colors duration-150"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-xs font-semibold text-[#171717] dark:text-[#ededed] line-clamp-1 flex-1">
                    {post.title || post.content_plain?.slice(0, 60) || 'Без заголовка'}
                  </h3>

                  {post.status === 'publishing' && (
                    <span className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#d97706] dark:text-[#f59e0b] whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#d97706] dark:bg-[#f59e0b]" />
                      отправляется
                    </span>
                  )}
                  {post.status === 'scheduled' && (
                    <span className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#0284c7] dark:text-[#38bdf8] whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7] dark:bg-[#0ea5e9]" />
                      {formattedTime}
                    </span>
                  )}
                  {post.status === 'published' && (
                    <span className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#16a34a] dark:text-[#4cc38a] whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a] dark:bg-[#4cc38a]" />
                      вышло
                    </span>
                  )}
                  {post.status === 'failed' && (
                    <span className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#dc2626] dark:text-[#e5484d] whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626] dark:bg-[#e5484d]" />
                      ошибка
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#737373] dark:text-[#85858b] line-clamp-2 mb-3 leading-5">
                  {post.content_plain || 'Без текста'}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-black/[0.08] dark:border-white/[0.08] text-xs">
                  <div className="flex items-center gap-3">
                    {post.publish_to_telegram && (
                      <span className="flex items-center gap-1 text-[#0284c7] dark:text-[#38bdf8] font-medium">
                        <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                        TG
                      </span>
                    )}
                    {post.publish_to_threads && (
                      <span className="flex items-center gap-1 text-[#171717] dark:text-[#ededed] font-medium">
                        <AtSign className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Threads
                      </span>
                    )}
                    {post.media_url && (
                      <span className="text-[#737373] dark:text-[#85858b]">фото</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {post.status === 'failed' && (
                      <button
                        type="button"
                        onClick={() => handlePublishNow(post.id)}
                        disabled={processingId === post.id}
                        className="h-7 px-2 rounded-[6px] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-xs font-medium flex items-center gap-1 transition-colors duration-150 cursor-pointer"
                        title="Повторить отправку"
                      >
                        <RotateCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Повторить
                      </button>
                    )}

                    {post.status === 'scheduled' && (
                      <>
                        {onEditPost && (
                          <button
                            type="button"
                            onClick={() => onEditPost(post)}
                            disabled={processingId === post.id}
                            className="h-7 px-2 rounded-[6px] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-xs font-medium flex items-center gap-1 transition-colors duration-150 cursor-pointer"
                            title="Редактировать"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                            Изменить
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handlePublishNow(post.id)}
                          disabled={processingId === post.id}
                          className="h-7 px-2 rounded-[6px] text-[#0284c7] dark:text-[#38bdf8] hover:bg-[#0284c7]/[0.08] dark:hover:bg-[#0ea5e9]/[0.12] text-xs font-medium flex items-center gap-1 transition-colors duration-150 cursor-pointer"
                          title="Опубликовать сейчас"
                        >
                          <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Отправить
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeletePostId(post.id)}
                      disabled={processingId === post.id}
                      className="w-7 h-7 flex items-center justify-center rounded-[6px] text-[#737373] dark:text-[#85858b] hover:text-[#dc2626] dark:hover:text-[#e5484d] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150 cursor-pointer"
                      title="Удалить"
                      aria-label="Удалить"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                {post.error_message && (
                  <div className="mt-3 p-3 rounded-[8px] bg-[#dc2626]/[0.08] border border-[#dc2626]/20 text-xs text-[#dc2626] dark:text-[#e5484d] font-mono break-words">
                    {post.error_message}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(deletePostId)}
        title="Удалить публикацию"
        description="Публикация будет удалена из очереди без возможности восстановления."
        confirmText="Удалить"
        cancelText="Отмена"
        isDanger={true}
        onConfirm={confirmDelete}
        onCancel={() => setDeletePostId(null)}
      />
    </div>
  );
}
