import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    // 실제 회원만 카운트 (문의용 더미 사용자 제외)
    const totalUsers = await prisma.user.count({
      where: { hashedPassword: { not: null } },
    });

    // 활성 사용자 수 (실제 회원만)
    const activeUsers = await prisma.user.count({
      where: { isActive: true, hashedPassword: { not: null } },
    });

    // 전체 진단 보고서 수
    const totalReports = await prisma.auditReport.count();

    // 대기중 결제 수
    const pendingPayments = await prisma.payment.count({
      where: { status: 'PENDING' },
    });

    // 총 수익 (승인된 결제 합계)
    const approvedPayments = await prisma.payment.aggregate({
      where: { status: 'COMPLETED' },
      _sum: { amount: true },
    });
    const totalRevenue = approvedPayments._sum.amount?.toNumber() || 0;

    // 최근 로그 (최신 20개)
    const recentLogs = await prisma.systemLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // 통제항목 통계
    const totalControls = await prisma.controlItem.count({ where: { isActive: true } });
    const totalControlStatuses = await prisma.userControlStatus.count();
    
    // 통제항목 상태별 분포
    const statusDistribution = await prisma.userControlStatus.groupBy({
      by: ['status'],
      _count: { status: true },
    });
    const statusCounts: Record<string, number> = {};
    statusDistribution.forEach(s => {
      statusCounts[s.status] = s._count.status;
    });

    // 평균 이행율 (이행+문서화 비율)
    const implementedCount = statusCounts['이행'] || 0;
    const documentedCount = statusCounts['문서화'] || 0;
    const avgImplRate = totalControlStatuses > 0 
      ? Math.round(((implementedCount + documentedCount) / totalControlStatuses) * 100) 
      : 0;

    // 갭분석 통계
    const totalGapReports = await prisma.gapReport.count();
    const latestGapReport = await prisma.gapReport.findFirst({
      orderBy: { year: 'desc' },
    });
    const latestGapScore = latestGapReport?.overallScore || null;

    // 사용자별 평균 이행율 (실제 회원만)
    const userImplRates = await prisma.user.findMany({
      where: { hashedPassword: { not: null } },
      select: {
        id: true,
        name: true,
        email: true,
        controlStatuses: {
          select: { status: true },
        },
      },
    });
    const userImplData = userImplRates.map(u => {
      const total = u.controlStatuses.length;
      if (total === 0) return { userId: u.id, name: u.name, email: u.email, rate: 0, total: 0 };
      const impl = u.controlStatuses.filter(s => s.status === '이행' || s.status === '문서화').length;
      return { userId: u.id, name: u.name, email: u.email, rate: Math.round((impl / total) * 100), total };
    }).sort((a, b) => b.rate - a.rate);

    return NextResponse.json({
      totalUsers,
      activeUsers,
      totalReports,
      pendingPayments,
      totalRevenue,
      recentLogs: recentLogs.map(log => ({
        id: log.id,
        level: log.level,
        message: log.message,
        createdAt: log.createdAt.toISOString(),
      })),
      controls: {
        total: totalControls,
        statuses: totalControlStatuses,
        avgImplRate,
        statusCounts,
      },
      gapAnalysis: {
        totalReports: totalGapReports,
        latestScore: latestGapScore,
        latestYear: latestGapReport?.year || null,
      },
      userImplRates: userImplData.slice(0, 10),
    });
  } catch (error) {
    console.error('Failed to fetch admin stats:', error);
    return NextResponse.json({ error: '관리자 통계 조회 실패' }, { status: 500 });
  }
}
