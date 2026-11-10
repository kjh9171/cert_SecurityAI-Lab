import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { requirePlan } from '@/lib/plan-guard';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }
  const denied = await requirePlan('PRO');
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const manualId = searchParams.get('manualId');

  if (!manualId) {
    return NextResponse.json({ message: 'manualId가 필요합니다.' }, { status: 400 });
  }

  try {
    const versions = await prisma.manualVersion.findMany({
      where: { manualId, userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ versions });
  } catch (error) {
    return NextResponse.json({
      message: '버전 이력을 불러올 수 없습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
