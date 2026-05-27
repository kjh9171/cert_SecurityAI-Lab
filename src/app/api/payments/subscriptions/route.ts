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

// ============================================================
// PayPal 결제 링크 매핑 (플랜별 고정 링크)
// ============================================================
const PAYPAL_LINKS: Record<string, string> = {
  PRO: 'https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN',
  ENTERPRISE: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2',
};

// ============================================================
// 플랜별 월 가격 (USD)
// ============================================================
const PLAN_PRICES: Record<string, number> = {
  PRO: 69,
  ENTERPRISE: 499,
};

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

    const amount = PLAN_PRICES[plan];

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

    // ============================================================
    // PayPal 결제 URL과 함께 응답 반환
    // 프론트엔드에서 이 URL로 새 탭을 열어 결제 진행
    // ============================================================
    return NextResponse.json({
      subscription,
      paypalUrl: PAYPAL_LINKS[plan],
      message: '플랜 업그레이드가 신청되었습니다. 결제 후 관리자 승인이 필요합니다.',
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
