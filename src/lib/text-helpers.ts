/**
 * Helpers for formatting text for Telegram and Threads.
 */

export function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export type TitleLevel = 'h1' | 'h2' | 'h3' | 'normal';

const TITLE_LEVEL_META_RE = /^<!--tg-title:(h1|h2|h3|normal)-->/;

export function extractTitleLevel(html: string): TitleLevel {
  if (!html) return 'h1';
  const match = html.match(TITLE_LEVEL_META_RE);
  return match ? (match[1] as TitleLevel) : 'h1';
}

export function stripTitleLevelMeta(html: string): string {
  if (!html) return '';
  return html.replace(TITLE_LEVEL_META_RE, '');
}

export function embedTitleLevelMeta(html: string, level: TitleLevel): string {
  const clean = stripTitleLevelMeta(html);
  if (level === 'h1') return clean;
  return `<!--tg-title:${level}-->${clean}`;
}

/**
 * Converts rich HTML from TipTap into Telegram Bot API 10.1+ Rich Message HTML.
 * Supports: h1-h6, p, br, b, strong, i, em, u, s, strike, del, a[href], code, pre,
 * ul, ol, li, blockquote (incl. expandable), tg-spoiler, hr, img[src="tg://..."].
 */
export function formatForTelegramRichHtml(
  title: string,
  html: string,
  includeCoverMedia = false,
  titleLevel?: TitleLevel
): string {
  const parts: string[] = [];

  if (includeCoverMedia) {
    parts.push('<img src="tg://photo?id=cover">');
  }

  const level: TitleLevel = titleLevel || extractTitleLevel(html);
  const rawHtml = stripTitleLevelMeta(html);

  if (title?.trim()) {
    const escaped = escapeHtml(title.trim());
    if (level === 'h2') {
      parts.push(`<h2>${escaped}</h2>`);
    } else if (level === 'h3') {
      parts.push(`<h3>${escaped}</h3>`);
    } else if (level === 'normal') {
      parts.push(`<p><b>${escaped}</b></p>`);
    } else {
      parts.push(`<h1>${escaped}</h1>`);
    }
  }

  if (rawHtml) {
    let body = rawHtml;

    // Convert TipTap spoiler spans to canonical Telegram <tg-spoiler> tag
    body = body.replace(
      /<span[^>]*class="[^"]*\btg-spoiler\b[^"]*"[^>]*>([\s\S]*?)<\/span>/gi,
      '<tg-spoiler>$1</tg-spoiler>'
    );

    // Strip any unsupported tags while preserving allowed Telegram Rich Message tags
    body = body.replace(
      /<(?!\/?(h[1-6]|p|br|b|strong|i|em|u|ins|s|strike|del|a|code|pre|ul|ol|li|blockquote|tg-spoiler|hr)\b|span\s+class="tg-spoiler"|\/span\b|img\s+src="tg:\/\/)[^>]+>/gi,
      ''
    );

    // Drop trailing empty paragraphs emitted by TipTap
    body = body.replace(/(<p[^>]*>\s*(?:<br\s*\/?>)?\s*<\/p>\s*)+$/gi, '').trim();

    if (body) {
      parts.push(body);
    }
  }

  return parts.join('\n').trim();
}

/**
 * Converts rich HTML from TipTap into Telegram Bot API compatible HTML format.
 * Telegram supports: <b>, <strong>, <i>, <em>, <u>, <s>, <a href="...">, <code>, <pre>, <blockquote>, <tg-spoiler>
 */
export function formatForTelegram(html: string): string {
  if (!html) return '';

  let text = stripTitleLevelMeta(html);

  // Handle headers: wrap content in <b> and append newlines
  text = text.replace(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi, '<b>$1</b>\n\n');

  // Handle horizontal rules
  text = text.replace(/<hr\s*[\/]?>/gi, '\n———\n');

  // Handle blockquotes
  text = text.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, '<blockquote>$1</blockquote>\n\n');

  // Handle lists
  text = text.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '• $1\n');
  text = text.replace(/<\/(ul|ol)>/gi, '\n');
  text = text.replace(/<(ul|ol)[^>]*>/gi, '');

  // Handle paragraphs and line breaks
  text = text.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '$1\n\n');
  text = text.replace(/<br\s*[\/]?>/gi, '\n');

  // Convert spoiler spans to canonical Telegram <tg-spoiler> tag
  text = text.replace(
    /<span[^>]*class="[^"]*\btg-spoiler\b[^"]*"[^>]*>([\s\S]*?)<\/span>/gi,
    '<tg-spoiler>$1</tg-spoiler>'
  );

  // Preserve supported tags: <b>, <i>, <u>, <s>, <a>, <code>, <pre>, <blockquote>, <tg-spoiler>
  // Clean other unsupported HTML tags
  text = text.replace(
    /<(?!\/?(b|strong|i|em|u|ins|s|strike|del|a\s|\/a|code|pre|blockquote|tg-spoiler)\b|span\s+class="tg-spoiler"|\/span\b)[^>]+>/gi,
    ''
  );

  // Normalize multiple newlines (at most 2 consecutive newlines)
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  return text;
}

/**
 * Strips HTML tags and returns clean plain text formatted for Threads.
 * Preserves links from <a href="URL">text</a> by outputting "text (URL)" if they differ.
 */
export function formatForThreads(html: string): string {
  if (!html) return '';

  let text = stripTitleLevelMeta(html);

  // Format links nicely: "Title (https://...)" or just "https://..." if text is identical
  text = text.replace(/<a\s+(?:[^>]*?\s+)?href="([^"]*)"[^>]*>(.*?)<\/a>/gi, (_, href, anchorText) => {
    const cleanAnchor = anchorText.replace(/<[^>]+>/g, '').trim();
    if (!cleanAnchor || cleanAnchor === href) return href;
    return `${cleanAnchor} (${href})`;
  });

  // Handle headings, horizontal rules, and blockquotes
  text = text.replace(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi, '$1\n\n');
  text = text.replace(/<hr\s*[\/]?>/gi, '\n———\n');
  text = text.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, quoteInner) => {
    const cleaned = quoteInner.replace(/<[^>]+>/g, '').trim();
    return cleaned ? `«${cleaned}»\n\n` : '';
  });

  // Handle list items
  text = text.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '• $1\n');

  // Handle paragraphs and breaks
  text = text.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '$1\n\n');
  text = text.replace(/<br\s*[\/]?>/gi, '\n');

  // Strip all remaining HTML tags
  text = text.replace(/<[^>]+>/g, '');

  // Decode common HTML entities
  text = text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  // Normalize whitespace and newlines
  text = text.replace(/[ \t]+/g, ' ');
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  return text;
}

/**
 * Get character count of text (Threads limit is 500)
 */
export function getCharacterCount(text: string): number {
  return text ? text.length : 0;
}
