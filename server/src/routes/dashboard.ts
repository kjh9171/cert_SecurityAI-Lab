import { Hono } from 'hono';
import { prisma } from '../lib/prisma';
import { requireSession } from '../middleware/auth';
import type { AssetTimeline, GapAnalysis, VulnerabilityAction } from '../../../src/types/dashboard';

const dashboard = new Hono();

dashboard.use('*', requireSession);

// GET /api/dashboard/activity
dashboard.get('/activity', async (c) => {
  const user = c.get('user');

  try {
    const logs = await prisma.activityLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        type: true,
        action: true,
        target: true,
        createdAt: true,
      },
    });

    return c.json({ events: logs });
  } catch {
    return c.json({ events: [] });
  }
});

// GET /api/dashboard/assets
dashboard.get('/assets', async (c) => {
  const user = c.get('user');

  try {
    const userId = user.id;

    // Fetch active assets with latest scan data from ScanUpload
    const assetsWithScans = await prisma.$queryRaw`
      SELECT 
        a.id,
        a.name,
        a.type,
        a.address,
        a.os,
        su.score,
        su.critical,
        su.high,
        su.medium,
        su.low,
        su."createdAt" as "scanTimestamp"
      FROM "Asset" a
      LEFT JOIN LATERAL (
        SELECT score, critical, high, medium, low, "createdAt"
        FROM "scan_uploads" su2
        WHERE su2."assetId" = a.id
          AND su2."userId" = ${userId}::text
          AND su2.status = 'analyzed'
        ORDER BY su2."createdAt" DESC
        LIMIT 1
      ) su ON true
      WHERE a."userId" = ${userId}::text
      ORDER BY a."updatedAt" DESC
    `;

    // Convert to AssetTimeline format
    const assetsWithTimeline: AssetTimeline[] = (assetsWithScans as Array<Record<string, unknown>>).map((asset: Record<string, unknown>) => ({
      id: asset.id as string,
      name: asset.name as string,
      type: asset.type as string,
      address: asset.address as string,
      os: asset.os as string | undefined,
      latestScan: asset.score !== null ? {
        timestamp: asset.scanTimestamp ? (asset.scanTimestamp as string) : new Date().toISOString(),
        score: Number(asset.score ?? 0),
        critical: Number(asset.critical || 0),
        high: Number(asset.high || 0),
        medium: Number(asset.medium || 0),
        low: Number(asset.low || 0),
      } : undefined,
      scripts: [],
    }));

    return c.json({
      assets: assetsWithTimeline,
      count: assetsWithTimeline.length
    });
  } catch (error) {
    console.error('[Dashboard Assets API Error]', error);
    return c.json(
      { message: '자산 데이터를 불러올 수 없습니다.' },
      500
    );
  }
});

// ============================================================
// GET /api/dashboard/compliance
//
// ISMS-P 통제항목(iSMSControl) 대비 사용자의 갭분석(GapAnalysis) 준수 현황
// gapAnalysis 테이블을 단일 source of truth로 사용 (ChecklistAnswer 미사용)
// ============================================================
dashboard.get('/compliance', async (c) => {
  const user = c.get('user');

  try {
    const userId = user.id;
    const currentYear = new Date().getFullYear();

    // 1. 전체 ISMS-P 통제항목을 도메인별로 집계
    const domainGroups = await prisma.iSMSControl.groupBy({
      by: ['domain'],
      _count: { id: true },
      orderBy: { domain: 'asc' },
    });

    // 2. 도메인별 통제 ID 목록
    const allControls = await prisma.iSMSControl.findMany({
      select: { id: true, domain: true },
      orderBy: { order: 'asc' },
    });
    const domainControlMap = new Map<string, string[]>();
    allControls.forEach(c => {
      const list = domainControlMap.get(c.domain) || [];
      list.push(c.id);
      domainControlMap.set(c.domain, list);
    });

    // 3. 사용자의 GapAnalysis 현황 (올해 기준, 없으면 빈 배열)
    const userGaps = await prisma.gapAnalysis.findMany({
      where: { userId, year: currentYear },
      select: { complianceItemId: true, status: true },
    });
    const gapStatusMap = new Map(userGaps.map(g => [g.complianceItemId, g.status]));

    // 4. 도메인별 compliance 계산
    const compliance = domainGroups.map((dg) => {
      const domainName = dg.domain;
      const totalItems = dg._count.id;
      const domainControlIds = domainControlMap.get(domainName) || [];

      let completedCount = 0;
      domainControlIds.forEach((ctrlId) => {
        const status = gapStatusMap.get(ctrlId);
        if (status === 'Y') completedCount += 1;
        else if (status === 'P') completedCount += 0.5;
      });

      const progress = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0;
      return {
        standard: 'ISMS-P',
        category: domainName,
        progress,
        totalItems,
        completedItems: userGaps.filter(g => domainControlIds.includes(g.complianceItemId)).length,
      };
    });

    // 5. 전체 종합
    const totalItems = domainGroups.reduce((sum, dg) => sum + dg._count.id, 0);
    const totalScore = userGaps.reduce((acc, g) => acc + (g.status === 'Y' ? 1 : g.status === 'P' ? 0.5 : 0), 0);
    const totalAnswered = userGaps.filter(g => g.status !== 'NA').length;

    return c.json({
      compliance: [
        ...compliance,
        {
          standard: 'ISMS-P 종합',
          category: '전체 통제항목',
          progress: totalItems > 0 ? Math.round((totalScore / totalItems) * 100) : 0,
          totalItems,
          completedItems: totalAnswered,
        },
      ],
    });
  } catch (error) {
    console.error('[Compliance API Error]', error);
    return c.json(
      {
        compliance: [
          { standard: 'ISMS-P', category: '관리체계 수립 및 운영', progress: 0, totalItems: 0, completedItems: 0 },
          { standard: 'ISMS-P', category: '보호대책 요구사항', progress: 0, totalItems: 0, completedItems: 0 },
          { standard: 'ISMS-P', category: '개인정보보호', progress: 0, totalItems: 0, completedItems: 0 },
        ],
      },
      200
    );
  }
});

