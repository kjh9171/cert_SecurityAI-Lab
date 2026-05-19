import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const reports = await prisma.gapReport.findMany({
      where: { userId: session.user.id },
      orderBy: { year: 'desc' },
    });

    return NextResponse.json({ reports });
  } catch (error) {
    console.error('갭 분석 보고서 조회 실패:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const body = await request.json();
    const { year, items, summary, title } = body;

    if (!year || !items) {
      return NextResponse.json({ error: '년도와 항목 데이터는 필수입니다' }, { status: 400 });
    }

    const scores = items.map((i: any) => i.current || 0);
    const overallScore = scores.length > 0
      ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length)
      : 0;

    const report = await prisma.gapReport.upsert({
      where: {
        userId_year: { userId: session.user.id, year },
      },
      update: {
        items,
        summary: summary || '',
        title: title || `${year}년 비즈니스 갭 분석 보고서`,
        overallScore,
      },
      create: {
        userId: session.user.id,
        year,
        items,
        summary: summary || '',
        title: title || `${year}년 비즈니스 갭 분석 보고서`,
        overallScore,
      },
    });

    return NextResponse.json({ success: true, report });
  } catch (error) {
    console.error('갭 분석 보고서 저장 실패:', error);
    return NextResponse.json({ error: '저장 실패' }, { status: 500 });
  }
}
