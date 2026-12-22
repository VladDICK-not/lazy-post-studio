'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  LogOut,
  Layers,
  Sun,
  Moon,
  Settings2,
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
    setTheme(nextTheme);
    localStorage.setItem('cps_theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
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

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] flex flex-col selection:bg-sky-500/20 selection:text-sky-600 transition-colors duration-150">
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
      <header className="sticky top-0 z-40 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#fafafa]/90 dark:bg-[#141415]/90 backdrop-blur-md px-4 lg:px-8 h-16 flex items-center transition-colors duration-150">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-[8px] bg-[#171717] dark:bg-[#ededed] flex items-center justify-center text-[#fafafa] dark:text-[#141415] shrink-0">
              <Layers className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-medium text-[#171717] dark:text-[#ededed] leading-5 truncate">
                Lazy-Post Studio
              </h1>
              <p className="text-xs text-[#737373] dark:text-[#85858b] leading-4 truncate hidden sm:block">
                Редактор и отложенная публикация в Telegram и Threads
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Channels Management Button */}
            <button
              type="button"
              onClick={() => setIsChannelsModalOpen(true)}
              className="h-9 flex items-center gap-2 px-3 rounded-[8px] bg-[#f4f4f5] hover:bg-[#e8e8ea] dark:bg-[#232325] dark:hover:bg-[#2c2c2f] border border-black/[0.08] dark:border-white/[0.08] text-[#171717] dark:text-[#ededed] text-xs font-medium transition-colors duration-150 cursor-pointer"
              title="Управление каналами и ключами"
            >
              <Settings2 className="w-4 h-4 text-[#525252] dark:text-[#a1a1a6]" strokeWidth={1.5} />
              <span>Каналы</span>
              <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                {channels.length}
              </span>
            </button>

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className="h-9 w-9 flex items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-white hover:bg-[#f4f4f5] dark:bg-[#19191b] dark:hover:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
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
                className="h-9 flex items-center gap-2 px-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-white hover:bg-[#f4f4f5] dark:bg-[#19191b] dark:hover:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] text-xs font-medium transition-colors duration-150 cursor-pointer"
                title="Выйти"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Выйти</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Post Composer (7 cols) */}
          <div className="lg:col-span-7">
            <PostComposer
              channels={channels}
              editingPost={editingPost}
              onCancelEdit={() => setEditingPost(null)}
              onManageChannels={() => setIsChannelsModalOpen(true)}
              onPostCreated={() => {
                setEditingPost(null);
                fetchPosts();
              }}
              onPreviewChange={setPreviewData}
            />
          </div>

          {/* Right Column: Live Preview & Posts Queue (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <LivePreview
              title={previewData.title}
              titleLevel={previewData.titleLevel}
              contentHtml={previewData.contentHtml}
              threadsCustomText={previewData.threadsCustomText}
              mediaUrl={previewData.mediaUrl}
              telegramChannelName={activeTelegramChannel?.name}
              threadsChannelName={activeThreadsChannel?.name}
            />

            <PostsList
              posts={posts}
              isLoading={isLoadingPosts}
              onRefresh={fetchPosts}
              onEditPost={(post) => {
                setEditingPost(post);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-black/[0.08] dark:border-white/[0.08] py-4 px-6 text-center text-xs text-[#737373] dark:text-[#85858b] transition-colors duration-150">
        <p>Lazy-Post Studio</p>
      </footer>
    </div>
  );
}
