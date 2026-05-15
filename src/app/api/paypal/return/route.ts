import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendPaymentNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const payerId = searchParams.get('PayerID');

    if (!token || !payerId) {
      return NextResponse.redirect(new URL('/billing?status=cancelled', request.url));
    }

    const payment = await prisma.payment.findFirst({
      where: { paypalOrderId: token },
    });

    if (!payment) {
      return NextResponse.redirect(new URL('/billing?status=cancelled', request.url));
    }

    if (payment.status === 'COMPLETED') {
      return NextResponse.redirect(new URL('/billing?status=completed', request.url));
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'PENDING',
        paypalPaymentId: payerId,
        paypalPayerEmail: payerId,
        approvedAt: new Date(),
      },
    });

    const user = await prisma.user.findUnique({ where: { id: payment.userId } });

    await sendPaymentNotification(
      user?.email || '',
      `$${payment.amount}`,
      payment.planType || '',
      'approved'
    ).catch((err) => console.error('텔레그램 알림 실패:', err));

    await prisma.systemLog.create({
      data: {
        level: 'INFO',
        category: 'PAYMENT',
        message: `${user?.email || 'unknown'}님의 ${payment.planType} 플랜 결제 승인 완료 - 관리자 검토 대기`,
        userId: payment.userId,
      },
    });

    return NextResponse.redirect(new URL('/billing?status=approved', request.url));
  } catch (error) {
    console.error('PayPal return 처리 오류:', error);
    return NextResponse.redirect(new URL('/billing?status=error', request.url));
  }
}
