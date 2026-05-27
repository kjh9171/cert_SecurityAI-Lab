/**
 * Telegram Alert Utility
 * Sends admin notifications for abnormal activities, errors, and key events.
 * Uses TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID from environment variables.
 */

const TELEGRAM_API = 'https://api.telegram.org';

function getConfig() {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  return { botToken, chatId };
}

/**
 * Send a text message to the configured Telegram chat.
 * Returns true if sent successfully, false otherwise.
 * Never throws - failures are silently logged.
 */
export async function sendTelegramAlert(text: string): Promise<boolean> {
  const { botToken, chatId } = getConfig();
  if (!botToken || !chatId) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[Telegram] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID');
    }
    return false;
  }

  try {
    const res = await fetch(`${TELEGRAM_API}/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error('[Telegram] Send failed:', err);
      return false;
    }
    return true;
  } catch (error) {
    console.error('[Telegram] Send error:', error);
    return false;
  }
}

/**
 * Send a formatted alert about an abnormal activity or error.
 */
export async function sendAbnormalActivityAlert(params: {
  type: string;
  action: string;
  user?: { name?: string | null; email?: string | null };
  target?: string | null;
  detail?: string;
}) {
  const { type, action, user, target, detail } = params;
  const userName = user?.name || user?.email || '알 수 없음';
  const emoji = getTypeEmoji(type);

  const text = [
    `🚨 <b>이상 활동 감지</b>`,
    ``,
    `${emoji} <b>유형:</b> ${type}`,
    `👤 <b>사용자:</b> ${userName}`,
    `📋 <b>액션:</b> ${action}`,
    target ? `🎯 <b>대상:</b> ${target}` : null,
    detail ? `📄 <b>상세:</b> ${detail}` : null,
    ``,
    `⏱ ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`,
  ]
    .filter(Boolean)
    .join('\n');

  return sendTelegramAlert(text);
}

/**
 * Send a formatted alert about a system error.
 */
export async function sendErrorAlert(params: {
  source: string;
  message: string;
  userId?: string;
  detail?: string;
}) {
  const { source, message, userId, detail } = params;

  const text = [
    `🔥 <b>시스템 오류 알림</b>`,
    ``,
    `📍 <b>위치:</b> ${source}`,
    `📄 <b>내용:</b> ${message}`,
    userId ? `👤 <b>사용자:</b> ${userId}` : null,
    detail ? `📎 <b>상세:</b> ${detail}` : null,
    ``,
    `⏱ ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`,
  ]
    .filter(Boolean)
    .join('\n');

  return sendTelegramAlert(text);
}

/**
 * Send a payment-related alert to admin.
 */
export async function sendPaymentAlert(params: {
  action: 'requested' | 'approved' | 'rejected' | 'refunded';
  user: { name?: string | null; email?: string | null };
  plan: string;
  amount?: number | null;
  adminName?: string;
  reason?: string;
}) {
  const { action, user, plan, amount, adminName, reason } = params;
  const userName = user?.name || user?.email || '알 수 없음';

  const actionLabels: Record<string, string> = {
    requested: '📋 결제 요청',
    approved: '✅ 결제 승인',
    rejected: '❌ 결제 거절',
    refunded: '🔄 환불 처리',
  };

  const text = [
    `<b>${actionLabels[action]}</b>`,
    ``,
    `👤 <b>사용자:</b> ${userName}`,
    `📦 <b>플랜:</b> ${plan}`,
    amount ? `💰 <b>금액:</b> $${amount}` : null,
    adminName ? `🔑 <b>처리자:</b> ${adminName}` : null,
    reason ? `📝 <b>사유:</b> ${reason}` : null,
    ``,
    `⏱ ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`,
  ]
    .filter(Boolean)
    .join('\n');

  return sendTelegramAlert(text);
}

function getTypeEmoji(type: string): string {
  const map: Record<string, string> = {
    LOGIN: '🔑',
    LOGOUT: '🚪',
    ASSET_CREATE: '➕',
    ASSET_UPDATE: '✏️',
    ASSET_DELETE: '🗑️',
    SCAN_UPLOAD: '📤',
    SCAN_ANALYZE: '🔬',
    REPORT_VIEW: '📊',
    GAP_UPDATE: '📝',
    MANUAL_UPDATE: '📄',
    INQUIRY_CREATE: '📬',
    ADMIN_ACTION: '⚙️',
    PAYMENT: '💳',
    ERROR: '🔥',
    SIGNUP: '🎉',
  };
  return map[type] || '⚠️';
}
