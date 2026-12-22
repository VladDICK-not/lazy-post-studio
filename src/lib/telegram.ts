/**
 * Telegram Bot API client for channel posting and admin alerts.
 */

interface TelegramPostOptions {
  htmlContent: string;
  richHtml?: string;
  mediaUrl?: string | null;
  botToken?: string;
  channelId?: string;
}

interface TelegramResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export async function publishToTelegram({
  htmlContent,
  richHtml,
  mediaUrl,
  botToken = process.env.TELEGRAM_BOT_TOKEN,
  channelId = process.env.TELEGRAM_CHANNEL_ID,
}: TelegramPostOptions): Promise<TelegramResult> {
  if (!botToken || !channelId) {
    return {
      success: false,
      error: 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHANNEL_ID is not configured in environment variables.',
    };
  }

  try {
    const baseUrl = `https://api.telegram.org/bot${botToken}`;
    const trimmedMedia = mediaUrl?.trim() || '';

    // 1. Try Telegram Bot API 10.1+ Rich Messages (supports <h1>-<h6>, lists, quotes, inline media, up to 32768 chars)
    if (richHtml && richHtml.trim() !== '') {
      const richMessage: Record<string, unknown> = { html: richHtml };
      if (trimmedMedia) {
        richMessage.media = [
          {
            id: 'cover',
            media: { type: 'photo', media: trimmedMedia },
          },
        ];
      }

      const richResponse = await fetch(`${baseUrl}/sendRichMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: channelId,
          rich_message: richMessage,
        }),
      });

      const richData = await richResponse.json();
      if (richData.ok) {
        return {
          success: true,
          messageId: String(richData.result.message_id),
        };
      }

      console.warn('[Telegram sendRichMessage fallback]:', richData.description);
    }

    // 2. Classic Bot API fallback
    if (trimmedMedia) {
      if (htmlContent.length > 1024) {
        // Send photo without caption first to avoid 1024-char caption limit, then send full HTML text
        const photoRes = await fetch(`${baseUrl}/sendPhoto`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: channelId,
            photo: trimmedMedia,
          }),
        });
        const photoData = await photoRes.json();
        if (!photoData.ok) {
          throw new Error(photoData.description || 'Failed to send photo to Telegram');
        }

        const msgRes = await fetch(`${baseUrl}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: channelId,
            text: htmlContent,
            parse_mode: 'HTML',
            disable_web_page_preview: false,
          }),
        });
        const msgData = await msgRes.json();
        if (!msgData.ok) {
          throw new Error(msgData.description || 'Failed to send message to Telegram');
        }

        return {
          success: true,
          messageId: String(msgData.result.message_id),
        };
      }

      // Send Photo with caption
      const response = await fetch(`${baseUrl}/sendPhoto`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: channelId,
          photo: trimmedMedia,
          caption: htmlContent,
          parse_mode: 'HTML',
        }),
      });

      const data = await response.json();
      if (!data.ok) {
        throw new Error(data.description || 'Failed to send photo to Telegram');
      }

      return {
        success: true,
        messageId: String(data.result.message_id),
      };
    } else {
      // Send Text Message
      const response = await fetch(`${baseUrl}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: channelId,
          text: htmlContent,
          parse_mode: 'HTML',
          disable_web_page_preview: false,
        }),
      });

      const data = await response.json();
      if (!data.ok) {
        throw new Error(data.description || 'Failed to send message to Telegram');
      }

      return {
        success: true,
        messageId: String(data.result.message_id),
      };
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[Telegram Publish Error]:', message);
    return {
      success: false,
      error: message,
    };
  }
}

/**
 * Sends a private notification to the owner's Telegram account.
 */
export async function sendAdminNotification(
  message: string,
  botToken = process.env.TELEGRAM_BOT_TOKEN,
  adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID
): Promise<void> {
  if (!botToken || !adminChatId) return;

  try {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: adminChatId,
        text: message,
        parse_mode: 'HTML',
      }),
    });
  } catch (err) {
    console.error('[Telegram Admin Notification Failed]:', err);
  }
}
