import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getPayPalAccessToken, PAYPAL_BASE_URL } from '@/lib/paypal';
import { sendPaymentNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

// GET /api/paypal/return - PayPal 결제 성공 리턴
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const payerId = searchParams.get('PayerID');

    if (!token || !payerId) {
      return NextResponse.redirect(new URL('/billing?error=missing_params', request.url));
    }

    // PayPal 결제 캡처
    const accessToken = await getPayPalAccessToken();
    const captureResponse = await fetch(`${PAYPAL_BASE_URL}/v1/checkout/orders/${token}/capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    const captureData = await captureResponse.json();

    if (!captureResponse.ok) {
      console.error('PayPal capture failed:', captureData);
      return NextResponse.redirect(new URL('/billing?error=capture_failed', request.url));
    }

    // 결제 레코드 업데이트
    const paymentId = captureData.purchase_units?.[0]?.reference_id || token;
    const existingPayment = await prisma.payment.findFirst({
      where: { paypalOrderId: token },
    });

    if (existingPayment) {
      await prisma.payment.update({
        where: { id: existingPayment.id },
        data: {
          status: 'COMPLETED',
          paypalPaymentId: captureData.id,
          approvedAt: new Date(),
        },
      });

      // 플랜 업그레이드
      if (captureData.purchase_units?.[0]?.amount?.value) {
        await prisma.user.update({
          where: { id: existingPayment.userId },
          data: { planType: existingPayment.planType },
        });
      }

      // 텔레그램 알림
      const user = await prisma.user.findUnique({
        where: { id: existingPayment.userId },
      });
      sendPaymentNotification(
        user?.email || '',
        captureData.purchase_units?.[0]?.amount?.value || '0',
        existingPayment.planType || 'FREE',
        'approved'
      ).catch(err => console.error('텔레그램 알림 실패:', err));
    }

    return NextResponse.redirect(new URL('/billing?success=true', request.url));
  } catch (error) {
    console.error('PayPal return error:', error);
    return NextResponse.redirect(new URL('/billing?error=unknown', request.url));
  }
}