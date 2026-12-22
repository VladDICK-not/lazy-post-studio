'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  LogOut,
  Layers,
  Sun,
  Moon,
  Settings2,
  PenLine,
  Clock,
  Eye,
} from 'lucide-react';
import { PostComposer } from '@/components/PostComposer';
import { LivePreview } from '@/components/LivePreview';
import { PostsList } from '@/components/PostsList';
import { LoginModal } from '@/components/LoginModal';
import { ChannelsManagerModal } from '@/components/ChannelsManagerModal';
import { Post, Channel } from '@/lib/types';
import { TitleLevel } from '@/lib/text-helpers';

export default function DashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [isChannelsModalOpen, setIsChannelsModalOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'queue' | 'preview'>('queue');
  const [mobileView, setMobileView] = useState<'editor' | 'queue' | 'preview'>('editor');
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  // Live preview state synced with composer
  const [previewData, setPreviewData] = useState<{
    title: string;
    titleLevel?: TitleLevel;
    contentHtml: string;
    threadsCustomText?: string;
    mediaUrl?: string | null;
  }>({
    title: '',
    titleLevel: 'h1',
    contentHtml: '',
    threadsCustomText: '',
    mediaUrl: null,
  });

  // Handle theme initialization and toggle
  useEffect(() => {
    const savedTheme = localStorage.getItem('cps_theme') as 'light' | 'dark' | null;
    const initialTheme = savedTheme || 'dark';
    setTheme(initialTheme);
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const applyTheme = () => {
      setTheme(nextTheme);
      localStorage.setItem('cps_theme', nextTheme);
      if (nextTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };

    if (!prefersReduced && typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(applyTheme);
      return;
    }

    document.documentElement.classList.add('theme-transitioning');
    applyTheme();
    window.setTimeout(() => {
      document.documentElement.classList.remove('theme-transitioning');
    }, 300);
  };

  // Check auth
  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth');
      const data = await res.json();
      setIsAuthenticated(data.authenticated);
    } catch {
      setIsAuthenticated(false);
    }
  }, []);

  // Fetch channels
  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch('/api/channels');
      const data = await res.json();
      if (res.ok) {
        setChannels(data.channels || []);
      }
    } catch (err) {
      console.error('Fetch channels error:', err);
    }
  }, []);

  // Fetch posts
  const fetchPosts = useCallback(async () => {
    setIsLoadingPosts(true);
    try {
      const res = await fetch('/api/posts');
      const data = await res.json();
      if (res.ok) {
        setPosts(data.posts || []);
      }
    } catch (err) {
      console.error('Fetch posts error:', err);
    } finally {
      setIsLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPosts();
      fetchChannels();
    }
  }, [isAuthenticated, fetchPosts, fetchChannels]);

  // Periodic auto-check for scheduled posts while app is open
  useEffect(() => {
    if (!isAuthenticated) return;

    const hasPublishing = posts.some((p) => p.status === 'publishing');

    const checkScheduled = async () => {
      try {
        const res = await fetch('/api/cron/publish');
        if (res.ok) {
          const data = await res.json();
          if (data.processed && data.processed > 0) {
            fetchPosts();
          }
        }
      } catch {
        // silent check
      }
    };

    checkScheduled();
    // Fast 3s polling while a post is actively being sent to socials, otherwise 20s
    const pollInterval = hasPublishing ? 3000 : 20000;
    const interval = setInterval(() => {
      checkScheduled();
      if (hasPublishing) {
        fetchPosts();
      }
    }, pollInterval);

    return () => clearInterval(interval);
  }, [isAuthenticated, posts, fetchPosts]);

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    setIsAuthenticated(false);
  };

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-[#737373] dark:border-[#85858b] border-t-transparent animate-spin" />
      </div>
    );
  }

  const activeTelegramChannel = channels.find(
    (c) => c.platform === 'telegram' && c.is_active
  );
  const activeThreadsChannel = channels.find(
    (c) => c.platform === 'threads' && c.is_active
  );
  const tgCount = channels.filter((c) => c.platform === 'telegram').length;
  const thCount = channels.filter((c) => c.platform === 'threads').length;
  const scheduledCount = posts.filter(
    (p) => p.status === 'scheduled' || p.status === 'publishing'
  ).length;
  const hasPublishing = posts.some((p) => p.status === 'publishing');
  const failedCount = posts.filter((p) => p.status === 'failed').length;

  return (
    <div className="min-h-screen bg-[#f6f7f9] dark:bg-[#111113] text-[#171717] dark:text-[#ededed] flex flex-col selection:bg-sky-500/20 selection:text-sky-600 transition-colors duration-150">
      {/* Show login modal if unauthenticated */}
      {!isAuthenticated && (
        <LoginModal
          onSuccess={() => {
            setIsAuthenticated(true);
            fetchPosts();
            fetchChannels();
          }}
        />
      )}

      {/* Channels Management Modal */}
      <ChannelsManagerModal
        isOpen={isChannelsModalOpen}
        onClose={() => setIsChannelsModalOpen(false)}
        channels={channels}
        onRefreshChannels={fetchChannels}
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-14 border-b border-black/[0.08] dark:border-white/[0.08] bg-white/95 dark:bg-[#161618]/95 backdrop-blur-md px-4 lg:px-6 flex items-center shrink-0 transition-colors duration-150">
        <div className="w-full mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-[8px] bg-[#0284c7] dark:bg-[#0ea5e9] flex items-center justify-center text-white shrink-0">
              <Layers className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <h1 className="text-sm font-semibold text-[#171717] dark:text-[#ededed] whitespace-nowrap">
              Lazy-Post Studio
            </h1>

            <div className="hidden md:block w-px h-4 bg-black/[0.08] dark:bg-white/[0.08]" />

            <button
              type="button"
              onClick={() => setIsChannelsModalOpen(true)}
              className="hidden md:flex items-center gap-3 text-xs text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
              title="Управление каналами"
            >
              <span className="flex items-center gap-1.5 font-mono tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7] dark:bg-[#0ea5e9]" />
                TG · {tgCount}
              </span>
              <span className="flex items-center gap-1.5 font-mono tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-[#171717] dark:bg-[#ededed]" />
                Threads · {thCount}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Channels Management Button */}
            <button
              type="button"
              onClick={() => setIsChannelsModalOpen(true)}
              className="h-8 flex items-center gap-2 px-3 rounded-[8px] bg-[#f4f4f5] hover:bg-[#e8e8ea] dark:bg-[#232325] dark:hover:bg-[#2c2c2f] border border-black/[0.08] dark:border-white/[0.08] text-[#171717] dark:text-[#ededed] text-xs font-medium transition-colors duration-150 cursor-pointer"
              title="Управление каналами и ключами"
            >
              <Settings2 className="w-3.5 h-3.5 text-[#0284c7] dark:text-[#38bdf8]" strokeWidth={1.75} />
              <span>Каналы</span>
              <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                {channels.length}
              </span>
            </button>

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className="h-8 w-8 flex items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-white hover:bg-[#f4f4f5] dark:bg-[#19191b] dark:hover:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
              title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
              aria-label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>

            {/* Logout button */}
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="h-8 flex items-center gap-1.5 px-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-white hover:bg-[#f4f4f5] dark:bg-[#19191b] dark:hover:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] text-xs font-medium transition-colors duration-150 cursor-pointer"
                title="Выйти"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span className="hidden sm:inline">Выйти</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Workbench */}
      <main className="flex-1 flex flex-col lg:flex-row w-full pb-16 lg:pb-0 lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden">
        {/* Left Pane: Editorial Composer Canvas */}
        <section
          className={`${
            mobileView === 'editor' ? 'flex' : 'hidden'
          } lg:flex flex-1 flex-col min-w-0 bg-white dark:bg-[#161618] lg:border-r border-black/[0.08] dark:border-white/[0.08] lg:h-full lg:overflow-y-auto`}
        >
          <PostComposer
            channels={channels}
            editingPost={editingPost}
            onCancelEdit={() => setEditingPost(null)}
            onManageChannels={() => setIsChannelsModalOpen(true)}
            onPostCreated={() => {
              setEditingPost(null);
              setInspectorTab('queue');
              setMobileView('queue');
              fetchPosts();
            }}
            onPreviewChange={setPreviewData}
          />
        </section>

        {/* Mobile Queue / Preview View */}
        {mobileView === 'queue' && (
          <div className="lg:hidden flex-1 p-4 bg-[#f6f7f9] dark:bg-[#111113] anim-tab-fade">
            <PostsList
              posts={posts}
              isLoading={isLoadingPosts}
              onRefresh={fetchPosts}
              onEditPost={(post) => {
                setEditingPost(post);
                setMobileView('editor');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        )}
        {mobileView === 'preview' && (
          <div className="lg:hidden flex-1 p-4 bg-[#f6f7f9] dark:bg-[#111113] anim-tab-fade">
            <LivePreview
              title={previewData.title}
              titleLevel={previewData.titleLevel}
              contentHtml={previewData.contentHtml}
              threadsCustomText={previewData.threadsCustomText}
              mediaUrl={previewData.mediaUrl}
              telegramChannelName={activeTelegramChannel?.name}
              threadsChannelName={activeThreadsChannel?.name}
            />
          </div>
        )}

        {/* Right Pane: Desktop Sticky Inspector (Queue / Preview) */}
        <aside className="hidden lg:flex w-[420px] xl:w-[460px] shrink-0 bg-[#f6f7f9] dark:bg-[#111113] h-full flex-col">
          {/* Inspector Tabs with sliding bottom indicator */}
          <div
            role="tablist"
            aria-label="Панель инспектора"
            className="relative grid grid-cols-2 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#f6f7f9] dark:bg-[#111113] shrink-0"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-0.5 w-1/2 bg-[#0284c7] dark:bg-[#0ea5e9] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `translateX(${inspectorTab === 'preview' ? 100 : 0}%)`,
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'queue'}
              onClick={() => setInspectorTab('queue')}
              className={`h-11 text-xs font-medium flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer ${
                inspectorTab === 'queue'
                  ? 'text-[#171717] dark:text-[#ededed]'
                  : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
              }`}
            >
              <span>Очередь</span>
              <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                {scheduledCount}
              </span>
              {(hasPublishing || failedCount > 0 || scheduledCount > 0) && (
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    hasPublishing
                      ? 'bg-[#f59e0b]'
                      : failedCount > 0
                      ? 'bg-[#ef4444]'
                      : 'bg-[#0284c7] dark:bg-[#0ea5e9]'
                  }`}
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'preview'}
              onClick={() => setInspectorTab('preview')}
              className={`h-11 text-xs font-medium flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                inspectorTab === 'preview'
                  ? 'text-[#171717] dark:text-[#ededed]'
                  : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
              }`}
            >
              Предпросмотр
            </button>
          </div>

          {/* Scrollable Inspector Body */}
          <div className="flex-1 overflow-y-auto p-4">
            <div key={inspectorTab} className="anim-tab-fade">
              {inspectorTab === 'queue' ? (
                <PostsList
                  posts={posts}
                  isLoading={isLoadingPosts}
                  onRefresh={fetchPosts}
                  onEditPost={(post) => {
                    setEditingPost(post);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              ) : (
                <LivePreview
                  title={previewData.title}
                  titleLevel={previewData.titleLevel}
                  contentHtml={previewData.contentHtml}
                  threadsCustomText={previewData.threadsCustomText}
                  mediaUrl={previewData.mediaUrl}
                  telegramChannelName={activeTelegramChannel?.name}
                  threadsChannelName={activeThreadsChannel?.name}
                />
              )}
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Навигация"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-black/[0.08] dark:border-white/[0.08] bg-white/95 dark:bg-[#161618]/95 backdrop-blur-md grid grid-cols-3 pb-[env(safe-area-inset-bottom)]"
      >
        {(
          [
            { id: 'editor', label: 'Редактор', Icon: PenLine },
            { id: 'queue', label: `Очередь · ${scheduledCount}`, Icon: Clock },
            { id: 'preview', label: 'Превью', Icon: Eye },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = mobileView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMobileView(id)}
              aria-current={active ? 'page' : undefined}
              className={`h-14 flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-150 cursor-pointer ${
                active
                  ? 'text-[#0284c7] dark:text-[#38bdf8]'
                  : 'text-[#737373] dark:text-[#85858b]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={active ? 2 : 1.5} />
              <span className="tabular-nums">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