// GET /api/dashboard/count
dashboard.get('/count', async (c) => {
  const user = c.get('user');

  try {
    const userId = user.id;

    // Count different metrics
    const [totalAssets, activeAssets, totalScans] = await Promise.all([
      prisma.asset.count({ where: { userId } }),
      prisma.asset.count({ where: { userId, status: 'active' } }),
      prisma.scanUpload.count({ where: { userId } }),
    ]);

    return c.json({
      total_assets: totalAssets,
      active_assets: activeAssets,
      total_scans: totalScans,
    });
  } catch (error) {
    console.error('[Dashboard Count API Error]', error);
    return c.json(
      { message: '데이터 조회 중 오류가 발생했습니다.' },
      500
    );
  }
});

// GET /api/dashboard/gap-analysis
dashboard.get('/gap-analysis', async (c) => {
  const user = c.get('user');
  const userId = user.id;

  const gapAnalyses = await prisma.gapAnalysis.findMany({
    where: { userId },
    include: {
      complianceItem: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const gapsWithValues: GapAnalysis[] = gapAnalyses.map(gap => ({
    id: gap.id,
    complianceItemId: gap.complianceItemId,
    code: gap.complianceItem.code,
    domain: gap.complianceItem.domain,
    area: gap.complianceItem.area,
    title: gap.complianceItem.title,
    status: gap.status,
    score: gap.score,
    gap_value: 100 - gap.score,
  }));

  // 위험한 과대신뢰: gap이 20%p 이상이면 집중 개선 필요 (score 0-100 기준)
  const dangerousOverconfidence = gapsWithValues.filter(
    g => g.gap_value > 20
  );

  return c.json({
    gaps: gapsWithValues,
    dangerous_overconfidence: dangerousOverconfidence,
  });
});

// GET /api/dashboard/immediate-actions
dashboard.get('/immediate-actions', async (c) => {
  const user = c.get('user');

  try {
    const userId = user.id;

    // Check if user has any scan history
    const scanCount = await prisma.scanUpload.count({ where: { userId } });

    const allActions: VulnerabilityAction[] = [];

    if (scanCount === 0) {
      // No scans yet - show onboarding action
      allActions.push({
        id: 'action-onboard-1',
        title: '첫 번째 자산 진단 시작',
        description: '자산에 진단 스크립트를 다운로드하고 실행한 후 결과를 업로드해주세요.',
        severity: 'medium' as const,
        assets: [],
        cveId: undefined,
        isOnboarding: true,
      });
    } else {
      // Has scans - check for actual critical/high issues (all vulnerabilities)
      const criticalCount = await prisma.vulnerability.count({
        where: { severity: 'critical' },
      });

      if (criticalCount > 0) {
        allActions.push({
          id: `action-critical-${Date.now()}`,
          title: `${criticalCount}개의 심각한 취약점 발견`,
          description: '즉시 조치할 심각한 보안 취약점이 발견되었습니다. 우선순위로 처리해주세요.',
          severity: 'critical' as const,
          assets: [],
          cveId: undefined,
        });
      }

      const highCount = await prisma.vulnerability.count({
        where: { severity: 'high' },
      });

      if (highCount > 0) {
        allActions.push({
          id: `action-high-${Date.now()}`,
          title: `${highCount}개의 높은 우선순위 취약점 발견`,
          description: '높은 위험도의 취약점이 발견되었습니다. 조만간 조치해주세요.',
          severity: 'high' as const,
          assets: [],
          cveId: undefined,
        });
      }
    }

    return c.json({ actions: allActions });
  } catch (error) {
    console.error('[Immediate Actions API Error]', error);
    // Return empty array on error instead of crashing
    return c.json({ actions: [] }, 500);
  }
});

// GET /api/dashboard/stats
dashboard.get('/stats', async (c) => {
  const user = c.get('user');

  try {
    const userId = user.id;

    // 총 자산 수
    const totalAssets = await prisma.asset.count({ where: { userId } });

    // 진단 통계 (Vulnerability 테이블을 단일 source of truth로 사용)
    const userScanIds = (
      await prisma.scanUpload.findMany({
        where: { userId },
        select: { id: true },
      })
    ).map(s => s.id);
    const vulnWhere = userScanIds.length > 0 ? { scanUploadId: { in: userScanIds } } : { scanUploadId: '' };

    const totalScans = userScanIds.length;
    // 취약점 심각도별 건수 (대소문자 혼용 데이터 대응)
    const allVulns = await prisma.vulnerability.findMany({
      where: vulnWhere,
      select: { severity: true, scanUploadId: true },
    });
    const vulnCritical = allVulns.filter(v => v.severity?.toLowerCase() === 'critical').length;
    const vulnHigh = allVulns.filter(v => v.severity?.toLowerCase() === 'high').length;
    const vulnMedium = allVulns.filter(v => v.severity?.toLowerCase() === 'medium').length;
    const vulnLow = allVulns.filter(v => v.severity?.toLowerCase() === 'low').length;

    // 평균 점수: 가장 최근 scanUpload의 score (또는 전체 평균)
    const scanScores = await prisma.scanUpload.findMany({
      where: { userId },
      select: { score: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const avgScore = scanScores.length > 0
      ? Math.round(scanScores.reduce((a, s) => a + s.score, 0) / scanScores.length)
      : 0;

    // 진단(Diagnostic) 건수
    const totalDiagnostics = await prisma.diagnostic.count({ where: { userId } });

    // Gap 분석 통계
    const gapTotal = await prisma.iSMSControl.count();
    const gapCompliant = await prisma.gapAnalysis.count({ where: { userId, status: 'Y' } });
    const gapPartial = await prisma.gapAnalysis.count({ where: { userId, status: 'P' } });
    const gapNonCompliant = await prisma.gapAnalysis.count({ where: { userId, status: 'N' } });
    const gapNa = await prisma.gapAnalysis.count({ where: { userId, status: 'NA' } });
    const gapAssessed = gapCompliant + gapPartial + gapNonCompliant + gapNa;
    const gapNotAssessed = gapTotal > 0 ? gapTotal - gapAssessed : 0;
    const validDenominator = gapTotal - gapNa > 0 ? gapTotal - gapNa : gapTotal;
    const complianceRate = validDenominator > 0
      ? Math.round(((gapCompliant * 1.0 + gapPartial * 0.5) / validDenominator) * 100)
      : 0;

    return c.json({
      stats: {
        total_assets: totalAssets,
        total_scans: totalScans,
        total_diagnostics: totalDiagnostics,
        average_score: avgScore,
        critical_issues: vulnCritical,
        high_issues: vulnHigh,
        medium_issues: vulnMedium,
        low_issues: vulnLow,
        // Gap 분석 통계
        gap_total: gapTotal,
        gap_assessed: gapAssessed,
        gap_compliant: gapCompliant,
        gap_partial: gapPartial,
        gap_non_compliant: gapNonCompliant,
        gap_na: gapNa,
        gap_not_assessed: gapNotAssessed,
        compliance_rate: complianceRate,
      }
    });
  } catch (error) {
    console.error('[Dashboard Stats Error]', error);
    return c.json(
      { error: '데이터를 불러오는 중 오류가 발생했습니다.' },
      500
    );
  }
});

// GET /api/dashboard/trend
dashboard.get('/trend', async (c) => {
  const user = c.get('user');

  try {
    const userId = user.id;

    // Generate last 6 months
    const now = new Date();
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }

    // Query ScanUpload records grouped by month
    const trend = await Promise.all(
      months.map(async (month) => {
        const [yearStr, monthStr] = month.split('-');
        const startDate = new Date(parseInt(yearStr), parseInt(monthStr) - 1, 1);
        const endDate = new Date(parseInt(yearStr), parseInt(monthStr), 0, 23, 59, 59, 999);

        const agg = await prisma.scanUpload.aggregate({
          where: {
            userId,
            createdAt: { gte: startDate, lte: endDate },
          },
          _sum: { critical: true, high: true, medium: true, low: true },
        });

        return {
          month,
          critical: (agg._sum.critical ?? 0),
          high: (agg._sum.high ?? 0),
          medium: (agg._sum.medium ?? 0),
          low: (agg._sum.low ?? 0),
        };
      })
    );

    return c.json({ trend });
  } catch (error) {
    console.error('[Trend API Error]', error);
    return c.json({ trend: [] }, 500);
  }
});

export default dashboard;
