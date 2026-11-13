import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));

  const totalItems = await prisma.iSMSControl.count();
  const userGaps = await prisma.gapAnalysis.findMany({
    where: { userId: session.user.id, year },
  });

  const compliant = userGaps.filter((g) => g.status === 'Y').length;
  const partial = userGaps.filter((g) => g.status === 'P').length;
  const nonCompliant = userGaps.filter((g) => g.status === 'N').length;
  const na = userGaps.filter((g) => g.status === 'NA').length;
  const notAssessed = totalItems - userGaps.length;

  const validDenominator = totalItems - na > 0 ? totalItems - na : totalItems;
  const complianceRate = validDenominator > 0 ? Math.round(((compliant * 1.0 + partial * 0.5) / validDenominator) * 100) : 0;

  // 도메인별 통계
  const allItems = await prisma.iSMSControl.findMany({ orderBy: { order: 'asc' } });
  const domainMap: Record<string, { total: number; compliant: number; partial: number; nonCompliant: number; na: number; notAssessed: number }> = {};

  allItems.forEach((item) => {
    if (!domainMap[item.domain]) {
      domainMap[item.domain] = { total: 0, compliant: 0, partial: 0, nonCompliant: 0, na: 0, notAssessed: 0 };
    }
    domainMap[item.domain].total += 1;
  });

  userGaps.forEach((g) => {
    const item = allItems.find((i) => i.id === g.complianceItemId);
    if (item && domainMap[item.domain]) {
      if (g.status === 'Y') domainMap[item.domain].compliant += 1;
      else if (g.status === 'P') domainMap[item.domain].partial += 1;
      else if (g.status === 'N') domainMap[item.domain].nonCompliant += 1;
      else if (g.status === 'NA') domainMap[item.domain].na += 1;
    }
  });

  Object.values(domainMap).forEach((d) => {
    d.notAssessed = d.total - (d.compliant + d.partial + d.nonCompliant + d.na);
  });

  // 연도 목록
  const years = await prisma.gapAnalysis.findMany({
    where: { userId: session.user.id },
    select: { year: true },
    distinct: ['year'],
    orderBy: { year: 'desc' },
  });

  return NextResponse.json({
    year,
    total: totalItems,
    assessed: userGaps.length,
    compliant,
    partial,
    nonCompliant,
    na,
    notAssessed,
    complianceRate: Math.min(complianceRate, 100),
    domainStats: Object.entries(domainMap).map(([domain, stats]) => ({
      domain,
      ...stats,
      score: stats.total > 0
        ? Math.round(((stats.compliant + stats.partial * 0.5) / (stats.total - stats.na > 0 ? stats.total - stats.na : stats.total)) * 100)
        : 0,
    })),
    years: years.map((y) => y.year),
  });
}
