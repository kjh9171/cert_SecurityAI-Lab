import prisma from '@/lib/prisma';
import { sendAbnormalActivityAlert, sendErrorAlert } from '@/lib/telegram';

export type LogType = 'LOGIN' | 'LOGOUT' | 'ASSET_CREATE' | 'ASSET_UPDATE' | 'ASSET_DELETE'
  | 'SCAN_UPLOAD' | 'SCAN_ANALYZE' | 'SCAN_UPDATE' | 'SCAN_DELETE'
  | 'REPORT_VIEW' | 'REPORT_CREATE' | 'REPORT_UPDATE' | 'REPORT_DELETE'
  | 'GAP_UPDATE' | 'MANUAL_UPDATE' | 'INQUIRY_CREATE' | 'ADMIN_ACTION'
  | 'NETWORK_DIAGRAM_CREATE' | 'NETWORK_DIAGRAM_DELETE';

// Abnormal activity patterns that trigger Telegram alerts
const ABNORMAL_PATTERNS: { types: LogType[]; threshold?: number }[] = [
  { types: ['ADMIN_ACTION'] },              // All admin actions
  { types: ['ASSET_DELETE'] },               // Asset deletions
  { types: ['LOGIN'], threshold: 10 },       // 10+ logins in short period = brute force
  { types: ['SCAN_UPLOAD'], threshold: 20 }, // Bulk uploads
];

// Track login attempts per user for brute force detection
const loginCache = new Map<string, { count: number; lastReset: number }>();
const LOGIN_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

function checkAbnormal(userId: string, type: LogType, action: string): boolean {
  // All admin actions are abnormal
  if (type === 'ADMIN_ACTION') return true;

  // Login rate limiting
  if (type === 'LOGIN') {
    const now = Date.now();
    const entry = loginCache.get(userId) || { count: 0, lastReset: now };
    if (now - entry.lastReset > LOGIN_WINDOW_MS) {
      entry.count = 0;
      entry.lastReset = now;
    }
    entry.count++;
    loginCache.set(userId, entry);
    if (entry.count >= 10) return true;
  }

  // Bulk scan uploads
  if (type === 'SCAN_UPLOAD') {
    const now = Date.now();
    const key = `upload:${userId}`;
    const entry = loginCache.get(key) || { count: 0, lastReset: now };
    if (now - entry.lastReset > LOGIN_WINDOW_MS) {
      entry.count = 0;
      entry.lastReset = now;
    }
    entry.count++;
    loginCache.set(key, entry);
    if (entry.count >= 20) return true;
  }

  return false;
}

/**
 * Create an activity log entry for the given user.
 * Sends Telegram alert for abnormal activities (admin actions, brute force, bulk ops).
 */
export async function logActivity(params: {
  userId: string;
  type: LogType;
  action: string;
  target?: string;
  ip?: string;
  userAgent?: string;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId,
        type: params.type,
        action: params.action,
        target: params.target || null,
        ip: params.ip || null,
        userAgent: params.userAgent || null,
      },
    });

    // Check for abnormal patterns and send Telegram alert
    if (checkAbnormal(params.userId, params.type, params.action)) {
      const user = await prisma.user.findUnique({
        where: { id: params.userId },
        select: { name: true, email: true },
      });

      // Fire-and-forget Telegram alert (don't await to avoid blocking)
      sendAbnormalActivityAlert({
        type: params.type,
        action: params.action,
        user: user ? { name: user.name, email: user.email } : undefined,
        target: params.target,
        detail: params.ip ? `IP: ${params.ip}` : undefined,
      }).catch(() => {});

      // Also create an in-app notification for admins
      const admins = await prisma.user.findMany({
        where: { role: 'ADMIN' },
        select: { id: true },
      });
      for (const admin of admins) {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            type: 'system',
            title: '⚠️ 이상 활동 감지',
            message: `${user?.name || user?.email || '알 수 없음'}님이 ${params.action} (${params.type})`,
            link: '/admin',
          },
        }).catch(() => {});
      }
    }
  } catch (error) {
    // Don't let logging failure break the main operation
    console.error('[ActivityLog] Failed to log activity:', error);
  }
}

/**
 * Log a system error and send Telegram alert to admin.
 */
export async function logError(params: {
  source: string;
  message: string;
  userId?: string;
  detail?: string;
}) {
  console.error(`[${params.source}] ${params.message}`, params.detail || '');

  // Send Telegram alert for errors
  await sendErrorAlert(params).catch(() => {});

  // Create admin notification
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    });
    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          type: 'system',
          title: `🔥 시스템 오류: ${params.source}`,
          message: params.message.substring(0, 200),
          link: '/admin',
        },
      }).catch(() => {});
    }
  } catch {
    // Ignore notification failures
  }
}
