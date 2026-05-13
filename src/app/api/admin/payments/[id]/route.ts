import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendPaymentNotification } from '@/lib/telegram-notify';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; action: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id, action } = await params;
    const { searchParams } = new URL(request.url);
    const actionType = searchParams.get('action') || action;

    const payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment) {
      return NextResponse.json({ error: '결제 정보를 찾을 수 없습니다' }, { status: 404 });
    }

    const user = await prisma.user.findUnique({ where: { id: payment.userId } });
    const updateData: any = { status: 'REJECTED' };
    const notifyStatus = 'rejected';

    if (actionType === 'approve') {
      updateData.status = 'COMPLETED';
      updateData.approvedAt = new Date();
      
      await prisma.user.update({
        where: { id: payment.userId },
        data: { planType: payment.plan },
      });
    }

    const updated = await prisma.payment.update({
      where: { id },
      data: updateData,
    });

    // 텔레그램 결제 알림 발송 (비동기)
    sendPaymentNotification(
      user?.email || '',
      `₩${payment.amount}`,
      payment.planType || payment.plan,
      actionType === 'approve' ? 'approved' : 'rejected'
    ).catch(err => console.error('텔레그램 알림 실패:', err));

    return NextResponse.json({ 
      success: true, 
      payment: updated 
    });
  } catch (error) {
    console.error('Payment action failed:', error);
    return NextResponse.json({ error: '작업 실패' }, { status: 500 });
  }
}