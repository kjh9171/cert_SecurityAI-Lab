import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { meetsPlan } from '@/lib/plan-guard';
import prisma from '@/lib/prisma';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const diagnosticId = searchParams.get('diagnosticId');
    const days = parseInt(searchParams.get('days') || '30', 10);

    const dateFrom = new Date();
    dateFrom.setDate(dateFrom.getDate() - days);

    const where: Record<string, unknown> = {
      userId: session.user.id,
      createdAt: { gte: dateFrom },
    };
    if (diagnosticId) where.diagnosticId = diagnosticId;

    const results = await prisma.gapAnalysisResult.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        overallScore: true,
        compliantCount: true,
        partialCount: true,
        gapCount: true,
        totalControls: true,
        createdAt: true,
      },
    });

    // Group by date
    const timelineMap = new Map<string, {
      date: string;
      total: number;
      avgScore: number;
      scoreSum: number;
      compliant: number;
      nonCompliant: number;
    }>();

    for (const r of results) {
      const dateKey = r.createdAt.toISOString().split('T')[0];
      if (!timelineMap.has(dateKey)) {
        timelineMap.set(dateKey, {
          date: dateKey,
          total: 0,
          scoreSum: 0,
          avgScore: 0,
          compliant: 0,
          nonCompliant: 0,
        });
      }
      const entry = timelineMap.get(dateKey)!;
      entry.total++;
      entry.scoreSum += r.overallScore || 0;
      entry.compliant += r.compliantCount || 0;
      entry.nonCompliant += r.gapCount || 0;
    }

    const timeline = Array.from(timelineMap.values()).map(e => ({
      ...e,
      avgScore: e.total ? Math.round(e.scoreSum / e.total) : 0,
    }));

    return NextResponse.json({ timeline, total: results.length });
  } catch (error) {
    console.error('[Gap Analysis Timeline Error]', error);
    return NextResponse.json({ message: '서버 오류' }, { status: 500 });
  }
}
