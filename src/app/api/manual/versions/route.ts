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
    // 소유자 본인 또는 리뷰어 권한(동일 company/ADMIN/정보보호책임자)이면 조회 가능
    const manual = await prisma.operationManual.findUnique({
      where: { id: manualId },
      include: { user: { select: { company: true } } },
    });
    if (!manual) {
      return NextResponse.json({ message: '운영명세서를 찾을 수 없습니다.' }, { status: 404 });
    }

    const reviewer = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSecurityOfficer: true, company: true, role: true },
    });
    const isOwner = manual.userId === session.user.id;
    const isAdmin = reviewer?.role === 'ADMIN';
    const isReviewer =
      (reviewer?.isSecurityOfficer ?? false) &&
      (!reviewer?.company || manual.user.company === reviewer.company);

    if (!isOwner && !isAdmin && !isReviewer) {
      return NextResponse.json({ message: '버전 이력을 조회할 권한이 없습니다.' }, { status: 403 });
    }

    const versions = await prisma.manualVersion.findMany({
      where: isOwner ? { manualId, userId: session.user.id } : { manualId },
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
