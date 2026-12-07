import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createPayPalOrder } from '@/lib/paypal';
import { PLAN_PRICES_USD } from '@/lib/pricing';

/**
 * POST /api/payments/paypal/create-order
 * 기존 pending 구독에 대해 PayPal Orders v2 주문을 생성하고 승인 URL을 반환한다.
 * (custom_id에 subscriptionId를 포함하여 웹훅/캡처 매칭 정확도 향상)
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const subscriptionId = typeof body.subscriptionId === 'string' ? body.subscriptionId : '';

    const subscription = subscriptionId
      ? await prisma.subscription.findFirst({
          where: { id: subscriptionId, userId: session.user.id, paymentStatus: 'pending' },
        })
      : await prisma.subscription.findFirst({
          where: { userId: session.user.id, paymentStatus: 'pending' },
          orderBy: { createdAt: 'desc' },
        });

    if (!subscription) {
      return NextResponse.json({ message: '대기 중인 구독 요청이 없습니다.' }, { status: 404 });
    }

    const plan = subscription.plan as 'PRO' | 'ENTERPRISE';
    const amount = subscription.amount ?? PLAN_PRICES_USD[plan] ?? 0;
    if (amount <= 0) {
      return NextResponse.json({ message: '해당 플랜은 온라인 결제 대상이 아닙니다. 관리자/영업팀에 문의해주세요.' }, { status: 400 });
    }

    const baseUrl = process.env.CLIENT_URL || process.env.NEXTAUTH_URL || new URL(req.url).origin;
    const order = await createPayPalOrder({
      userId: session.user.id,
      plan,
      amountUsd: amount,
      subscriptionId: subscription.id,
      returnUrl: `${baseUrl}/pricing?payment=success&subscriptionId=${subscription.id}`,
      cancelUrl: `${baseUrl}/pricing?payment=cancelled`,
    });

    if (!order.ok) {
      return NextResponse.json({ message: 'PayPal 주문 생성에 실패했습니다. 잠시 후 다시 시도해주세요.', reason: order.reason }, { status: 502 });
    }

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { paymentId: order.orderId },
    });

    return NextResponse.json({ ok: true, orderId: order.orderId, approveUrl: order.approveUrl, subscriptionId: subscription.id, paymentMode: 'order' });
  } catch (error) {
    console.error('[PayPal Create Order Route Error]', error);
    return NextResponse.json({ message: '주문 생성 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
