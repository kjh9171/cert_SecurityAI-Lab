import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendPaymentNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

// PayPal 결제 승인 후 리턴 URL (/api/paypal/return)
// 사용자가 PayPal에서 결제를 승인한 후 리다이렉트되는 페이지
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const payerId = searchParams.get('PayerID');

    if (!token || !payerId) {
      return NextResponse.redirect(new URL('/payment/cancel', request.url));
    }

    // 결제 레코드에서 해당 주문 조회
    const payment = await prisma.payment.findFirst({
      where: { paypalOrderId: token },
    });

    if (!payment) {
      return NextResponse.redirect(new URL('/payment/cancel', request.url));
    }

    // 결제가 이미 처리되었는지 확인
    if (payment.status === 'COMPLETED') {
      return NextResponse.redirect(new URL('/dashboard/billing', request.url));
    }

    // 결제 상태 업데이트
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'PENDING',
        paypalPaymentId: payerId,
        approvedAt: new Date(),
      },
    });

    // 관리자 알림 - 텔레그램
    await sendPaymentNotification(
payment.paypalPayerEmail || '',
       `₩${payment.amount.toLocaleString()}`,
       payment.planType,
       'approved'
     ).catch((err) => console.error('텔레그램 알림 실패:', err));

     // 관리자 시스템 로그
     await prisma.systemLog.create({
       data: {
         level: 'INFO' as const,
         category: 'PAYMENT' as const,
         message: `${payment.paypalPayerEmail}님의 ${payment.planType} 플랜 결제 승인 완료 - 관리자 검토 대기`,
        userId: payment.userId,
      },
    });

    return NextResponse.redirect(new URL('/dashboard/billing?status=approved', request.url));
  } catch (error) {
    console.error('PayPal return 처리 오류:', error);
    return NextResponse.redirect(new URL('/payment/cancel', request.url));
  }
}