import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { PaymentStatus } from '@prisma/client';
import { sendPaymentApprovalNotification, sendPaymentRejectionNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

// PUT: 결제 승인/거절 처리 (관리자만)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id: paymentId } = await params;
    const body = await request.json();
    const { action } = body;

    if (!paymentId) {
      return NextResponse.json({ error: '결제 ID가 필요합니다' }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { user: true },
    });
    if (!payment) {
      return NextResponse.json({ error: '결제를 찾을 수 없습니다' }, { status: 404 });
    }

    let newStatus: PaymentStatus;
    if (action === 'approve') {
      newStatus = PaymentStatus.COMPLETED;
    } else if (action === 'reject') {
      newStatus = PaymentStatus.REJECTED;
    } else {
      return NextResponse.json({ error: '잘못된 action입니다' }, { status: 400 });
    }

    const updatedPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: newStatus,
        approvedAt: action === 'approve' ? new Date() : undefined,
      },
    });

    // 승인 시 사용자 planType 자동 업데이트
    if (action === 'approve' && updatedPayment.planType) {
      await prisma.user.update({
        where: { id: updatedPayment.userId },
        data: { planType: updatedPayment.planType as any },
      });
    }

    // 텔레그램 알림 발송
    const user = payment.user;
    if (action === 'approve') {
      sendPaymentApprovalNotification(
        user.email,
        user.name || '미지정',
        updatedPayment.amount.toString(),
        updatedPayment.planType || 'FREE',
        updatedPayment.id
      ).catch(err => console.error('텔레그램 알림 실패:', err));
    } else if (action === 'reject') {
      sendPaymentRejectionNotification(
        user.email,
        user.name || '미지정',
        updatedPayment.amount.toString(),
        updatedPayment.planType || 'FREE',
        updatedPayment.id
      ).catch(err => console.error('텔레그램 알림 실패:', err));
    }

    return NextResponse.json({
      id: updatedPayment.id,
      userId: updatedPayment.userId,
      planType: updatedPayment.planType,
      amount: updatedPayment.amount,
      status: updatedPayment.status,
      approvedAt: updatedPayment.approvedAt?.toISOString() || null,
    });
  } catch (error) {
    console.error('Failed to process payment:', error);
    return NextResponse.json({ error: '결제 처리 실패' }, { status: 500 });
  }
}

// DELETE: 결제 취소
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id: paymentId } = await params;

    if (!paymentId) {
      return NextResponse.json({ error: '결제 ID가 필요합니다' }, { status: 400 });
    }

    await prisma.payment.delete({ where: { id: paymentId } });

    return NextResponse.json({ success: true, message: '결제가 삭제되었습니다' });
  } catch (error) {
    console.error('Failed to delete payment:', error);
    return NextResponse.json({ error: '결제 삭제 실패' }, { status: 500 });
  }
}
