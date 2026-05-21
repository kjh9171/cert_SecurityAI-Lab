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

  const compliant = userGaps.filter((g) => g.status === 'compliant').length;
  const partial = userGaps.filter((g) => g.status === 'partial').length;
  const nonCompliant = userGaps.filter((g) => g.status === 'non_compliant').length;
  const notAssessed = totalItems - userGaps.length;

  const complianceRate = totalItems > 0 ? Math.round((compliant / totalItems) * 100) : 0;

  const categoryBreakdown = await prisma.complianceItem.groupBy({
    by: ['category'],
    _count: true,
  });

  const categoryStats = categoryBreakdown.map((cat) => ({
    category: cat.category,
    total: cat._count,
    assessed: 0,
    compliant: 0,
  }));

  return NextResponse.json({
    total: totalItems,
    assessed: userGaps.length,
    compliant,
    partial,
    nonCompliant,
    notAssessed,
    complianceRate,
    categoryStats,
  });
}
