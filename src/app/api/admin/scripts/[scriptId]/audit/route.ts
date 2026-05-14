import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendSuspiciousActivityAlert } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

// POST: 자산 유형별 점검 스크립트 실행
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { assetType, assetIds } = body;

    if (!assetType || !assetIds) {
      return NextResponse.json({ error: '자산 유형과 ID 목록은 필수입니다' }, { status: 400 });
    }

    // 자산 유형별 로그 분석
    const logs = await prisma.systemLog.findMany({
      where: {
        assetType,
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // 최근 24시간
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 이상 행위 감지
    const issues = logs.filter(log => {
      return (
        log.level === 'ERROR' ||
        log.level === 'CRITICAL' ||
        (log.category === assetType && log.message.includes(' 이상'))
      );
    });

    if (issues.length > 0) {
      // 텔레그램 알림 전송
      const alertSent = await sendSuspiciousActivityAlert(
        `[${assetType}] 이상 행위 감지`,
        `${assetIds.length}개 자산 중 ${issues.length}개 이상`, 
        undefined,
        undefined,
        `점검 스크립트: ${assetType} 점검 완료`
      ).catch(() => false);

      if (alertSent) {
        console.log(`[ALERT] ${assetType} 자산에서 이상 행위 감지`);
      }
    }

    return NextResponse.json({
      assetType,
      totalAssets: assetIds.length,
      issuesFound: issues.length,
      status: issues.length > 0 ? 'warning' : 'safe',
    });
  } catch (error) {
    console.error('Failed to run audit script:', error);
    return NextResponse.json({ error: '점검 스크립트 실행 실패' }, { status: 500 });
  }
}
