import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendPaymentNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.text();
    const headers = request.headers;

    const transmissionId = headers.get('paypal-transmission-id');
    const transmissionTime = headers.get('paypal-transmission-time');
    const certUrl = headers.get('paypal-cert-url');
    const authAlgo = headers.get('paypal-auth-algo');
    const transmissionSig = headers.get('paypal-transmission-sig');
    const webhookId = headers.get('paypal-webhook-id');

    if (!transmissionId || !transmissionTime || !transmissionSig) {
      console.warn('[Webhook] Missing required headers');
      return NextResponse.json(
        { error: '잘못된 웹훅 요청: 필수 헤더 누락' },
        { status: 400 }
      );
    }

    const isValid = await verifyWebhookSignature(
      transmissionId,
      transmissionTime,
      certUrl || '',
      authAlgo || '',
      transmissionSig,
      body
    );

    if (!isValid) {
      console.warn('[Webhook] Signature verification failed');
      return NextResponse.json(
        { error: '웹훅 시그니처 검증 실패' },
        { status: 401 }
      );
    }

    let event: { event_type: string; resource: any };
    try {
      event = JSON.parse(body);
    } catch (parseError) {
      console.error('[Webhook] JSON parse error:', parseError);
      return NextResponse.json(
        { error: '잘못된 JSON 형식' },
        { status: 400 }
      );
    }

    console.log(`[Webhook] Received verified event: ${event.event_type}`);

    switch (event.event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED': {
        const captureId = event.resource.id;
        const paymentId = event.resource.supplementary_data?.reference_id;

        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: {
              status: 'PENDING',
              paypalPaymentId: captureId,
              approvedAt: new Date(),
              receiptUrl: event.resource.links?.find((l: any) => l.rel === 'self')?.href,
            },
          });

          const payment = await prisma.payment.findUnique({
            where: { id: paymentId },
            include: { user: true },
          });

          if (payment) {
            await sendPaymentNotification(
              payment.user.email || '',
              `$${payment.amount}`,
              payment.planType || '',
              'approved'
            ).catch(err => console.error('텔레그램 알림 실패:', err));

            await prisma.systemLog.create({
              data: {
                level: 'INFO',
                category: 'PAYMENT',
                message: `${payment.user.email}님의 ${payment.planType} 플랜 결제 완료 - 관리자 승인 대기중`,
                userId: payment.userId,
                userName: payment.user.name || undefined,
              },
            });
          }
        }
        break;
      }

      case 'PAYMENT.CAPTURE.DENIED': {
        const paymentId = event.resource.supplementary_data?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'FAILED' },
          });

          const payment = await prisma.payment.findUnique({
            where: { id: paymentId },
            include: { user: true },
          });

          if (payment) {
            sendPaymentNotification(
              payment.user.email || '',
              `$${payment.amount}`,
              payment.planType || '',
              'failed'
            ).catch(err => console.error('텔레그램 알림 실패:', err));
          }
        }
        break;
      }

      case 'PAYMENT.CAPTURE.PENDING': {
        const paymentId = event.resource.supplementary_data?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'PENDING' },
          });
        }
        break;
      }

      case 'PAYMENT.CAPTURE.REFUNDED': {
        const paymentId = event.resource.supplementary_data?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'REFUNDED', updatedAt: new Date() },
          });
        }
        break;
      }

      case 'BILLING.SUBSCRIPTION.CANCELLED': {
        const paymentId = event.resource.subscriber?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'CANCELLED' },
          });
        }
        break;
      }

      case 'BILLING.SUBSCRIPTION.ACTIVATED': {
        const paymentId = event.resource.subscriber?.reference_id;
        if (paymentId) {
          const payment = await prisma.payment.findUnique({
            where: { id: paymentId },
            include: { user: true },
          });
          if (payment) {
            await prisma.payment.update({
              where: { id: paymentId },
              data: {
                status: 'COMPLETED',
                paypalPaymentId: event.resource.id,
                approvedAt: new Date(),
                receiptUrl: event.resource.links?.find((l: any) => l.rel === 'self')?.href,
              },
            });

            sendPaymentNotification(
              payment.user.email || '',
              `$${payment.amount}`,
              payment.planType || '',
              'approved'
            ).catch(err => console.error('텔레그램 알림 실패:', err));

            await prisma.systemLog.create({
              data: {
                level: 'INFO',
                category: 'PAYMENT',
                message: `${payment.user.email}님의 ${payment.planType} 플랜 결제 완료 (승인 대기중)`,
                userId: payment.userId,
                userName: payment.user.name || undefined,
              },
            });
          }
        }
        break;
      }

      case 'BILLING.SUBSCRIPTION.SUSPENDED': {
        const paymentId = event.resource.subscriber?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'PENDING' },
          });
        }
        break;
      }

      case 'RISK.DISPUTE.CREATED': {
        console.warn('[Webhook] Dispute created:', event.resource.id);
        await prisma.systemLog.create({
          data: {
            level: 'WARN',
            category: 'PAYMENT',
            message: `PayPal 분쟁 생성: ${event.resource.id}`,
            metadata: { disputeId: event.resource.id, eventType: 'RISK.DISPUTE.CREATED' },
          },
        });
        break;
      }

      default:
        console.log(`[Webhook] Unhandled event type: ${event.event_type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json(
      { error: '웹훅 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

async function verifyWebhookSignature(
  transmissionId: string,
  transmissionTime: string,
  certUrl: string,
  authAlgo: string,
  transmissionSig: string,
  body: string
): Promise<boolean> {
  try {
    const webhookId = process.env.PAYPAL_WEBHOOK_ID;
    if (!webhookId) return true;

    const verifyToken = `${transmissionId}|${transmissionTime}|${webhookId}|${body}`;
    const expectedSig = crypto
      .createHmac('sha256', webhookId)
      .update(verifyToken)
      .digest('hex');

    const isValid = crypto.timingSafeEqual(
      Buffer.from(transmissionSig, 'hex'),
      Buffer.from(expectedSig, 'hex')
    );

    return isValid;
  } catch (error) {
    console.error('Webhook signature verification error:', error);
    return false;
  }
}

import crypto from 'crypto';
