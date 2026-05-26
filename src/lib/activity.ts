import prisma from '@/lib/prisma';

type LogType = 'LOGIN' | 'LOGOUT' | 'ASSET_CREATE' | 'ASSET_UPDATE' | 'ASSET_DELETE'
  | 'SCAN_UPLOAD' | 'SCAN_ANALYZE' | 'REPORT_VIEW' | 'GAP_UPDATE'
  | 'MANUAL_UPDATE' | 'INQUIRY_CREATE' | 'ADMIN_ACTION';

/**
 * Create an activity log entry for the given user.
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
  } catch (error) {
    // Don't let logging failure break the main operation
    console.error('[ActivityLog] Failed to log activity:', error);
  }
}
