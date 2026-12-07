import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';
import { verifyCapture } from '@/lib/paypal';
import { PLAN_PRICES_USD } from '@/lib/pricing';
import { getKrwPerUsd } from '@/lib/exchange-rate';

/**
 * POST /api/payments/subscriptions/confirm
 * 사용자가 PayPal 결제 후 거래ID(트랜잭션 ID)를 제출하거나, Orders v2 orderId를
 * 보유한 pending 구독을 자동 캡처/검증하여 활성화한다.
 *
 * Body: { subscriptionId?, paymentId? }
 *   - paymentId가 있으면 PayPal API로 검증 후 활성화
 *   - 없으면 subscription.paymentId (orderId) 를 사용 (Orders v2 자동 흐름)
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const userId = session.user.id;

    const subscription = body.subscriptionId
      ? await prisma.subscription.findFirst({
          where: { id: body.subscriptionId as string, userId },
        })
      : await prisma.subscription.findFirst({
          where: { userId, paymentStatus: 'pending' },
          orderBy: { createdAt: 'desc' },
        });

    if (!subscription) {
      return NextResponse.json({ message: '확인할 수 있는 대기 중인 구독 요청이 없습니다.' }, { status: 404 });
    }
    if (subscription.paymentStatus !== 'pending') {
      return NextResponse.json({ message: '이미 처리된 구독입니다.', subscription }, { status: 200 });
    }

    const transactionId = (typeof body.paymentId === 'string' ? body.paymentId.trim() : '') || subscription.paymentId || '';
    if (!transactionId) {
      return NextResponse.json({
        message: '결제 거래ID가 없습니다. PayPal에서 결제 후 발급된 거래ID를 입력해주세요.',
        code: 'MISSING_PAYMENT_ID',
      }, { status: 400 });
    }

    const result = await verifyCapture(transactionId);
    if (!result.verified) {
      return NextResponse.json({
        message: result.reason === 'NOT_FOUND'
          ? 'PayPal에서 해당 거래를 찾을 수 없습니다. 거래ID를 다시 확인해주세요.'
          : result.reason === 'NOT_COMPLETED'
            ? '결제가 아직 완료되지 않았습니다. PayPal 결제를 먼저 완료해주세요.'
            : '결제 검증에 실패했습니다. 잠시 후 다시 시도하거나 관리자에게 문의해주세요.',
        reason: result.reason,
        code: 'PAYMENT_NOT_VERIFIED',
      }, { status: 422 });
    }

    const plan = subscription.plan as 'PRO' | 'ENTERPRISE';
    const expectedUsd = PLAN_PRICES_USD[plan];
    if (result.currency === 'USD' && expectedUsd > 0 && result.amount < expectedUsd * 0.99) {
      return NextResponse.json({
        message: `결제 금액이 요금제 가격($${expectedUsd})보다 적습니다. 부분 결제는 활성화할 수 없습니다.`,
        reason: 'AMOUNT_MISMATCH',
        code: 'AMOUNT_MISMATCH',
      }, { status: 422 });
    }

    const exchangeRate = await getKrwPerUsd();
    const exchangeRateDate = new Date();
    const subData = {
      paymentId: transactionId,
      paymentStatus: 'completed' as const,
      amount: result.amount,
      currency: result.currency || 'USD',
      exchangeRate,
      exchangeRateDate,
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    };

    await prisma.subscription.update({ where: { id: subscription.id }, data: subData });
    await prisma.user.update({ where: { id: userId }, data: { plan } });

    await createNotification({
      userId,
      type: 'payment_success',
      title: '🎉 결제 완료',
      message: `${plan === 'ENTERPRISE' ? 'Enterprise' : 'Pro'} 플랜 결제가 확인되어 활성화되었습니다.`,
      link: '/dashboard',
    }).catch(() => {});

    return NextResponse.json({
      ok: true,
      plan,
      message: '결제가 확인되어 플랜이 활성화되었습니다.',
    });
  } catch (error) {
    console.error('[Subscriptions Confirm Error]', error);
    return NextResponse.json({ message: '결제 확인 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
