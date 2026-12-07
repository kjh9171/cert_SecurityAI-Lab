import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';
import { verifyWebhookSignature } from '@/lib/paypal';
import { getKrwPerUsd } from '@/lib/exchange-rate';
import { PLAN_PRICES_USD } from '@/lib/pricing';

interface PayPalWebhookResource {
  id?: string;
  custom_id?: string;
  amount?: { total?: string; value?: string; currency?: string; currency_code?: string };
  supplementary_data?: { related_ids?: { custom_id?: string } };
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
      case 'PAYMENT.SALE.COMPLETED':
      case 'PAYMENT.CAPTURE.COMPLETED': {
        const customId = String(
          resource.custom_id
          || resource.supplementary_data?.related_ids?.custom_id
          || ''
        );
        const parts = customId.split(':');
        const userId = parts[0] || '';
        const planRaw = (parts[1] || 'pro').toLowerCase();
        const hintedSubId = parts[2] || '';
        const newPlan = planRaw === 'enterprise' ? 'ENTERPRISE' : 'PRO';

        // v1 sale: resource.id/amount.total/currency, v2 capture: resource.id/amount.value/currency_code
        const paymentId = String(resource.id || '');
        const amount = parseFloat(
          resource.amount?.total
          ?? resource.amount?.value
          ?? '0'
        );
        const currency = String(resource.amount?.currency ?? resource.amount?.currency_code ?? 'USD');

        if (!userId) {
          console.warn('[PayPal] No userId in custom_id', { eventType, customId });
          return NextResponse.json({ received: true });
        }

        // 금액·통화 sanity check (위조/오류 결제 무시)
        if (amount <= 0 || amount > 100_000) {
          console.warn('[PayPal] 웹훅 금액 sanity 실패, 무시:', { eventType, amount });
          return NextResponse.json({ received: true });
        }
        if (currency.toUpperCase() !== 'USD') {
          console.warn('[PayPal] 웹훅 통화 sanity 실패, 무시:', { eventType, currency });
          return NextResponse.json({ received: true });
        }
        const expectedUsd = PLAN_PRICES_USD[newPlan];
        if (expectedUsd > 0 && amount < expectedUsd * 0.99) {
          console.warn('[PayPal] 웹훅 금액이 플랜 가격보다 적음, 무시:', { eventType, amount, expectedUsd });
          return NextResponse.json({ received: true });
        }

        const existingSub = paymentId
          ? await prisma.subscription.findFirst({ where: { paymentId } })
          : null;
        if (existingSub) {
          console.log('[PayPal] Duplicate payment event ignored:', paymentId);
          return NextResponse.json({ received: true });
        }

        const exchangeRate = await getKrwPerUsd();
        const exchangeRateDate = new Date();
        const subData = {
          paymentId: paymentId || undefined,
          paymentStatus: 'completed' as const,
          amount,
          currency,
          exchangeRate,
          exchangeRateDate,
          startedAt: new Date(),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        };

        // 1) custom_id의 subscriptionId가 있으면 해당 pending 구독을 우선 완료 처리
        // 2) 없으면 userId+plan 기준 가장 오래된 pending 구독 완료
        // 3) 그래도 없으면 새 구독 레코드 생성(레거시/외부 결제)
        let pending = null as null | { id: string };
        if (hintedSubId) {
          pending = await prisma.subscription.findFirst({
            where: { id: hintedSubId, userId, plan: newPlan, paymentStatus: 'pending' },
            select: { id: true },
          });
        }
        if (!pending) {
          pending = await prisma.subscription.findFirst({
            where: { userId, plan: newPlan, paymentStatus: 'pending' },
            orderBy: { createdAt: 'asc' },
            select: { id: true },
          });
        }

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
