import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PUT: 결제 승인 처리 (관리자만)
export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id, approved } = body;

    if (!id) {
      return NextResponse.json({ error: '결제 ID가 필요합니다' }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment) {
      return NextResponse.json({ error: '결제를 찾을 수 없습니다' }, { status: 404 });
    }

    const updatedPayment = await prisma.payment.update({
      where: { id },
      data: {
        approvedAt: new Date(),
        status: payment.status,
      },
    });

    return NextResponse.json({
      id: updatedPayment.id,
      userId: updatedPayment.userId,
      plan: updatedPayment.plan,
      amount: updatedPayment.amount,
      status: updatedPayment.status,
      approvedAt: updatedPayment.approvedAt?.toISOString() || null,
    });
  } catch (error) {
    console.error('Failed to approve payment:', error);
    return NextResponse.json({ error: '결제 승인 실패' }, { status: 500 });
  }
}

// DELETE: 결제 취소
export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: '결제 ID가 필요합니다' }, { status: 400 });
    }

    await prisma.payment.delete({ where: { id } });

    return NextResponse.json({ success: true, message: '결제가 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete payment:', error);
    return NextResponse.json({ error: '결제 삭제 실패' }, { status: 500 });
  }
}
