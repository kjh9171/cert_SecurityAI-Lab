import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { meetsPlan } from '@/lib/plan-guard';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: '이 기능은 Pro 이상 플랜에서 이용 가능합니다.', upgrade: true }, { status: 403 });
  }

  try {
    const latest = await prisma.gapAnalysisResult.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (!latest) {
      return NextResponse.json({
        message: '아직 갭분석 결과가 없습니다.',
        result: null,
      });
    }

    return NextResponse.json({
      result: {
        ...latest,
        categoryScores: latest.categoryScores ? JSON.parse(latest.categoryScores) : {},
        controlResults: latest.controlResults ? JSON.parse(latest.controlResults) : {},
      },
    });
  } catch (error) {
    console.error('[GapAnalysis Latest Error]', error);
    return NextResponse.json({
      message: '갭분석 결과 조회 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
