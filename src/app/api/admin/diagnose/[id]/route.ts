import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// 관리자: 사용자 진단 횟수 조정
export async function PUT(
  request: NextRequest,
  params: Promise<{ id: string }>
) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { action, maxDiagnosisCount } = body;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json({ error: '사용자를 찾을 수 없습니다.' }, { status: 404 });
    }

    let updateData: any = {};

    switch (action) {
      case 'increment':
        updateData = { diagnosisCount: { increment: 1 } };
        break;
      case 'decrement':
        updateData = { diagnosisCount: { decrement: 1 } };
        break;
      case 'reset':
        updateData = { diagnosisCount: 0, diagnosisResetAt: new Date() };
        break;
      case 'set_max':
        updateData = { maxDiagnosisCount: maxDiagnosisCount || 10 };
        break;
      default:
        return NextResponse.json({ error: '잘못된 작업입니다.' }, { status: 400 });
    }

    await prisma.user.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('진단 횟수 조정 오류:', error);
    return NextResponse.json(
      { error: '진단 횟수 조정 실패' },
      { status: 500 }
    );
  }
}
