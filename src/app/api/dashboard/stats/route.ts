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

    return NextResponse.json({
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
    return NextResponse.json(
      { error: '데이터를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
