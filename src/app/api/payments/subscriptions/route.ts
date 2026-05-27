import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendPaymentAlert } from '@/lib/telegram';
import { createNotification } from '@/lib/notifications';

/**
 * POST /api/payments/subscriptions
 * Initiate a plan upgrade request.
 * Creates a Subscription with paymentStatus='pending'.
 * Returns the PayPal checkout URL for the requested plan.
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { plan } = await req.json();
    if (!plan || !['PRO', 'ENTERPRISE'].includes(plan)) {
      return NextResponse.json({ message: '유효하지 않은 플랜입니다.' }, { status: 400 });
    }

    const userId = session.user.id;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ message: '사용자를 찾을 수 없습니다.' }, { status: 404 });
    }

    // Check if user already has a pending subscription for this plan
    const existingPending = await prisma.subscription.findFirst({
      where: {
        userId,
        plan,
        paymentStatus: 'pending',
      },
    });
    if (existingPending) {
      return NextResponse.json({
        message: '이미 승인 대기 중인 신청이 있습니다.',
        subscription: existingPending,
      });
    }

    // Check if user already has this plan active
    if (user.plan === plan) {
      return NextResponse.json({ message: '이미 해당 플랜을 사용 중입니다.' }, { status: 400 });
    }

    // Determine price
    const prices: Record<string, number> = { PRO: 69, ENTERPRISE: 499 };
    const amount = prices[plan];
    const paypalLinks: Record<string, string> = {
      PRO: 'https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN',
      ENTERPRISE: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2',
    };

    // Create subscription record
    const subscription = await prisma.subscription.create({
      data: {
        userId,
        plan,
        paymentStatus: 'pending',
        amount,
        currency: 'USD',
      },
    });

    // Notify user
    await createNotification({
      userId,
      type: 'payment_success',
      title: '📋 플랜 업그레이드 신청',
      message: `${plan === 'PRO' ? 'Pro' : 'Enterprise'} 플랜 업그레이드가 신청되었습니다. 결제 후 관리자 승인을 기다려주세요.`,
      link: '/pricing',
    });

    // Send Telegram alert to admin
    await sendPaymentAlert({
      action: 'requested',
      user: { name: user.name, email: user.email },
      plan,
      amount,
    });

    // Create in-app notification for all admin users
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
    for (const admin of admins) {
      await createNotification({
        userId: admin.id,
        type: 'payment_success',
        title: '💳 플랜 업그레이드 요청',
        message: `${user.name || user.email}님이 ${plan === 'PRO' ? 'Pro' : 'Enterprise'} 플랜 업그레이드를 요청했습니다.`,
        link: '/admin',
      });
    }

    return NextResponse.json({
      subscription,
      paypalUrl: paypalLinks[plan],
      message: '플랜 업그레이드가 신청되었습니다. 결제 후 관리자 승인이 필요합니다.',
    });
  } catch (error) {
    console.error('[Subscription Create Error]', error);
    return NextResponse.json({ message: '신청 처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

/**
 * GET /api/payments/subscriptions
 * Get current user's subscriptions.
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
