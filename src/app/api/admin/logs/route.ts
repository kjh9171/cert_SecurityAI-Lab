import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendSuspiciousActivityAlert } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

interface LogEntry {
  id: string;
  level: string;
  category: string;
  message: string;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  method: string | null;
  targetResource: string | null;
  targetId: string | null;
  createdAt: Date;
  metadata: unknown;
  logType: 'SYSTEM' | 'ACTIVITY';
}

// GET: 로그 목록 조회 (시스템 로그 + 활동 로그)
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const url = new URL(request.url);
    const take = parseInt(url.searchParams.get('take') || '200');
    const typeFilter = url.searchParams.get('type');

    // 시스템 로그 조회
    let systemLogs: LogEntry[] = [];
    if (!typeFilter || typeFilter === 'all' || typeFilter === 'system') {
      const sysLogs = await prisma.systemLog.findMany({
        orderBy: { createdAt: 'desc' },
        take,
      });
      systemLogs = sysLogs.map(log => ({
        id: log.id,
        level: log.level,
        category: log.category,
        message: log.message,
        userId: log.userId,
        userName: log.userName,
        userEmail: null,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        method: null,
        targetResource: null,
        targetId: null,
        createdAt: log.createdAt,
        metadata: log.metadata,
        logType: 'SYSTEM' as const,
      }));
    }

    // 활동 로그 조회
    let activityLogs: LogEntry[] = [];
    if (!typeFilter || typeFilter === 'all' || typeFilter === 'activity') {
      const actLogs = await prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take,
      });
      activityLogs = actLogs.map(log => ({
        id: log.id,
        level: log.statusCode && log.statusCode >= 400 ? 'ERROR' : 'INFO',
        category: 'USER_ACTION',
        message: `${log.actionType} - ${log.targetResource || 'N/A'}`,
        userId: log.userId,
        userName: log.userName,
        userEmail: log.userEmail,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        method: log.method || null,
        targetResource: log.targetResource,
        targetId: log.targetId,
        createdAt: log.createdAt,
        metadata: log.metadata,
        logType: 'ACTIVITY' as const,
      }));
    }

    // 합쳐서 시간순 정렬
    const allLogs: LogEntry[] = [...systemLogs, ...activityLogs]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, take);

    // 이상 행위 감지 로직
    for (const log of allLogs) {
      if (log.level === 'ERROR' || log.level === 'CRITICAL') {
        await sendSuspiciousActivityAlert(
          `[${log.category}] ${log.level}`,
          log.message,
          log.userName || undefined,
          log.ipAddress || undefined,
          `자동 감지: ${log.logType === 'ACTIVITY' ? '활동 로그' : '시스템 로그'} 분석`
        ).catch(() => {});
      }
    }

    return NextResponse.json(allLogs);
  } catch (error) {
    console.error('Failed to fetch logs:', error);
    return NextResponse.json({ error: '로그 조회 실패' }, { status: 500 });
  }
}
