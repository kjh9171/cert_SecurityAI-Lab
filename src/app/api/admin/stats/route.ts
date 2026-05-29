import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    // Admin-only access check
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { message: '관리자 권한이 필요합니다.' },
        { status: 403 }
      );
    }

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

    // Build response with all required metrics
    const stats = {
      totalUsers,
      totalAssets,
      planDistribution: {
        FREE: freeUsers,
        PRO: proUsers,
        ENTERPRISE: enterpriseUsers,
      },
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

    return NextResponse.json({ stats });
  } catch (error) {
    console.error('Admin stats error:', error);
    // Return generic error message to avoid leaking implementation details
    return NextResponse.json(
      { message: '데이터를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
