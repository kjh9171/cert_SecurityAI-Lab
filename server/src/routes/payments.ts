import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';
import { createPayPalOrder, capturePayPalOrder, verifyCapture } from '../lib/paypal.js';
import { getKrwPerUsd } from '../lib/exchange-rate.js';
import { PLAN_PRICES_USD, PAYPAL_LINKS } from '../lib/pricing.js';
import { createNotification, notifyAdminUpgradeRequest } from '../lib/notifications.js';
import { sendPaymentAlert } from '../lib/telegram.js';
import { getPaymentMethods } from '../lib/bank-transfer.js'; // 활성 결제 수단

const payments = new Hono();

payments.use('*', requireSession);
payments.on('POST', '/*', async (c, next) => { // PayPal 결제 생성·확정 경로의 사용 여부 확인
  if (!getPaymentMethods().includes('paypal')) return c.json({ message: '현재는 계좌이체 결제만 지원합니다.' }, 403); // PAYMENT_METHODS에 paypal을 추가하면 다시 열린다
  await next(); // 활성화된 경우 진행
}); // 검사 끝

/**
 * POST /api/payments/subscriptions/confirm
 * 사용자가 PayPal 결제 후 거래ID(트랜잭션 ID)를 제출하거나, Orders v2 orderId를
 * 보유한 pending 구독을 자동 캡처/검증하여 활성화한다.
 *
 * Body: { subscriptionId?, paymentId? }
 *   - paymentId가 있으면 PayPal API로 검증 후 활성화
 *   - 없으면 subscription.paymentId (orderId) 를 사용 (Orders v2 자동 흐름)
 */
