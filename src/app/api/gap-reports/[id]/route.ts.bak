import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const report = await prisma.gapReport.findFirst({
      where: { id: params.id, userId: session.user.id },
    });

    if (!report) {
      return NextResponse.json({ error: '보고서를 찾을 수 없습니다' }, { status: 404 });
    }

    return NextResponse.json({ report });
  } catch (error) {
    console.error('갭 분석 보고서 조회 실패:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const report = await prisma.gapReport.findFirst({
      where: { id: params.id, userId: session.user.id },
    });

    if (!report) {
      return NextResponse.json({ error: '보고서를 찾을 수 없습니다' }, { status: 404 });
    }

    await prisma.gapReport.delete({ where: { id: params.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('갭 분석 보고서 삭제 실패:', error);
    return NextResponse.json({ error: '삭제 실패' }, { status: 500 });
  }
}
