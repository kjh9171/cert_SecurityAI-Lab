import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { id } = await params;
  const run = await prisma.diagnosticRun.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      status: true,
      aiReport: true,
      errorMsg: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!run) {
    return NextResponse.json({ message: '진단 실행을 찾을 수 없습니다.' }, { status: 404 });
  }

  // 소유자 확인
  if (run.userId !== session.user.id && session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '접근 권한이 없습니다.' }, { status: 403 });
  }

  return NextResponse.json({
    runId: run.id,
    status: run.status,
    aiReport: run.aiReport,
    errorMsg: run.errorMsg,
    createdAt: run.createdAt.toISOString(),
    updatedAt: run.updatedAt.toISOString(),
  });
}
