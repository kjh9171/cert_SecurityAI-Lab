import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { adminRouteGuard } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await adminRouteGuard('GET');
  if (!guard.allowed) return guard.response!;

  try {
    const start = Date.now();

    // Run health checks in parallel
    const [
      dbConnection,
      userCount,
      activeUsers24h,
      scanCount24h,
      storageInfo,
      errorLogs,
    ] = await Promise.all([
      // 1. Database connection check
      prisma.$queryRaw`SELECT 1 as ok`.then(() => true).catch(() => false),

      // 2. Total registered users
      prisma.user.count({ where: { NOT: { email: { startsWith: 'guest_' } } } }),

      // 3. Active users in last 24 hours
      prisma.activityLog.findMany({
        where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        select: { userId: true },
        distinct: ['userId'],
      }),

      // 4. Scans in last 24h
      prisma.scanUpload.count({
        where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      }),

      // 5. System stats (count of key records)
      Promise.all([
        prisma.scanUpload.count(),
        prisma.asset.count(),
        prisma.report.count(),
        prisma.diagnostic.count(),
        prisma.gapAnalysis.count(),
        prisma.inquiry.count({ where: { status: 'PENDING' } }),
        prisma.notification.count({ where: { isRead: false } }),
      ]),

      // 6. Recent error-like logs from last 24h
      prisma.activityLog.findMany({
        where: {
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          OR: [
            { action: { contains: 'error', mode: 'insensitive' } },
            { action: { contains: 'fail', mode: 'insensitive' } },
            { action: { contains: 'denied', mode: 'insensitive' } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);

    const responseTime = Date.now() - start;
    const [
      totalScans, totalAssets, totalReports, totalDiagnostics, totalGapAnalyses,
      pendingInquiries, unreadNotifications,
    ] = storageInfo;

    return NextResponse.json({
      status: dbConnection ? 'healthy' : 'degraded',
      uptime: process.uptime(),
      responseTimeMs: responseTime,
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      database: {
        connected: dbConnection,
        latency: responseTime,
      },
      users: {
        total: userCount,
        active24h: activeUsers24h.length,
      },
      activity: {
        scans24h: scanCount24h,
        totalScans,
        totalAssets,
        totalReports,
        totalDiagnostics,
        totalGapAnalyses,
      },
      pending: {
        inquiries: pendingInquiries,
        unreadNotifications,
      },
      errors: {
        recent24h: errorLogs.length,
        logs: errorLogs.map(e => ({
          id: e.id,
          time: e.createdAt,
          action: e.action,
          user: e.user?.name || e.user?.email || '-',
        })),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Admin health API error:', error);
    return NextResponse.json({
      status: 'error',
      message: '상태 확인 중 오류가 발생했습니다.',
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
}
