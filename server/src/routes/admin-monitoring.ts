import { Hono, type Context } from 'hono';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { PLAN_PRICES_USD } from '../lib/pricing.js';
import { requireSession } from '../middleware/auth.js';
import type { SessionUser } from '../lib/session.js';

function requireAdmin(c: Context): Response | SessionUser {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }
  if (user.role !== 'ADMIN') {
    return c.json({ message: '관리자 권한이 필요합니다.' }, 403);
  }
  return user;
}

const ANOMALY_WINDOW_MS = 30 * 60 * 1000; // 30 minutes

// ---------------------------------------------------------------------------
// /api/admin/logs
// ---------------------------------------------------------------------------

export const adminLogs = new Hono();

adminLogs.use('*', requireSession);

adminLogs.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const page = Math.max(1, parseInt(c.req.query('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(c.req.query('pageSize') || '30')));
    const type = c.req.query('type') || '';
    const userId = c.req.query('userId') || '';
    const search = c.req.query('search') || '';
    const dateFrom = c.req.query('dateFrom') || '';
    const dateTo = c.req.query('dateTo') || '';
    const sortDir = c.req.query('sortDir') === 'asc' ? 'asc' : 'desc';

    // Build where clause
    const where: Record<string, unknown> = {};

    if (type) {
      const types = type.split(',').map(t => t.trim()).filter(Boolean);
      if (types.length === 1) {
        where.type = types[0];
      } else if (types.length > 1) {
        where.type = { in: types };
      }
    }

    if (userId) {
      where.userId = userId;
    }

    // Date range filter
    const dateFilter: Record<string, Date> = {};
    if (dateFrom) dateFilter.gte = new Date(dateFrom);
    if (dateTo) dateFilter.lte = new Date(dateTo + 'T23:59:59.999Z');
    if (Object.keys(dateFilter).length > 0) {
      where.createdAt = dateFilter;
    }

    // Search filter (searches action, target, user agent)
    if (search) {
      where.OR = [
        { action: { contains: search, mode: 'insensitive' } },
        { target: { contains: search, mode: 'insensitive' } },
        { ip: { contains: search } },
      ];
    }

    const [logs, total] = await Promise.all([
      prisma.activityLog.findMany({
        where: where as Prisma.ActivityLogWhereInput,
        orderBy: { createdAt: sortDir },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, email: true, role: true, plan: true } },
        },
      }),
      prisma.activityLog.count({ where: where as Prisma.ActivityLogWhereInput }),
    ]);

    // Get unique log types and users for filter dropdowns
    const [logTypes, activeUsers] = await Promise.all([
      prisma.activityLog.groupBy({ by: ['type'], _count: { id: true }, orderBy: { _count: { id: 'desc' } } }),
      prisma.activityLog.findMany({
        where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
        select: { userId: true, user: { select: { id: true, name: true, email: true } } },
        distinct: ['userId'],
      }),
    ]);

    return c.json({
      logs,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      filters: {
        types: logTypes.map(t => ({ type: t.type, count: t._count.id })),
        users: activeUsers
          .filter(u => u.user)
          .map(u => ({ id: u.userId, name: u.user.name, email: u.user.email })),
      },
    });
  } catch (error) {
    console.error('Admin logs API error:', error);
    return c.json({ message: '로그를 불러오는 중 오류가 발생했습니다.' }, 500);
  }
});

// ---------------------------------------------------------------------------
// /api/admin/health
// ---------------------------------------------------------------------------

export const adminHealth = new Hono();

adminHealth.use('*', requireSession);

adminHealth.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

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

    return c.json({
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
    return c.json({
      status: 'error',
      message: '상태 확인 중 오류가 발생했습니다.',
      timestamp: new Date().toISOString(),
    }, 500);
  }
});

// ---------------------------------------------------------------------------
// /api/admin/anomalies
// ---------------------------------------------------------------------------

export const adminAnomalies = new Hono();

adminAnomalies.use('*', requireSession);

