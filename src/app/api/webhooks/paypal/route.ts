import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';
import { verifyWebhookSignature } from '@/lib/paypal';

interface PayPalWebhookResource {
  id?: string;
  custom_id?: string;
  amount?: { total?: string; currency?: string };
}

function isPayPalWebhookBody(value: unknown): value is { event_type?: string; resource?: PayPalWebhookResource } {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (v.event_type === undefined || typeof v.event_type === 'string')
    && (v.resource === undefined || typeof v.resource === 'object');
}

/**
 * PayPal Webhook handler — 서명 검증은 항상 fail-closed.
 * Handles PAYMENT.SALE.COMPLETED, BILLING.SUBSCRIPTION.CANCELLED, PAYMENT.SALE.REFUNDED
 */
export async function POST(req: Request) {
  // 서명 검증은 원문 기준이므로 JSON 파싱 전에 text로 확보
  const bodyText = await req.text();
  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(bodyText);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!isPayPalWebhookBody(parsedBody)) {
    return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
  }

  const verification = await verifyWebhookSignature(req, bodyText);
  if (!verification.verified) {
    console.error('[PayPal] 웹훅 거부 — 검증 실패:', verification.reason);
    return NextResponse.json({ error: 'Verification failed' }, { status: 401 });
  }

  const eventType = parsedBody.event_type ?? '';
  const resource = parsedBody.resource ?? {};

  try {
    switch (eventType) {
      case 'PAYMENT.SALE.COMPLETED': {
        const customId = resource.custom_id || '';
        const parts = customId.split(':');
        const userId = parts[0];
        const planRaw = (parts[1] || 'pro').toLowerCase();
        const paymentId = resource.id ?? '';
        const amount = parseFloat(resource.amount?.total || '0');
        const newPlan = planRaw === 'enterprise' ? 'ENTERPRISE' : 'PRO';

        if (!userId) {
          console.warn('[PayPal] No userId in custom_id');
          return NextResponse.json({ received: true });
        }

        const existingSub = paymentId
          ? await prisma.subscription.findFirst({ where: { paymentId } })
          : null;
        if (existingSub) {
          console.log('[PayPal] Duplicate payment event ignored:', paymentId);
          return NextResponse.json({ received: true });
        }

        const exchangeRate = 1380;
        const exchangeRateDate = new Date();
        const subData = {
          paymentId,
          paymentStatus: 'completed' as const,
          amount,
          currency: resource.amount?.currency || 'USD',
          exchangeRate,
          exchangeRateDate,
          startedAt: new Date(),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        };

        // 1) custom_id 와 일치하는 대기 중(pending) 신청이 있으면 그 건을 완료 처리한다.
        // 2) 없으면(레거시 정적 결제 링크 등) 새 구독 레코드를 만들어 완료 처리한다.
        const pending = await prisma.subscription.findFirst({
          where: { userId, plan: newPlan, paymentStatus: 'pending' },
          orderBy: { createdAt: 'asc' },
        });

        if (pending) {
          await prisma.subscription.update({
            where: { id: pending.id },
            data: subData,
          });
        } else {
          await prisma.subscription.create({
            data: { userId, plan: newPlan, ...subData },
          });
        }

        await prisma.user.update({
          where: { id: userId },
          data: { plan: newPlan },
        });

        await createNotification({
          userId,
          type: 'payment_success',
          title: '🎉 결제 완료',
          message: `${newPlan === 'ENTERPRISE' ? 'Enterprise' : 'Pro'} 플랜 결제가 완료되었습니다. 모든 프리미엄 기능을 이용하세요.`,
          link: '/dashboard',
        });

        break;
      }

      case 'BILLING.SUBSCRIPTION.CANCELLED': {
        const subscriptionId = resource.id ?? '';
        const subscription = await prisma.subscription.findFirst({
          where: { paymentId: subscriptionId },
        });

        if (subscription) {
          await prisma.subscription.update({
            where: { id: subscription.id },
            data: {
              paymentStatus: 'cancelled',
              cancelledAt: new Date(),
            },
          });

          await createNotification({
            userId: subscription.userId,
            type: 'system',
            title: '구독이 취소되었습니다',
            message: '구독이 취소되었습니다. 다음 결제일부터 무료 플랜으로 전환됩니다.',
            link: '/pricing',
          });
        }
        break;
      }

      case 'PAYMENT.SALE.REFUNDED': {
        const refundPaymentId = resource.id ?? '';
        const refundSub = await prisma.subscription.findFirst({
          where: { paymentId: refundPaymentId },
        });

        if (refundSub) {
          await prisma.subscription.update({
            where: { id: refundSub.id },
            data: { paymentStatus: 'cancelled' },
          });
        }
        break;
      }

      default:
        console.warn('[PayPal] Unhandled event type:', eventType);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    // 처리 오류 시에도 200 반환으로 무한 재시도 방지 (오류는 로그로 추적)
    console.error('[PayPal Webhook Error]', error);
    return NextResponse.json({ received: true }, { status: 200 });
  }
}
