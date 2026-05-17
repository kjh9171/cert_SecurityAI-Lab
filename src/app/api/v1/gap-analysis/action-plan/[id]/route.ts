import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { auth } from '@/lib/auth';

const prisma = new PrismaClient();

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    // 세션 확인
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Action plan ID is required' },
        { status: 400 }
      );
    }

    // Action Plan 조회 및 소유자 확인
    const actionPlan = await prisma.actionPlan.findUnique({
      where: { id },
      include: { gapReport: true }
    });

    if (!actionPlan) {
      return NextResponse.json(
        { success: false, error: 'Action plan 을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // 자신의 보고서에 대한 Action Plan 만 삭제
    if (actionPlan.gapReport.userId !== session.user.id) {
      return NextResponse.json(
        { success: false, error: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    await prisma.actionPlan.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: '개선 계획 삭제 완료',
    });
  } catch (error) {
    console.error('Action plan DELETE error:', error);
    return NextResponse.json(
      { success: false, error: '삭제 중 오류 발생' },
      { status: 500 }
    );
  }
}