adminAnomalies.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const now = new Date();
    const windowStart = new Date(now.getTime() - ANOMALY_WINDOW_MS);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // 1. High-frequency logins from same IP (brute force)
    const recentLogins = await prisma.activityLog.findMany({
      where: {
        type: 'LOGIN',
        createdAt: { gte: windowStart },
      },
      select: { ip: true, userId: true, userAgent: true, createdAt: true },
    });

    const ipGroups = new Map<string, { count: number; userIds: Set<string>; lastAt: Date }>();
    for (const log of recentLogins) {
      if (!log.ip) continue;
      const g = ipGroups.get(log.ip) || { count: 0, userIds: new Set<string>(), lastAt: log.createdAt };
      g.count++;
      g.userIds.add(log.userId);
      if (log.createdAt > g.lastAt) g.lastAt = log.createdAt;
      ipGroups.set(log.ip, g);
    }

    const bruteForceAlerts = Array.from(ipGroups.entries())
      .filter(([, g]) => g.count >= 5)
      .map(([ip, g]) => ({
        type: 'BRUTE_FORCE',
        severity: g.count >= 20 ? 'critical' : g.count >= 10 ? 'high' : 'medium',
        title: '의심스러운 로그인 시도',
        description: `${ip}에서 ${g.count}회의 로그인 시도 (${g.userIds.size}개 계정)`,
        ip,
        userIds: Array.from(g.userIds),
        count: g.count,
        lastAt: g.lastAt.toISOString(),
      }));

    // 2. Admin actions with high frequency
    const adminActions = await prisma.activityLog.findMany({
      where: {
        type: 'ADMIN_ACTION',
        createdAt: { gte: windowStart },
      },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const adminGroups = new Map<string, { count: number; actions: typeof adminActions }>();
    for (const act of adminActions) {
      const key = act.userId;
      const g = adminGroups.get(key) || { count: 0, actions: [] };
      g.count++;
      g.actions.push(act);
      adminGroups.set(key, g);
    }

    const adminAlert = Array.from(adminGroups.entries())
      .filter(([, g]) => g.count >= 20)
      .map(([uid, g]) => ({
        type: 'ADMIN_OVERACTIVE',
        severity: 'medium',
        title: '과도한 관리자 활동',
        description: `${g.actions[0]?.user?.name || uid}님이 30분간 ${g.count}회 관리자 액션 수행`,
        userId: uid,
        count: g.count,
        lastAt: g.actions[0]?.createdAt.toISOString(),
        samples: g.actions.slice(0, 5).map(a => a.action),
      }));

    // 3. Bulk scan uploads
    const bulkUploads = await prisma.activityLog.findMany({
      where: {
        type: 'SCAN_UPLOAD',
        createdAt: { gte: windowStart },
      },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const uploadGroups = new Map<string, { count: number; user: (typeof bulkUploads)[number]['user'] }>();
    for (const u of bulkUploads) {
      const g = uploadGroups.get(u.userId) || { count: 0, user: u.user };
      g.count++;
      uploadGroups.set(u.userId, g);
    }

    const bulkUploadAlerts = Array.from(uploadGroups.entries())
      .filter(([, g]) => g.count >= 10)
      .map(([uid, g]) => ({
        type: 'BULK_UPLOAD',
        severity: 'low',
        title: '대량 진단 업로드',
        description: `${g.user?.name || uid}님이 30분간 ${g.count}회 진단 파일 업로드`,
        userId: uid,
        count: g.count,
      }));

    // 4. Asset deletions
    const recentDeletions = await prisma.activityLog.findMany({
      where: {
        type: 'ASSET_DELETE',
        createdAt: { gte: todayStart },
      },
      include: { user: { select: { id: true, name: true, email: true, plan: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const deleteAlerts = recentDeletions.map(d => ({
      type: 'ASSET_DELETION',
      severity: d.user?.plan === 'ENTERPRISE' ? 'high' : 'medium',
      title: '자산 삭제 발생',
      description: `${d.user?.name || d.user?.email || d.userId}님이 자산 삭제: ${d.target || d.action}`,
      userId: d.userId,
      target: d.target,
      lastAt: d.createdAt.toISOString(),
    }));

    // 5. Users with no activity in 90+ days (dormant)
    const dormantUsers = await prisma.user.findMany({
      where: {
        role: 'USER',
        updatedAt: { lte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
        NOT: { email: { startsWith: 'guest_' } },
      },
      select: { id: true, name: true, email: true, plan: true, updatedAt: true },
      orderBy: { updatedAt: 'asc' },
      take: 20,
    });

    const dormantAlerts = dormantUsers.map(u => ({
      type: 'DORMANT_USER',
      severity: 'low',
      title: '장기 미사용 계정',
      description: `${u.name || u.email} (${u.plan}) - 마지막 활동: ${u.updatedAt.toLocaleDateString('ko-KR')}`,
      userId: u.id,
      daysInactive: Math.floor((Date.now() - u.updatedAt.getTime()) / (24 * 60 * 60 * 1000)),
    }));

    // Combine all anomalies sorted by severity
    const allAnomalies = [
      ...bruteForceAlerts,
      ...adminAlert,
      ...bulkUploadAlerts,
      ...deleteAlerts,
      ...dormantAlerts,
    ].sort((a, b) => {
      const sevOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      return (sevOrder[a.severity as keyof typeof sevOrder] || 4) - (sevOrder[b.severity as keyof typeof sevOrder] || 4);
    });

    // Summary stats for the anomaly tab header
    const criticalCount = allAnomalies.filter(a => a.severity === 'critical').length;
    const highCount = allAnomalies.filter(a => a.severity === 'high').length;
    const mediumCount = allAnomalies.filter(a => a.severity === 'medium').length;
    const lowCount = allAnomalies.filter(a => a.severity === 'low').length;

    return c.json({
      anomalies: allAnomalies,
      summary: { critical: criticalCount, high: highCount, medium: mediumCount, low: lowCount, total: allAnomalies.length },
    });
  } catch (error) {
    console.error('Admin anomalies API error:', error);
    return c.json({ message: '이상행위 데이터를 불러오는 중 오류가 발생했습니다.' }, 500);
  }
});

// ---------------------------------------------------------------------------
// /api/admin/ai-usage
// ---------------------------------------------------------------------------

export const adminAiUsage = new Hono();

adminAiUsage.use('*', requireSession);

adminAiUsage.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    const page = Math.max(1, parseInt(c.req.query('page') || '1'));
    const pageSize = Math.min(100, Math.max(1, parseInt(c.req.query('pageSize') || '50')));
    const model = c.req.query('model');
    const operation = c.req.query('operation');
    const status = c.req.query('status');
    const dateFrom = c.req.query('dateFrom');
    const dateTo = c.req.query('dateTo');
    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = {};

    if (model) where.model = model;
    if (operation) where.operation = operation;
    if (status) where.status = status;
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) (where.createdAt as Record<string, unknown>).gte = new Date(dateFrom);
      if (dateTo) (where.createdAt as Record<string, unknown>).lte = new Date(dateTo);
    }

    const [logs, totalCount] = await Promise.all([
      prisma.aIUsageLog.findMany({
        where: where as Prisma.AIUsageLogWhereInput,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, email: true, plan: true } },
        },
      }),
      prisma.aIUsageLog.count({ where: where as Prisma.AIUsageLogWhereInput }),
    ]);

    // Calculate summary stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayStats, monthlyStats, modelStats] = await Promise.all([
      prisma.aIUsageLog.aggregate({
        where: { createdAt: { gte: today, lt: tomorrow } },
        _sum: { inputTokens: true, outputTokens: true, estimatedCostUsd: true },
        _count: true,
      }),
      prisma.aIUsageLog.aggregate({
        where: { createdAt: { gte: new Date(today.getFullYear(), today.getMonth(), 1) } },
        _sum: { inputTokens: true, outputTokens: true, estimatedCostUsd: true },
        _count: true,
      }),
      prisma.aIUsageLog.groupBy({
        by: ['model'],
        _sum: { inputTokens: true, outputTokens: true, estimatedCostUsd: true },
        _count: true,
        orderBy: { _sum: { estimatedCostUsd: 'desc' } },
      }),
    ]);

    return c.json({
      logs,
      pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) },
      summary: {
        today: {
          requests: todayStats._count || 0,
          inputTokens: todayStats._sum.inputTokens || 0,
          outputTokens: todayStats._sum.outputTokens || 0,
          costUsd: todayStats._sum.estimatedCostUsd || 0,
        },
        thisMonth: {
          requests: monthlyStats._count || 0,
          inputTokens: monthlyStats._sum.inputTokens || 0,
          outputTokens: monthlyStats._sum.outputTokens || 0,
          costUsd: monthlyStats._sum.estimatedCostUsd || 0,
        },
        byModel: modelStats.map(m => ({
          model: m.model,
          requests: m._count,
          inputTokens: m._sum.inputTokens || 0,
          outputTokens: m._sum.outputTokens || 0,
          costUsd: m._sum.estimatedCostUsd || 0,
        })),
      },
    });
  } catch (error) {
    console.error('[Get AI Usage Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

// ---------------------------------------------------------------------------
// /api/admin/stats
// ---------------------------------------------------------------------------

export const adminStats = new Hono();

adminStats.use('*', requireSession);

adminStats.get('/', async (c) => {
  const guard = requireAdmin(c);
  if (guard instanceof Response) return guard;

  try {
    // Aggregate statistics across all models using parallel execution for efficiency
    const [
      totalUsers,
      totalAssets,
      planDistribution,
      totalInquiries,
      totalNotices,
      totalScans,
      totalVulnerabilities,
      avgScoreResult,
      pendingInquiries,
      mrrResult,
    ] = await Promise.all([
      // Total users (excluding guest accounts)
      prisma.user.count({
        where: {
          NOT: {
            email: { startsWith: 'guest_' },
          },
        },
      }),

      // Total assets
      prisma.asset.count(),

      // Plan distribution (FREE/PRO/ENTERPRISE counts)
      Promise.all([
        prisma.user.count({ where: { plan: 'FREE', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { plan: 'PRO', NOT: { email: { startsWith: 'guest_' } } } }),
        prisma.user.count({ where: { plan: 'ENTERPRISE', NOT: { email: { startsWith: 'guest_' } } } }),
      ]),

      // Total inquiries
      prisma.inquiry.count(),

      // Total notices
      prisma.notice.count(),

      // Total scans (scan uploads)
      prisma.scanUpload.count(),

      // Total vulnerabilities (aggregate from scan uploads)
      prisma.scanUpload.aggregate({
        _sum: {
          critical: true,
          high: true,
          medium: true,
          low: true,
        },
      }),

      prisma.scanUpload.aggregate({
        _avg: { score: true },
      }),

      prisma.inquiry.count({ where: { status: 'PENDING' } }),

      // MRR from completed subscriptions
      prisma.subscription.findMany({
        where: { paymentStatus: 'completed' },
        select: { amount: true, plan: true },
      }),
    ]);

    // Extract plan distribution counts
    const [freeUsers, proUsers, enterpriseUsers] = planDistribution;

    // Calculate total vulnerabilities across all severity levels
    const vulnSums = totalVulnerabilities._sum || {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };

    const totalVulns =
      (vulnSums.critical || 0) +
      (vulnSums.high || 0) +
      (vulnSums.medium || 0) +
      (vulnSums.low || 0);

    // MRR: sum of actual completed subscription amounts (USD)
    const mrr = mrrResult.reduce((sum, sub) => {
      const fallback = PLAN_PRICES_USD[(sub.plan as 'PRO' | 'ENTERPRISE')] ?? 0;
      return sum + (typeof sub.amount === 'number' ? sub.amount : fallback);
    }, 0);

    // Build response with all required metrics
    const stats = {
      totalUsers,
      totalAssets,
      planDistribution: {
        FREE: freeUsers,
        PRO: proUsers,
        ENTERPRISE: enterpriseUsers,
      },
      mrr,
      totalInquiries,
      pendingInquiries,
      totalNotices,
      totalScans,
      totalVulnerabilities: totalVulns,
      avgScore: Math.round(avgScoreResult._avg.score || 0),
      critical: vulnSums.critical || 0,
      high: vulnSums.high || 0,
      medium: vulnSums.medium || 0,
      low: vulnSums.low || 0,
    };

    return c.json({ stats });
  } catch (error) {
    console.error('Admin stats error:', error);
    // Return generic error message to avoid leaking implementation details
    return c.json(
      { message: '데이터를 불러오는 중 오류가 발생했습니다.' },
      500
    );
  }
});
