import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Action plan ID is required' },
        { status: 400 }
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

