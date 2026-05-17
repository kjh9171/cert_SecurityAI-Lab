import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { notifyActionPlanStatusChanged } from '@/lib/notifications/telegram';

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const reportId = url.searchParams.get('reportId');

    if (!reportId) {
      return NextResponse.json(
        { success: false, error: 'reportId parameter is required' },
        { status: 400 }
      );
    }

    const actionPlans = await prisma.actionPlan.findMany({
      where: { gapReportId: reportId },
      orderBy: { priority: 'asc' }
    });

    return NextResponse.json({
      success: true,
      actionPlans,
    });
  } catch (error) {
    console.error('Action plans GET error:', error);
    return NextResponse.json(
      { success: false, error: '서버 오류' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const reportId = url.searchParams.get('reportId');

    if (!reportId) {
      return NextResponse.json(
        { success: false, error: 'reportId parameter is required' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Action plan ID is required' },
        { status: 400 }
      );
    }

    const updatedPlan = await prisma.actionPlan.update({
      where: { id },
      data: updateData,
    });

    // 상태 변경 시 텔레그램 알림 전송
    if (updateData.status) {
      await notifyActionPlanStatusChanged(
        updatedPlan.assignedTo || '담당자',
        {
          title: updatedPlan.title,
          status: updateData.status,
        }
      );
    }

    return NextResponse.json({
      success: true,
      actionPlan: updatedPlan,
    });
  } catch (error) {
    console.error('Action plan PATCH error:', error);
    return NextResponse.json(
      { success: false, error: '업데이트 중 오류 발생' },
      { status: 500 }
    );
  }
}

