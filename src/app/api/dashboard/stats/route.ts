import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { DashboardStats } from '@/types/dashboard';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  }

  const userId = session.user.id;

  const [
    totalAssets,
    totalScans,
    latestScans,
    checklistAnswers,
    gapAnalyses,
  ] = await Promise.all([
    prisma.asset.count({ where: { userId } }),
    prisma.scanHistory.count({ where: { userId } }),
    prisma.scanHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.checklistAnswer.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.gapAnalysis.findMany({
      where: { userId },
    }),
  ]);

  const criticalIssues = latestScans.reduce((sum, scan) => (sum ?? 0) + (scan.critical ?? 0), 0);
  const highIssues = latestScans.reduce((sum, scan) => (sum ?? 0) + (scan.high ?? 0), 0);
  const mediumIssues = latestScans.reduce((sum, scan) => (sum ?? 0) + (scan.medium ?? 0), 0);
  const lowIssues = latestScans.reduce((sum, scan) => (sum ?? 0) + (scan.low ?? 0), 0);

  const scores = latestScans.map(s => s.score ?? 0);
  const averageScore = scores.length > 0 
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) 
    : 0;

  const gapDangerous = gapAnalyses.filter(g => (g.score ?? 0) < 50).length;
  const gapBalanced = gapAnalyses.filter(g => (g.score ?? 0) >= 80).length;

  const stats: DashboardStats = {
    total_assets: totalAssets,
    total_scans: totalScans,
    average_score: averageScore,
    critical_issues: criticalIssues,
    high_issues: highIssues,
    medium_issues: mediumIssues,
    low_issues: lowIssues,
    gap_dangerous_overconfidence: gapDangerous,
    gap_balanced: gapBalanced,
  };

  return NextResponse.json({ stats });
}