import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { capturePayPalOrder } from '@/lib/paypal';
import { createNotification } from '@/lib/notifications';
import { getKrwPerUsd } from '@/lib/exchange-rate';

/**
 * POST /api/payments/paypal/capture
 * PayPal Orders v2: 사용자가 승인한 주문을 캡처하고(결제 확정) 구독을 활성화한다.
 * - 인증된 사용자 본인의 주문/구독만 처리
 * - 웹훅이 먼저 처리한 경우에도 idempotent 하게 성공 응답
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({} as any));
    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
    if (!orderId) {
      return NextResponse.json({ message: 'orderId가 필요합니다.' }, { status: 400 });
    }

    // 이 주문 ID가 현재 사용자의 pending 구독에 연결되어 있는지 확인(선제 검증)
    const ownedPending = await prisma.subscription.findFirst({
      where: { userId: session.user.id, paymentStatus: 'pending', paymentId: orderId },
      select: { id: true, plan: true },
    });

    // 이미 캡처/완료된 거래인지(웹훅 선처리 등) 확인
    const already = await prisma.subscription.findFirst({
      where: { userId: session.user.id, paymentStatus: 'completed', paymentId: { not: null } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, plan: true, paymentId: true },
    });

    const capture = await capturePayPalOrder(orderId);
    if (!capture.ok) {
      // 웹훅이 이미 처리했을 가능성: 사용자 플랜/구독 상태 재확인
      const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { plan: true } });
      if (user && user.plan !== 'FREE') {
        return NextResponse.json({
          ok: true,
          completed: true,
          message: '결제가 이미 처리되었습니다.',
          plan: user.plan,
        });
      }
      const reasonMsg =
        capture.reason === 'NOT_COMPLETED'
          ? '결제가 아직 완료되지 않았습니다. PayPal 승인 상태를 확인해주세요.'
          : '결제 캡처에 실패했습니다. 잠시 후 다시 시도하거나 관리자에게 문의해주세요.';
      return NextResponse.json({ message: reasonMsg, reason: capture.reason }, { status: 422 });
    }

    // 캡처 결과 금액·통화 sanity check
    if (capture.amount <= 0 || capture.amount > 100_000 || capture.currency.toUpperCase() !== 'USD') {
      console.warn('[PayPal Capture] 캡처 금액 sanity 실패, 무시:', { amount: capture.amount, currency: capture.currency });
      return NextResponse.json({ message: '결제 금액/통화 정보가 올바르지 않습니다.', reason: 'AMOUNT_INVALID' }, { status: 422 });
    }

    const parts = String(capture.customId || '').split(':');
    const customUserId = parts[0] || '';
    const planRaw = (parts[1] || '').toLowerCase();
    const hintedSubId = parts[2] || '';
    const newPlan = planRaw === 'enterprise' ? 'ENTERPRISE' : planRaw === 'pro' ? 'PRO' : null;

    // custom_id가 본인과 일치하는지 확인 (불일치 시 활성화 거부)
    if (customUserId && customUserId !== session.user.id) {
      console.warn('[PayPal Capture] custom_id user mismatch', { orderId, customUserId, sessionUser: session.user.id });
      return NextResponse.json({ message: '결제 정보가 현재 계정과 일치하지 않습니다.' }, { status: 403 });
    }

    // idempotency: 동일 캡처 ID로 이미 완료된 구독이 있으면 성공 반환
    const existingByCapture = capture.captureId
      ? await prisma.subscription.findFirst({ where: { paymentId: capture.captureId }, select: { id: true, plan: true } })
      : null;
    if (existingByCapture) {
      return NextResponse.json({ ok: true, completed: true, plan: existingByCapture.plan, message: '결제가 이미 처리되었습니다.' });
    }

    const plan = newPlan || ownedPending?.plan || 'PRO';
    const exchangeRate = await getKrwPerUsd();
    const exchangeRateDate = new Date();
    const subData = {
      paymentId: capture.captureId || orderId,
      paymentStatus: 'completed' as const,
      amount: capture.amount,
      currency: capture.currency || 'USD',
      exchangeRate,
      exchangeRateDate,
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    };

    let target = null as null | { id: string };
    if (hintedSubId) {
      target = await prisma.subscription.findFirst({
        where: { id: hintedSubId, userId: session.user.id, plan, paymentStatus: 'pending' },
        select: { id: true },
      });
    }
    if (!target && ownedPending) {
      target = { id: ownedPending.id };
    }
    if (!target) {
      target = await prisma.subscription.findFirst({
        where: { userId: session.user.id, plan, paymentStatus: 'pending' },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
    }

    if (target) {
      await prisma.subscription.update({ where: { id: target.id }, data: subData });
    } else {
      await prisma.subscription.create({
        data: { userId: session.user.id, plan, ...subData },
      });
    }

    await prisma.user.update({ where: { id: session.user.id }, data: { plan: plan as 'FREE' | 'PRO' | 'ENTERPRISE' } });

    await createNotification({
      userId: session.user.id,
      type: 'payment_success',
      title: '🎉 결제 완료',
      message: `${plan === 'ENTERPRISE' ? 'Enterprise' : 'Pro'} 플랜 결제가 완료되었습니다. 모든 프리미엄 기능을 이용하세요.`,
      link: '/dashboard',
    }).catch(() => {});

    return NextResponse.json({ ok: true, completed: true, plan, captureId: capture.captureId });
  } catch (error) {
    console.error('[PayPal Capture Route Error]', error);
    return NextResponse.json({ message: '결제 처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
