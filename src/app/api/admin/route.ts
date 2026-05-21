import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      plan: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          scanHistories: true,
          checklistAnswers: true,
          gapAnalyses: true,
          scanUploads: true,
          operationManuals: true,
        },
      },
    },
  });

  const totalUsers = users.length;
  const freeUsers = users.filter((u) => u.plan === 'FREE').length;
  const proUsers = users.filter((u) => u.plan === 'PRO').length;
  const enterpriseUsers = users.filter((u) => u.plan === 'ENTERPRISE').length;

  const totalScans = await prisma.scanHistory.count();
  const totalChecklists = await prisma.checklistAnswer.count();
  const totalGapAnalyses = await prisma.gapAnalysis.count();

  const mrr = proUsers * 79000 + enterpriseUsers * 390000;

  return NextResponse.json({
    users,
    stats: {
      totalUsers,
      freeUsers,
      proUsers,
      enterpriseUsers,
      totalScans,
      totalChecklists,
      totalGapAnalyses,
      mrr,
    },
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const { userId, plan, role } = await req.json();

  if (!userId) {
    return NextResponse.json({ message: '사용자 ID가 필요합니다.' }, { status: 400 });
  }

  try {
    const updateData: Record<string, string> = {};
    if (plan && ['FREE', 'PRO', 'ENTERPRISE'].includes(plan)) {
      updateData.plan = plan;
    }
    if (role && ['USER', 'ADMIN'].includes(role)) {
      updateData.role = role;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ message: '변경할 항목이 없습니다.' }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        plan: true,
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({
      message: '수정 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId');

  if (!userId) {
    return NextResponse.json({ message: '사용자 ID가 필요합니다.' }, { status: 400 });
  }

  if (userId === session.user.id) {
    return NextResponse.json({ message: '자기 자신은 삭제할 수 없습니다.' }, { status: 400 });
  }

  try {
    await prisma.user.delete({
      where: { id: userId },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ message: '삭제 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