payments.post('/subscriptions/confirm', async (c) => {
  const user = c.get('user');

  try {
    const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
    const userId = user.id;

    const subscription = body.subscriptionId
      ? await prisma.subscription.findFirst({
          where: { id: body.subscriptionId as string, userId },
        })
      : await prisma.subscription.findFirst({
          where: { userId, paymentStatus: 'pending' },
          orderBy: { createdAt: 'desc' },
        });

    if (!subscription) {
      return c.json({ message: '확인할 수 있는 대기 중인 구독 요청이 없습니다.' }, 404);
    }
    if (subscription.paymentStatus !== 'pending') {
      return c.json({ message: '이미 처리된 구독입니다.', subscription }, 200);
    }

    const transactionId = (typeof body.paymentId === 'string' ? body.paymentId.trim() : '') || subscription.paymentId || '';
    if (!transactionId) {
      return c.json({
        message: '결제 거래ID가 없습니다. PayPal에서 결제 후 발급된 거래ID를 입력해주세요.',
        code: 'MISSING_PAYMENT_ID',
      }, 400);
    }

    const result = await verifyCapture(transactionId);
    if (!result.verified) {
      return c.json({
        message: result.reason === 'NOT_FOUND'
          ? 'PayPal에서 해당 거래를 찾을 수 없습니다. 거래ID를 다시 확인해주세요.'
          : result.reason === 'NOT_COMPLETED'
            ? '결제가 아직 완료되지 않았습니다. PayPal 결제를 먼저 완료해주세요.'
            : '결제 검증에 실패했습니다. 잠시 후 다시 시도하거나 관리자에게 문의해주세요.',
        reason: result.reason,
        code: 'PAYMENT_NOT_VERIFIED',
      }, 422);
    }

    const plan = subscription.plan as 'PRO' | 'ENTERPRISE';
    const expectedUsd = PLAN_PRICES_USD[plan];
    if (result.currency === 'USD' && expectedUsd > 0 && result.amount < expectedUsd * 0.99) {
      return c.json({
        message: `결제 금액이 요금제 가격($${expectedUsd})보다 적습니다. 부분 결제는 활성화할 수 없습니다.`,
        reason: 'AMOUNT_MISMATCH',
        code: 'AMOUNT_MISMATCH',
      }, 422);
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

    return c.json({
      ok: true,
      plan,
      message: '결제가 확인되어 플랜이 활성화되었습니다.',
    });
  } catch (error) {
    console.error('[Subscriptions Confirm Error]', error);
    return c.json({ message: '결제 확인 중 오류가 발생했습니다.' }, 500);
  }
});

/**
 * GET /api/payments/subscriptions
 * 현재 사용자의 구독 내역 조회
 */
payments.get('/subscriptions', async (c) => {
  const user = c.get('user');

  try {
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return c.json({ subscriptions });
  } catch (error) {
    console.error('[Subscriptions GET Error]', error);
    return c.json({ subscriptions: [] });
  }
});

/**
 * POST /api/payments/subscriptions
 * 플랜 업그레이드 신청 처리
 * 1. 구독 레코드 생성 (paymentStatus='pending')
 * 2. PayPal 결제 링크 반환 (프론트에서 새 탭 오픈)
 * 3. 백그라운드에서 관리자 알림 전송 (비동기, 응답 블로킹 없음)
 */
payments.post('/subscriptions', async (c) => {
  const sessionUser = c.get('user');

  try {
    const { plan } = await c.req.json();
    if (!plan || !['PRO', 'ENTERPRISE'].includes(plan)) {
      return c.json({ message: '유효하지 않은 플랜입니다.' }, 400);
    }

    const userId = sessionUser.id;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return c.json({ message: '사용자를 찾을 수 없습니다.' }, 404);
    }

    // 중복 신청 체크: 같은 플랜의 대기 중인 신청이 있는지 확인
    const existingPending = await prisma.subscription.findFirst({
      where: { userId, plan, paymentStatus: 'pending' },
    });
    if (existingPending) {
      return c.json({
        message: '이미 승인 대기 중인 신청이 있습니다.',
        subscription: existingPending,
      });
    }

    // 이미 해당 플랜 사용 중인지 확인
    if (user.plan === plan) {
      return c.json({ message: '이미 해당 플랜을 사용 중입니다.' }, 400);
    }

    const amount = PLAN_PRICES_USD[plan as 'PRO' | 'ENTERPRISE'] ?? 0;

    // 구독 레코드 생성 (초기 상태: pending)
    const subscription = await prisma.subscription.create({
      data: {
        userId,
        plan,
        paymentStatus: 'pending',
        amount,
        currency: 'USD',
      },
    });

    // 알림 전송 (비동기 — 응답을 블로킹하지 않음)
    const notificationTasks = [
      createNotification({
        userId,
        type: 'payment_success',
        title: '📋 플랜 업그레이드 신청',
        message: `${plan === 'PRO' ? 'Pro' : 'Enterprise'} 플랜 업그레이드가 신청되었습니다. 결제 후 관리자 승인을 기다려주세요.`,
        link: '/pricing',
      }),
      sendPaymentAlert({
        action: 'requested',
        user: { name: user.name, email: user.email },
        plan,
        amount,
      }),
      notifyAdminUpgradeRequest(
        user.name || '익명',
        user.email || '이메일 없음',
        plan
      ),
    ];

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
        const baseUrl = process.env.CLIENT_URL || process.env.NEXTAUTH_URL || new URL(c.req.url).origin;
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

    return c.json({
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
    return c.json({ message: '신청 처리 중 오류가 발생했습니다.' }, 500);
  }
});

/**
 * PATCH /api/payments/subscriptions
 * 사용자가 결제 확인(Payment Proof) 제출 또는 신청 취소
 */
payments.patch('/subscriptions', async (c) => {
  const sessionUser = c.get('user');

  try {
    const { action, subscriptionId, paymentId } = await c.req.json();
    const userId = sessionUser.id;

    if (action === 'submitPaymentId') {
      // 사용자가 PayPal 결제 후 거래ID 제출
      if (!subscriptionId || !paymentId) {
        return c.json({ message: '구독ID와 결제ID가 필요합니다.' }, 400);
      }

      const subscription = await prisma.subscription.findFirst({
        where: { id: subscriptionId, userId, paymentStatus: 'pending' },
      });
      if (!subscription) {
        return c.json({ message: '처리할 수 없는 구독 요청입니다.' }, 404);
      }

      const updated = await prisma.subscription.update({
        where: { id: subscriptionId },
        data: { paymentId },
      });

      // 관리자에게 결제 확인 알림
      const applicant = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
      const planLabel = subscription.plan === 'PRO' ? 'Pro' : 'Enterprise';
      const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
      for (const admin of admins) {
        createNotification({
          userId: admin.id,
          type: 'payment_complete_admin',
          title: '💳 결제 확인 요청',
          message: `${applicant?.name || '회원'}(${applicant?.email || ''})님이 ${planLabel} 플랜 결제를 완료하고 승인을 요청했습니다. (거래ID: ${paymentId})`,
          link: '/admin/payments',
          priority: 'high',
          role: 'ADMIN',
        }).catch(() => {});
      }

      return c.json({
        subscription: updated,
        message: '결제 정보가 제출되었습니다. 관리자 승인을 기다려주세요.',
      });
    }

    if (action === 'cancelRequest') {
      // 사용자가 대기 중인 신청 취소
      if (!subscriptionId) {
        return c.json({ message: '구독ID가 필요합니다.' }, 400);
      }

      const subscription = await prisma.subscription.findFirst({
        where: { id: subscriptionId, userId, paymentStatus: 'pending' },
      });
      if (!subscription) {
        return c.json({ message: '취소할 수 없는 요청입니다.' }, 404);
      }

      await prisma.subscription.delete({ where: { id: subscriptionId } });

      return c.json({ message: '업그레이드 요청이 취소되었습니다.' });
    }

    if (action === 'cancel') {
      // 사용자가 활성 구독 취소 → FREE로 다운그레이드
      if (!subscriptionId) {
        return c.json({ message: '구독ID가 필요합니다.' }, 400);
      }

      const subscription = await prisma.subscription.findFirst({
        where: { id: subscriptionId, userId, paymentStatus: 'completed' },
        include: { user: { select: { name: true, email: true } } },
      });
      if (!subscription) {
        return c.json({ message: '취소할 수 없는 구독입니다.' }, 404);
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

      return c.json({
        message: '구독이 해지되고 Free 플랜으로 전환되었습니다.',
      });
    }

    return c.json({ message: '알 수 없는 액션입니다.' }, 400);
  } catch (error) {
    console.error('[Subscriptions PATCH Error]', error);
    return c.json({ message: '처리 중 오류가 발생했습니다.' }, 500);
  }
});

/**
 * POST /api/payments/paypal/create-order
 * 기존 pending 구독에 대해 PayPal Orders v2 주문을 생성하고 승인 URL을 반환한다.
 * (custom_id에 subscriptionId를 포함하여 웹훅/캡처 매칭 정확도 향상)
 */
payments.post('/paypal/create-order', async (c) => {
  const user = c.get('user');

  try {
    const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
    const subscriptionId = typeof body.subscriptionId === 'string' ? body.subscriptionId : '';

    const subscription = subscriptionId
      ? await prisma.subscription.findFirst({
          where: { id: subscriptionId, userId: user.id, paymentStatus: 'pending' },
        })
      : await prisma.subscription.findFirst({
          where: { userId: user.id, paymentStatus: 'pending' },
          orderBy: { createdAt: 'desc' },
        });

    if (!subscription) {
      return c.json({ message: '대기 중인 구독 요청이 없습니다.' }, 404);
    }

    const plan = subscription.plan as 'PRO' | 'ENTERPRISE';
    const amount = subscription.amount ?? PLAN_PRICES_USD[plan] ?? 0;
    if (amount <= 0) {
      return c.json({ message: '해당 플랜은 온라인 결제 대상이 아닙니다. 관리자/영업팀에 문의해주세요.' }, 400);
    }

    const baseUrl = process.env.CLIENT_URL || process.env.NEXTAUTH_URL || new URL(c.req.url).origin;
    const order = await createPayPalOrder({
      userId: user.id,
      plan,
      amountUsd: amount,
      subscriptionId: subscription.id,
      returnUrl: `${baseUrl}/pricing?payment=success&subscriptionId=${subscription.id}`,
      cancelUrl: `${baseUrl}/pricing?payment=cancelled`,
    });

    if (!order.ok) {
      return c.json({ message: 'PayPal 주문 생성에 실패했습니다. 잠시 후 다시 시도해주세요.', reason: order.reason }, 502);
    }

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { paymentId: order.orderId },
    });

    return c.json({ ok: true, orderId: order.orderId, approveUrl: order.approveUrl, subscriptionId: subscription.id, paymentMode: 'order' });
  } catch (error) {
    console.error('[PayPal Create Order Route Error]', error);
    return c.json({ message: '주문 생성 중 오류가 발생했습니다.' }, 500);
  }
});

/**
 * POST /api/payments/paypal/capture
 * PayPal Orders v2: 사용자가 승인한 주문을 캡처하고(결제 확정) 구독을 활성화한다.
 * - 인증된 사용자 본인의 주문/구독만 처리
 * - 웹훅이 먼저 처리한 경우에도 idempotent 하게 성공 응답
 */
payments.post('/paypal/capture', async (c) => {
  const user = c.get('user');

  try {
    const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
    if (!orderId) {
      return c.json({ message: 'orderId가 필요합니다.' }, 400);
    }

    // 이 주문 ID가 현재 사용자의 pending 구독에 연결되어 있는지 확인(선제 검증)
    const ownedPending = await prisma.subscription.findFirst({
      where: { userId: user.id, paymentStatus: 'pending', paymentId: orderId },
      select: { id: true, plan: true },
    });

    // 이미 캡처/완료된 거래인지(웹훅 선처리 등) 확인
    const capture = await capturePayPalOrder(orderId);
    if (!capture.ok) {
      // 웹훅이 이미 처리했을 가능성: 사용자 플랜/구독 상태 재확인
      const foundUser = await prisma.user.findUnique({ where: { id: user.id }, select: { plan: true } });
      if (foundUser && foundUser.plan !== 'FREE') {
        return c.json({
          ok: true,
          completed: true,
          message: '결제가 이미 처리되었습니다.',
          plan: foundUser.plan,
        });
      }
      const reasonMsg =
        capture.reason === 'NOT_COMPLETED'
          ? '결제가 아직 완료되지 않았습니다. PayPal 승인 상태를 확인해주세요.'
          : '결제 캡처에 실패했습니다. 잠시 후 다시 시도하거나 관리자에게 문의해주세요.';
      return c.json({ message: reasonMsg, reason: capture.reason }, 422);
    }

    // 캡처 결과 금액·통화 sanity check
    if (capture.amount <= 0 || capture.amount > 100_000 || capture.currency.toUpperCase() !== 'USD') {
      console.warn('[PayPal Capture] 캡처 금액 sanity 실패, 무시:', { amount: capture.amount, currency: capture.currency });
      return c.json({ message: '결제 금액/통화 정보가 올바르지 않습니다.', reason: 'AMOUNT_INVALID' }, 422);
    }

    const parts = String(capture.customId || '').split(':');
    const customUserId = parts[0] || '';
    const planRaw = (parts[1] || '').toLowerCase();
    const hintedSubId = parts[2] || '';
    const newPlan = planRaw === 'enterprise' ? 'ENTERPRISE' : planRaw === 'pro' ? 'PRO' : null;

    // custom_id가 본인과 일치하는지 확인 (불일치 시 활성화 거부)
    if (customUserId && customUserId !== user.id) {
      console.warn('[PayPal Capture] custom_id user mismatch', { orderId, customUserId, sessionUser: user.id });
      return c.json({ message: '결제 정보가 현재 계정과 일치하지 않습니다.' }, 403);
    }

    // idempotency: 동일 캡처 ID로 이미 완료된 구독이 있으면 성공 반환
    const existingByCapture = capture.captureId
      ? await prisma.subscription.findFirst({ where: { paymentId: capture.captureId }, select: { id: true, plan: true } })
      : null;
    if (existingByCapture) {
      return c.json({ ok: true, completed: true, plan: existingByCapture.plan, message: '결제가 이미 처리되었습니다.' });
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
        where: { id: hintedSubId, userId: user.id, plan, paymentStatus: 'pending' },
        select: { id: true },
      });
    }
    if (!target && ownedPending) {
      target = { id: ownedPending.id };
    }
    if (!target) {
      target = await prisma.subscription.findFirst({
        where: { userId: user.id, plan, paymentStatus: 'pending' },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
    }

    if (target) {
      await prisma.subscription.update({ where: { id: target.id }, data: subData });
    } else {
      await prisma.subscription.create({
        data: { userId: user.id, plan, ...subData },
      });
    }

    await prisma.user.update({ where: { id: user.id }, data: { plan: plan as 'FREE' | 'PRO' | 'ENTERPRISE' } });

    await createNotification({
      userId: user.id,
      type: 'payment_success',
      title: '🎉 결제 완료',
      message: `${plan === 'ENTERPRISE' ? 'Enterprise' : 'Pro'} 플랜 결제가 완료되었습니다. 모든 프리미엄 기능을 이용하세요.`,
      link: '/dashboard',
    }).catch(() => {});

    return c.json({ ok: true, completed: true, plan, captureId: capture.captureId });
  } catch (error) {
    console.error('[PayPal Capture Route Error]', error);
    return c.json({ message: '결제 처리 중 오류가 발생했습니다.' }, 500);
  }
});

export default payments;
