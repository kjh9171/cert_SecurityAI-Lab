import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ stats: null }, { status: 200 });
  }

  try {
    const userId = session.user.id;

    // 총 자산 수
    const totalAssets = await prisma.asset.count({ where: { userId } });

    // ScanUpload 기반 통계 (실제 진단 데이터)
    const scanAgg = await prisma.scanUpload.aggregate({
      where: { userId },
      _avg: { score: true },
      _sum: { critical: true, high: true, medium: true, low: true },
      _count: { id: true },
    });

    const totalScans = scanAgg._count.id;
    const avgScore = Math.round(scanAgg._avg.score ?? 0);
    const criticalIssues = scanAgg._sum.critical ?? 0;
    const highIssues = scanAgg._sum.high ?? 0;
    const mediumIssues = scanAgg._sum.medium ?? 0;
    const lowIssues = scanAgg._sum.low ?? 0;

    // 진단(Diagnostic) 건수
    const totalDiagnostics = await prisma.diagnostic.count({ where: { userId } });

    // Gap 분석 통계
    const gapTotal = await prisma.iSMSControl.count();
    const gapCompliant = await prisma.gapAnalysis.count({
      where: { userId, status: 'Y' },
    });
    const gapPartial = await prisma.gapAnalysis.count({
      where: { userId, status: 'P' },
    });
    const gapNonCompliant = await prisma.gapAnalysis.count({
      where: { userId, status: 'N' },
    });
    const gapNa = await prisma.gapAnalysis.count({
      where: { userId, status: 'NA' },
    });
    const gapAssessed = gapCompliant + gapPartial + gapNonCompliant + gapNa;
    const gapNotAssessed = gapTotal > 0 ? gapTotal - gapAssessed : 0;
    const validDenominator = gapTotal - gapNa > 0 ? gapTotal - gapNa : gapTotal;
    const complianceRate = validDenominator > 0
      ? Math.round(((gapCompliant * 1.0 + gapPartial * 0.5) / validDenominator) * 100)
      : 0;

    const userScanIds = (
      await prisma.scanUpload.findMany({
        where: { userId },
        select: { id: true },
      })
    ).map(s => s.id);
    const vulnWhere = userScanIds.length > 0 ? { scanUploadId: { in: userScanIds } } : { scanUploadId: '' };
    const vulnCritical = await prisma.vulnerability.count({ where: { ...vulnWhere, severity: 'critical' } });
    const vulnHigh = await prisma.vulnerability.count({ where: { ...vulnWhere, severity: 'high' } });
    const vulnMedium = await prisma.vulnerability.count({ where: { ...vulnWhere, severity: 'medium' } });
    const vulnLow = await prisma.vulnerability.count({ where: { ...vulnWhere, severity: 'low' } });

    return NextResponse.json({
      stats: {
        total_assets: totalAssets,
        total_scans: totalScans,
        total_diagnostics: totalDiagnostics,
        average_score: avgScore,
        critical_issues: criticalIssues + vulnCritical,
        high_issues: highIssues + vulnHigh,
        medium_issues: mediumIssues + vulnMedium,
        low_issues: lowIssues + vulnLow,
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
    return NextResponse.json(
      { error: '데이터를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
