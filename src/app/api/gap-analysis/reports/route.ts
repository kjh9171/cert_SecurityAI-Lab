import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET: Gap Analysis 보고서 조회 (사용자별)
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get('year') || '2026');

    const report = await prisma.gapReport.findUnique({
      where: { userId_year: { userId: session.user.id, year } },
    });

    if (!report) {
      return NextResponse.json({ error: '보고서가 없습니다' }, { status: 404 });
    }

    return NextResponse.json(report);
  } catch (error) {
    console.error('Failed to fetch gap report:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

// POST: Gap Analysis 보고서 생성
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const body = await request.json();
    const { year, title, summary, overallScore } = body;

    const report = await prisma.gapReport.create({
      data: {
        userId: session.user.id,
        year: year || 2026,
        title: title || `${year}년 Gap Analysis`,
        summary: summary || '',
        overallScore,
      },
    });

    return NextResponse.json(report, { status: 201 });
  } catch (error) {
    console.error('Failed to create gap report:', error);
    return NextResponse.json({ error: '생성 실패' }, { status: 500 });
  }
}

// DELETE: Gap Analysis 보고서 삭제
export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get('year') || '2026');

    await prisma.gapReport.deleteMany({
      where: { userId: session.user.id, year },
    });

    return NextResponse.json({ success: true, message: '보고서가 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete gap report:', error);
    return NextResponse.json({ error: '삭제 실패' }, { status: 500 });
  }
}
