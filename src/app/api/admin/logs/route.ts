import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendSuspiciousActivityAlert } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

// GET: 로그 목록 조회 (이상 행위 감지 기능 포함)
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const url = new URL(request.url);
    const take = parseInt(url.searchParams.get('take') || '500');
    const level = url.searchParams.get('level');

    let where = {};
    if (level) {
      where = { level };
    }

    const logs = await prisma.systemLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
    });

    // 이상 행위 감지 로직
    for (const log of logs) {
      // 위험도 높은 로그 감지 시 텔레그램 알림
      if (log.level === 'ERROR' || log.level === 'CRITICAL') {
        const isAlert = await sendSuspiciousActivityAlert(
          `[${log.category}] ${log.level}`,
          log.message,
          log.userName || undefined,
          log.ipAddress || undefined,
          `자동 감지: 시스템 로그 분석`
        ).catch(() => false);

        if (isAlert) {
          console.log(`[ALERT] 이상 행위 발생: ${log.message}`);
        }
      }
    }

    return NextResponse.json(logs);
  } catch (error) {
    console.error('Failed to fetch logs:', error);
    return NextResponse.json({ error: '로그 조회 실패' }, { status: 500 });
  }
}
