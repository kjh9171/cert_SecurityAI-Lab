import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { meetsPlan } from '@/lib/plan-guard';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const items = await prisma.complianceItem.findMany({
    orderBy: [{ domain: 'asc' }, { order: 'asc' }],
  });

  const userGaps = await prisma.gapAnalysis.findMany({
    where: { userId: session.user.id },
  });

  const gapMap = new Map<string, Record<string, unknown>>();
  userGaps.forEach((g) => {
    gapMap.set(g.complianceItemId, {
      id: g.id,
      status: g.status,
      evidence: g.evidence,
      assessment: g.assessment,
      remediation: g.remediation,
      score: g.score,
    });
  });

  const result = items.map((item) => ({
    ...item,
    gap: gapMap.get(item.id) || null,
  }));

  return NextResponse.json({ items: result });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  if (!meetsPlan(session.user.plan, 'PRO')) {
    return NextResponse.json({ message: 'Gap 분석은 Pro 플랜 이상만 사용 가능합니다.', upgrade: true }, { status: 403 });
  }

  const { complianceItemId, status, evidence, assessment, remediation } = await req.json();

  if (!complianceItemId || !status) {
    return NextResponse.json({ message: '필수 항목이 누락되었습니다.' }, { status: 400 });
  }

  const score = status === 'Y' ? 100 : status === 'P' ? 50 : status === 'N' ? 0 : 0;

  try {
    const gap = await prisma.gapAnalysis.upsert({
      where: {
        userId_complianceItemId: {
          userId: session.user.id,
          complianceItemId,
        },
      },
      update: {
        status,
        evidence: evidence || null,
        assessment: assessment || null,
        remediation: remediation || null,
        score,
      },
      create: {
        userId: session.user.id,
        complianceItemId,
        status,
        evidence: evidence || null,
        assessment: assessment || null,
        remediation: remediation || null,
        score,
      },
    });

    return NextResponse.json({ gap });
  } catch (error) {
    return NextResponse.json({
      message: '저장 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
