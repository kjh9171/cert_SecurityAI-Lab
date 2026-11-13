// ============================================================
// /api/payments/subscriptions — 플랜 업그레이드 신청 API
// 사용자의 업그레이드 요청을 처리하고 PayPal 결제 링크를 반환한다.
// 백그라운드에서 관리자 알림을 비동기로 전송한다.
// ============================================================
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendPaymentAlert } from '@/lib/telegram';
import { createNotification, notifyAdminUpgradeRequest } from '@/lib/notifications';
import { PLAN_PRICES_USD, PAYPAL_LINKS } from '@/lib/pricing';
import { createPayPalOrder } from '@/lib/paypal';

/**
 * POST /api/payments/subscriptions
 * 플랜 업그레이드 신청 처리
 * 1. 구독 레코드 생성 (paymentStatus='pending')
 * 2. PayPal 결제 링크 반환 (프론트에서 새 탭 오픈)
 * 3. 백그라운드에서 관리자 알림 전송 (비동기, 응답 블로킹 없음)
 */
export async function POST(req: Request) {
  try {
    // ============================================================
    // 세션 확인: 로그인 필수
    // ============================================================
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
    }

    // ============================================================
    // 요청 바디 파싱 및 플랜 검증
    // ============================================================
    const { plan } = await req.json();
    if (!plan || !['PRO', 'ENTERPRISE'].includes(plan)) {
      return NextResponse.json({ message: '유효하지 않은 플랜입니다.' }, { status: 400 });
    }

    const userId = session.user.id;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ message: '사용자를 찾을 수 없습니다.' }, { status: 404 });
    }

    // ============================================================
    // 중복 신청 체크: 같은 플랜의 대기 중인 신청이 있는지 확인
    // ============================================================
    const existingPending = await prisma.subscription.findFirst({
      where: { userId, plan, paymentStatus: 'pending' },
    });
    if (existingPending) {
      return NextResponse.json({
        message: '이미 승인 대기 중인 신청이 있습니다.',
        subscription: existingPending,
      });
    }

    // ============================================================
    // 이미 해당 플랜 사용 중인지 확인
    // ============================================================
    if (user.plan === plan) {
      return NextResponse.json({ message: '이미 해당 플랜을 사용 중입니다.' }, { status: 400 });
    }

    const amount = PLAN_PRICES_USD[plan as 'PRO' | 'ENTERPRISE'] ?? 0;

    // ============================================================
    // 구독 레코드 생성 (초기 상태: pending)
    // ============================================================
    const subscription = await prisma.subscription.create({
      data: {
        userId,
        plan,
        paymentStatus: 'pending',
        amount,
        currency: 'USD',
      },
    });

    // ============================================================
    // 알림 전송 (비동기 — 응답을 블로킹하지 않음)
    // Promise.all로 병렬 처리하여 성능 최적화
    // ============================================================
    const notificationTasks = [
      // 사용자에게 신청 접수 알림
      createNotification({
        userId,
        type: 'payment_success',
        title: '📋 플랜 업그레이드 신청',
        message: `${plan === 'PRO' ? 'Pro' : 'Enterprise'} 플랜 업그레이드가 신청되었습니다. 결제 후 관리자 승인을 기다려주세요.`,
        link: '/pricing',
      }),
      // 텔레그램 관리자 알림
      sendPaymentAlert({
        action: 'requested',
        user: { name: user.name, email: user.email },
        plan,
        amount,
      }),
      // 인앱 관리자 알림 (업그레이드 요청)
      notifyAdminUpgradeRequest(
        user.name || '익명',
        user.email || '이메일 없음',
        plan
      ),
    ];

    // 병렬로 모든 알림 전송 (응답 지연 방지)
    Promise.all(notificationTasks).catch((err) => {
      console.error('[Subscription Notifications Error]', err);
    });

    // PayPal API 자격증명이 있으면 Orders v2로 주문을 생성해 custom_id(userId:plan:subscriptionId)를 귀속시킨다.
    // → 웹훅/캡처 결과를 정확히 매칭할 수 있어 자동 승인 흐름에 유리하다. 실패 시 정적 결제 링크로 폴백.
    let paypalUrl = plan === 'PRO' ? (PAYPAL_LINKS.PRO || '') : (PAYPAL_LINKS.ENTERPRISE || '/contact');
    let paymentMode: 'order' | 'link' | 'manual' = paypalUrl ? 'link' : 'manual';

    const paypalApiConfigured = Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
    if (paypalApiConfigured && amount > 0) {
      try {
        const baseUrl = process.env.CLIENT_URL || process.env.NEXTAUTH_URL || new URL(req.url).origin;
        const order = await createPayPalOrder({
          userId,
          plan: plan as 'PRO' | 'ENTERPRISE',
          amountUsd: amount,
          subscriptionId: subscription.id,
          returnUrl: `${baseUrl}/pricing?payment=success&subscriptionId=${subscription.id}`,
          cancelUrl: `${baseUrl}/pricing?payment=cancelled`,
        });
        if (order.ok) {
          paypalUrl = order.approveUrl;
          paymentMode = 'order';
          // 주문 ID를 임시 기록 (캡처/웹훅 완료 시 실제 거래ID로 갱신될 수 있음)
          await prisma.subscription.update({
            where: { id: subscription.id },
            data: { paymentId: order.orderId },
          });
        } else {
          console.warn('[Subscriptions] PayPal order 생성 실패, 정적 링크로 폴백:', order.reason);
        }
      } catch (err) {
        console.warn('[Subscriptions] PayPal order 생성 예외, 정적 링크로 폴백:', err);
      }
    }

    return NextResponse.json({
      subscription,
      paypalUrl,
      paymentMode,
      message: paypalUrl
        ? paymentMode === 'order'
          ? '플랜 업그레이드가 신청되었습니다. PayPal 결제 완료 후 자동/관리자 승인 처리됩니다.'
          : '플랜 업그레이드가 신청되었습니다. 결제 후 관리자 승인을 기다려주세요. (결제 거래ID 제출 시 승인 처리에 도움이 됩니다)'
        : '플랜 업그레이드가 신청되었습니다. 결제 링크가 아직 설정되지 않아 관리자/영업팀 안내 후 진행됩니다.',
    });
  } catch (error) {
    console.error('[Subscription Create Error]', error);
    return NextResponse.json({ message: '신청 처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

/**
 * GET /api/payments/subscriptions
 * 현재 사용자의 구독 내역 조회
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ subscriptions: [] });
    }

    const subscriptions = await prisma.subscription.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return NextResponse.json({ subscriptions });
  } catch (error) {
    console.error('[Subscriptions GET Error]', error);
    return NextResponse.json({ subscriptions: [] });
  }
}

/**
 * PATCH /api/payments/subscriptions
 * 사용자가 결제 확인(Payment Proof) 제출 또는 신청 취소
 */
export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { action, subscriptionId, paymentId } = await req.json();
    const userId = session.user.id;

    if (action === 'submitPaymentId') {
      // 사용자가 PayPal 결제 후 거래ID 제출
      if (!subscriptionId || !paymentId) {
        return NextResponse.json({ message: '구독ID와 결제ID가 필요합니다.' }, { status: 400 });
      }

      const subscription = await prisma.subscription.findFirst({
        where: { id: subscriptionId, userId, paymentStatus: 'pending' },
      });
      if (!subscription) {
        return NextResponse.json({ message: '처리할 수 없는 구독 요청입니다.' }, { status: 404 });
      }

      const updated = await prisma.subscription.update({
        where: { id: subscriptionId },
        data: { paymentId },
      });

      // 관리자에게 결제 확인 알림
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
      const planLabel = subscription.plan === 'PRO' ? 'Pro' : 'Enterprise';
      const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
      for (const admin of admins) {
        createNotification({
          userId: admin.id,
          type: 'payment_complete_admin',
          title: '💳 결제 확인 요청',
          message: `${user?.name || '회원'}(${user?.email || ''})님이 ${planLabel} 플랜 결제를 완료하고 승인을 요청했습니다. (거래ID: ${paymentId})`,
          link: '/admin/payments',
          priority: 'high',
          role: 'ADMIN',
        }).catch(() => {});
      }

      return NextResponse.json({
        subscription: updated,
        message: '결제 정보가 제출되었습니다. 관리자 승인을 기다려주세요.',
      });
    }

    if (action === 'cancelRequest') {
      // 사용자가 대기 중인 신청 취소
      if (!subscriptionId) {
        return NextResponse.json({ message: '구독ID가 필요합니다.' }, { status: 400 });
      }

      const subscription = await prisma.subscription.findFirst({
        where: { id: subscriptionId, userId, paymentStatus: 'pending' },
      });
      if (!subscription) {
        return NextResponse.json({ message: '취소할 수 없는 요청입니다.' }, { status: 404 });
      }

      await prisma.subscription.delete({ where: { id: subscriptionId } });

      return NextResponse.json({ message: '업그레이드 요청이 취소되었습니다.' });
    }

    if (action === 'cancel') {
      // 사용자가 활성 구독 취소 → FREE로 다운그레이드
      if (!subscriptionId) {
        return NextResponse.json({ message: '구독ID가 필요합니다.' }, { status: 400 });
      }

      const subscription = await prisma.subscription.findFirst({
        where: { id: subscriptionId, userId, paymentStatus: 'completed' },
        include: { user: { select: { name: true, email: true } } },
      });
      if (!subscription) {
        return NextResponse.json({ message: '취소할 수 없는 구독입니다.' }, { status: 404 });
      }

      // 구독 상태를 cancelled로 변경
      await prisma.subscription.update({
        where: { id: subscriptionId },
        data: { paymentStatus: 'cancelled', cancelledAt: new Date() },
      });

      // 사용자 플랜을 FREE로 다운그레이드
      await prisma.user.update({
        where: { id: userId },
        data: { plan: 'FREE' },
      });

      // 사용자에게 알림
      createNotification({
        userId,
        type: 'system',
        title: '🔄 구독이 해지되었습니다',
        message: `${subscription.plan === 'PRO' ? 'Pro' : 'Enterprise'} 플랜 구독이 해지되어 Free 플랜으로 전환되었습니다.`,
        link: '/pricing',
      }).catch(() => {});

      return NextResponse.json({
        message: '구독이 해지되고 Free 플랜으로 전환되었습니다.',
      });
    }

    return NextResponse.json({ message: '알 수 없는 액션입니다.' }, { status: 400 });
  } catch (error) {
    console.error('[Subscriptions PATCH Error]', error);
    return NextResponse.json({ message: '처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
