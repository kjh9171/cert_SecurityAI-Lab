import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { id } = params;

  try {
    const diagnostic = await prisma.diagnostic.findUnique({
      where: { id, userId: session.user.id },
      select: {
        id: true,
        status: true,
        startedAt: true,
        completedAt: true,
        createdAt: true,
        _count: { select: { evaluations: true } },
      },
    });

    if (!diagnostic) {
      return NextResponse.json({ message: '진단을 찾을 수 없습니다.' }, { status: 404 });
    }

    return NextResponse.json({
      id: diagnostic.id,
      status: diagnostic.status,
      createdAt: diagnostic.createdAt,
      startedAt: diagnostic.startedAt,
      completedAt: diagnostic.completedAt,
      evaluationCount: diagnostic._count.evaluations,
    });
  } catch (error) {
    console.error('[Diagnostic Status Error]', error);
    return NextResponse.json({
      message: '상태 조회 중 오류가 발생했습니다.',
    }, { status: 500 });
  }
}
