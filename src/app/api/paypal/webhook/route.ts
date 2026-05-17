import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { sendPaymentNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

// PayPal 웹훅 처리 (결제 성공/실패 알림)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const eventType = body.event_type;

    console.log('🔔 PayPal Webhook received:', eventType);

    if (eventType === 'CAPTURE') {
      // 결제 성공 처리
      await handlePaymentCapture(body);
    } else if (eventType === 'ORDERexpired' || eventType === 'AUTHORIZATIONEXPIRED') {
      // 결제 실패 처리
      await handlePaymentFailure(body);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PayPal 웹훅 오류:', error);
    return NextResponse.json(
      { error: '웹훅 처리 실패' },
      { status: 500 }
    );
  }
}

// 결제 성공 처리
async function handlePaymentCapture(event: any) {
  const orderData = event.resource;
  const orderId = orderData.id;
  const payerInfo = orderData.payer;

  console.log('✅ 결제 성공:', orderId, payerInfo.payer_email);

  // PayPal 로부터 업데이트 정보 추출
  const paymentDetails = orderData.purchase_units?.[0];
  
  if (!paymentDetails) return;

  const amount = parseFloat(paymentDetails.amount.value);
  const currency = paymentDetails.amount.currency_code;

  // DB 에서 결제 레코드 찾기 (id 사용)
  const existingPayment = await prisma.payment.findFirst({
    where: { paypalOrderId: orderId },
  });

  if (existingPayment) {
    // 결제 상태 업데이트
    await prisma.payment.update({
      where: { id: existingPayment.id },
      data: {
        status: 'COMPLETED',
        paypalPaymentId: orderData.id,
        paypalPayerEmail: payerInfo.payer_email,
        approvedAt: new Date(),
        updatedAt: new Date(),
        metadata: JSON.stringify({
          orderId,
          amount,
          currency,
          planType: existingPayment.planType,
        }),
      },
    });

    // 텔레그램 알림 발송 (결제 성공)
    await sendPaymentNotification(
      payerInfo.payer_email,
      `₩${amount}`,
      existingPayment.planType,
      'completed'
    );

    console.log('✅ 결제 완료 업데이트 및 알림 발송됨');
  } else {
    console.log('⚠️ 결제 레코드 없음 (이미 처리된 경우?)');
  }
}

// 결제 실패 처리
async function handlePaymentFailure(event: any) {
  const orderData = event.resource;
  const orderId = orderData.id;

  console.log('❌ 결제 실패:', orderId);

  // DB 에서 결제 레코드 찾기 (id 사용)
  const existingPayment = await prisma.payment.findFirst({
    where: { paypalOrderId: orderId },
  });

  if (existingPayment) {
    // 결제 상태 업데이트 (실패)
    await prisma.payment.update({
      where: { id: existingPayment.id },
      data: {
        status: 'FAILED',
        updatedAt: new Date(),
      },
    });

    // 텔레그램 알림 발송 (결제 실패)
    await sendPaymentNotification(
      existingPayment.paypalPayerEmail || '',
      `₩${existingPayment.amount}`,
      existingPayment.planType,
      'failed'
    );

    console.log('✅ 결제 실패 업데이트 및 알림 발송됨');
  }
}
