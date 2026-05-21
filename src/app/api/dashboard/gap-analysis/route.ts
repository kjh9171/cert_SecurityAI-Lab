import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { GapAnalysis } from '@/types/dashboard';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증 필요' }, { status: 401 });
  }

  const userId = session.user.id;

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

  const dangerousOverconfidence = gapsWithValues.filter(
    g => g.gap_value > 20 || g.gap_value < -20
  );

  return NextResponse.json({ 
    gaps: gapsWithValues,
    dangerous_overconfidence: dangerousOverconfidence,
  });
}