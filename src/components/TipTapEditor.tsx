'use client';

import React from 'react';
import { Mark, mergeAttributes } from '@tiptap/core';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading2,
  Heading3,
  Type,
  EyeOff,
  Code,
  SquareCode,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Minus,
  RotateCcw,
} from 'lucide-react';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    spoiler: {
      toggleSpoiler: () => ReturnType;
    };
  }
}

const TelegramSpoiler = Mark.create({
  name: 'spoiler',

  parseHTML() {
    return [{ tag: 'span.tg-spoiler' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'tg-spoiler' }), 0];
  },

  addCommands() {
    return {
      toggleSpoiler:
        () =>
        ({ commands }) =>
          commands.toggleMark(this.name),
    };
  },
});

interface TipTapEditorProps {
  content: string;
  onChange: (html: string, plainText: string) => void;
  placeholder?: string;
}

export function TipTapEditor({
  content,
  onChange,
  placeholder = 'Текст новости',
}: TipTapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: false,
        heading: { levels: [2, 3] },
        bulletList: { keepMarks: true, keepAttributes: false },
        orderedList: { keepMarks: true, keepAttributes: false },
      }),
      TelegramSpoiler,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-[#0284c7] dark:text-[#0ea5e9] underline cursor-pointer font-medium',
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class:
          'focus:outline-none p-4 min-h-[160px] text-[#171717] dark:text-[#ededed] text-sm leading-relaxed',
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      const plain = editor.getText();
      onChange(html, plain);
    },
  });

  React.useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content || '');
    }
  }, [content, editor]);

  const setLink = () => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('URL ссылки:', previousUrl);

    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  if (!editor) {
    return (
      <div className="w-full h-44 rounded-xl bg-[#f4f4f5] dark:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08]" />
    );
  }

  const btnClass = (active: boolean) =>
    `w-8 h-8 flex items-center justify-center rounded-[6px] transition-colors duration-150 cursor-pointer ${
      active
        ? 'bg-[#e4e4e7] dark:bg-[#323236] text-[#171717] dark:text-[#ededed]'
        : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
    }`;

  const plainText = editor.getText().trim();
  const charCount = plainText.length;
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;

  const headingIndex = editor.isActive('heading', { level: 2 })
    ? 1
    : editor.isActive('heading', { level: 3 })
    ? 2
    : editor.isActive('paragraph')
    ? 0
    : -1;

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] overflow-hidden focus-within:border-[#0284c7] dark:focus-within:border-[#0ea5e9] transition-colors duration-150">
      {/* Editor Toolbar */}
      <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-1 p-2 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] shrink-0">
        <div
          className="relative grid grid-cols-3 p-0.5 rounded-[7px] bg-black/[0.05] dark:bg-white/[0.05] shrink-0"
          role="group"
          aria-label="Стиль абзаца"
        >
          {headingIndex >= 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-[5px] bg-white dark:bg-[#323236] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateX(${headingIndex * 100}%)` }}
            />
          )}
          <button
            type="button"
            onClick={() => editor.chain().focus().setParagraph().run()}
            className={`relative z-10 w-8 h-8 flex items-center justify-center rounded-[5px] transition-colors duration-200 cursor-pointer ${
              headingIndex === 0
                ? 'text-[#171717] dark:text-[#ededed]'
                : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
            }`}
            aria-pressed={headingIndex === 0}
            aria-label="Обычный текст"
            title="Обычный текст"
          >
            <Type className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`relative z-10 w-8 h-8 flex items-center justify-center rounded-[5px] transition-colors duration-200 cursor-pointer ${
              headingIndex === 1
                ? 'text-[#171717] dark:text-[#ededed]'
                : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
            }`}
            aria-pressed={headingIndex === 1}
            aria-label="Подзаголовок H2"
            title="Подзаголовок H2"
          >
            <Heading2 className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`relative z-10 w-8 h-8 flex items-center justify-center rounded-[5px] transition-colors duration-200 cursor-pointer ${
              headingIndex === 2
                ? 'text-[#171717] dark:text-[#ededed]'
                : 'text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]'
            }`}
            aria-pressed={headingIndex === 2}
            aria-label="Подзаголовок H3"
            title="Подзаголовок H3"
          >
            <Heading3 className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.08] mx-1 shrink-0" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`${btnClass(editor.isActive('bold'))} shrink-0`}
          aria-pressed={editor.isActive('bold')}
          aria-label="Жирный"
          title="Жирный"
        >
          <Bold className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`${btnClass(editor.isActive('italic'))} shrink-0`}
          aria-pressed={editor.isActive('italic')}
          aria-label="Курсив"
          title="Курсив"
        >
          <Italic className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`${btnClass(editor.isActive('underline'))} shrink-0`}
          aria-pressed={editor.isActive('underline')}
          aria-label="Подчёркнутый"
          title="Подчёркнутый"
        >
          <UnderlineIcon className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`${btnClass(editor.isActive('strike'))} shrink-0`}
          aria-pressed={editor.isActive('strike')}
          aria-label="Зачёркнутый"
          title="Зачёркнутый"
        >
          <Strikethrough className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleSpoiler().run()}
          className={`${btnClass(editor.isActive('spoiler'))} shrink-0`}
          aria-pressed={editor.isActive('spoiler')}
          aria-label="Спойлер (Telegram)"
          title="Спойлер (Telegram)"
        >
          <EyeOff className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.08] mx-1 shrink-0" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={`${btnClass(editor.isActive('code'))} shrink-0`}
          aria-pressed={editor.isActive('code')}
          aria-label="Моноширинный код"
          title="Моноширинный код"
        >
          <Code className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`${btnClass(editor.isActive('codeBlock'))} shrink-0`}
          aria-pressed={editor.isActive('codeBlock')}
          aria-label="Блок кода"
          title="Блок кода"
        >
          <SquareCode className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.08] mx-1 shrink-0" />

        <button
          type="button"
          onClick={setLink}
          className={`${btnClass(editor.isActive('link'))} shrink-0`}
          aria-pressed={editor.isActive('link')}
          aria-label="Ссылка"
          title="Ссылка"
        >
          <LinkIcon className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`${btnClass(editor.isActive('bulletList'))} shrink-0`}
          aria-pressed={editor.isActive('bulletList')}
          aria-label="Маркированный список"
          title="Маркированный список"
        >
          <List className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`${btnClass(editor.isActive('orderedList'))} shrink-0`}
          aria-pressed={editor.isActive('orderedList')}
          aria-label="Нумерованный список"
          title="Нумерованный список"
        >
          <ListOrdered className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`${btnClass(editor.isActive('blockquote'))} shrink-0`}
          aria-pressed={editor.isActive('blockquote')}
          aria-label="Цитата"
          title="Цитата"
        >
          <Quote className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className={`${btnClass(false)} shrink-0`}
          aria-label="Разделитель"
          title="Разделитель"
        >
          <Minus className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.08] mx-1 shrink-0" />

        <button
          type="button"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          className={`${btnClass(false)} shrink-0`}
          aria-label="Очистить форматирование"
          title="Очистить форматирование"
        >
          <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* Editor Area */}
      <EditorContent editor={editor} className="flex-1 overflow-y-auto min-h-0" />

      {/* Editor Status Footer */}
      <div className="flex items-center justify-between gap-4 border-t border-black/[0.08] dark:border-white/[0.08] px-3 py-1.5 bg-[#f4f4f5]/60 dark:bg-[#232325]/50 text-[11px] text-[#737373] dark:text-[#85858b] shrink-0">
        <span className="font-mono tabular-nums">
          {charCount} симв. · {wordCount} слов
        </span>
        <span className="hidden sm:inline font-mono text-[11px]">
          ⌘↵ сохранить
        </span>
      </div>
    </div>
  );
}
