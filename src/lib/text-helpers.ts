/**
 * Helpers for formatting text for Telegram and Threads.
 */

export function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Converts rich HTML from TipTap into Telegram Bot API 10.1+ Rich Message HTML.
 * Supports: h1-h6, p, br, b, strong, i, em, u, s, strike, del, a[href], code, pre,
 * ul, ol, li, blockquote (incl. expandable), span.tg-spoiler, hr, img[src="tg://..."].
 */
export function formatForTelegramRichHtml(
  title: string,
  html: string,
  includeCoverMedia = false
): string {
  const parts: string[] = [];

  if (includeCoverMedia) {
    parts.push('<img src="tg://photo?id=cover">');
  }

  if (title?.trim()) {
    parts.push(`<h1>${escapeHtml(title.trim())}</h1>`);
  }

  if (html) {
    let body = html;

    // Normalize spoiler spans so only class="tg-spoiler" is kept
    body = body.replace(
      /<span[^>]*class="[^"]*\btg-spoiler\b[^"]*"[^>]*>/gi,
      '<span class="tg-spoiler">'
    );

    // Strip any unsupported tags while preserving allowed Telegram Rich Message tags
    body = body.replace(
      /<(?!\/?(h[1-6]|p|br|b|strong|i|em|u|ins|s|strike|del|a|code|pre|ul|ol|li|blockquote|hr)\b|span\s+class="tg-spoiler"|\/span\b|img\s+src="tg:\/\/)[^>]+>/gi,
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
 * Telegram supports: <b>, <strong>, <i>, <em>, <u>, <s>, <a href="...">, <code>, <pre>, <blockquote>, <span class="tg-spoiler">
 */
export function formatForTelegram(html: string): string {
  if (!html) return '';

  let text = html;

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

  // Normalize spoiler spans
  text = text.replace(
    /<span[^>]*class="[^"]*\btg-spoiler\b[^"]*"[^>]*>/gi,
    '<span class="tg-spoiler">'
  );

  // Preserve supported tags: <b>, <i>, <u>, <s>, <a>, <code>, <pre>, <blockquote>, <span class="tg-spoiler">
  // Clean other unsupported HTML tags
  text = text.replace(
    /<(?!\/?(b|strong|i|em|u|ins|s|strike|del|a\s|\/a|code|pre|blockquote)\b|span\s+class="tg-spoiler"|\/span\b)[^>]+>/gi,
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

  let text = html;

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
