import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const totalItems = await prisma.complianceItem.count();
  const userGaps = await prisma.gapAnalysis.findMany({
    where: { userId: session.user.id },
  });

  const compliant = userGaps.filter((g) => g.status === 'Y').length;
  const partial = userGaps.filter((g) => g.status === 'P').length;
  const nonCompliant = userGaps.filter((g) => g.status === 'N').length;
  const na = userGaps.filter((g) => g.status === 'NA').length;
  const notAssessed = totalItems - userGaps.length;

  const validDenominator = totalItems - na > 0 ? totalItems - na : totalItems;
  const complianceRate = validDenominator > 0 ? Math.round(((compliant * 1.0 + partial * 0.5) / validDenominator) * 100) : 0;

  const domainBreakdown = await prisma.complianceItem.groupBy({
    by: ['domain'],
    _count: true,
  });

  const domainStats = domainBreakdown.map((d) => ({
    domain: d.domain,
    total: d._count,
    assessed: 0,
    compliant: 0,
  }));

  return NextResponse.json({
    total: totalItems,
    assessed: userGaps.length,
    compliant,
    partial,
    nonCompliant,
    na,
    notAssessed,
    complianceRate: Math.min(complianceRate, 100),
    domainStats,
  });
}
