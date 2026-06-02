import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const ANOMALY_WINDOW_MS = 30 * 60 * 1000; // 30 minutes

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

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
      .filter(([_, g]) => g.count >= 5)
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
      .filter(([_, g]) => g.count >= 20)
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

    const uploadGroups = new Map<string, { count: number; user: any }>();
    for (const u of bulkUploads) {
      const g = uploadGroups.get(u.userId) || { count: 0, user: u.user };
      g.count++;
      uploadGroups.set(u.userId, g);
    }

    const bulkUploadAlerts = Array.from(uploadGroups.entries())
      .filter(([_, g]) => g.count >= 10)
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

    // 6. LOGOUT anomalies (no matching LOGIN before)
    const recentLogouts = await prisma.activityLog.findMany({
      where: {
        type: 'LOGOUT',
        createdAt: { gte: windowStart },
      },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const logoutAnomalies = recentLogouts
      .filter(l => {
        // Check if there was a LOGIN for this user within the window
        // Simplified: just flag if there are many logouts without context
        return false; // Too noisy, disabled for now
      })
      .map(l => ({
        type: 'LOGOUT_ANOMALY',
        severity: 'low' as const,
        title: '비정상 로그아웃',
        description: `${l.user?.name || l.userId}`,
        userId: l.userId,
        lastAt: l.createdAt.toISOString(),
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

    return NextResponse.json({
      anomalies: allAnomalies,
      summary: { critical: criticalCount, high: highCount, medium: mediumCount, low: lowCount, total: allAnomalies.length },
    });
  } catch (error) {
    console.error('Admin anomalies API error:', error);
    return NextResponse.json({ message: '이상행위 데이터를 불러오는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
