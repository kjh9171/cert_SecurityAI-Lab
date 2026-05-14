import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    // 전체 사용자 수
    const totalUsers = await prisma.user.count();

    // 활성 사용자 수
    const activeUsers = await prisma.user.count({
      where: { isActive: true },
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
    });
  } catch (error) {
    console.error('Failed to fetch admin stats:', error);
    return NextResponse.json({ error: '관리자 통계 조회 실패' }, { status: 500 });
  }
}