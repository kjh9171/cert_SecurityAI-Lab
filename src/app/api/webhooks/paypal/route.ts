import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';

/**
 * PayPal Webhook handler
 * Handles PAYMENT.SALE.COMPLETED, BILLING.SUBSCRIPTION.CANCELLED, PAYMENT.SALE.REFUNDED
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const eventType = body.event_type;
    const resource = body.resource;

    console.log('[PayPal Webhook] Received event:', eventType);

    // Verify webhook signature (simplified - in production use PayPal SDK verification)
    const paypalMode = process.env.PAYPAL_MODE || 'live';
    const webhookId = process.env.PAYPAL_WEBHOOK_ID;

    // In production, verify PayPal-Signature header here
    // For now, log and process

    switch (eventType) {
      case 'PAYMENT.SALE.COMPLETED': {
        const customId = resource.custom_id || '';
        const parts = customId.split(':');
        const userId = parts[0];
        const plan = parts[1] || 'pro';
        const paymentId = resource.id;
        const amount = parseFloat(resource.amount?.total || '0');

        if (!userId) {
          console.warn('[PayPal] No userId in custom_id');
          return NextResponse.json({ received: true });
        }

        // Create subscription record
        await prisma.subscription.create({
          data: {
            userId,
            plan: plan === 'enterprise' ? 'ENTERPRISE' : 'PRO',
            paymentId,
            paymentStatus: 'active',
            amount,
            currency: resource.amount?.currency || 'USD',
            startedAt: new Date(),
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          },
        });

         // Update user plan
         const newPlan = plan === 'enterprise' ? 'ENTERPRISE' : 'PRO';
          await prisma.user.update({
            where: { id: userId },
            data: { plan: newPlan },
          });

        // Send notification
        await createNotification({
          userId,
          type: 'payment_success',
          title: '🎉 결제 완료',
          message: `${plan === 'enterprise' ? 'Enterprise' : 'Pro'} 플랜 결제가 완료되었습니다. 모든 프리미엄 기능을 이용하세요.`,
          link: '/dashboard',
        });

        console.log(`[PayPal] User ${userId} upgraded to ${newPlan}`);
        break;
      }

      case 'BILLING.SUBSCRIPTION.CANCELLED': {
        const subscriptionId = resource.id;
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
            link: '/dashboard/billing',
          });
        }
        break;
      }

      case 'PAYMENT.SALE.REFUNDED': {
        const refundPaymentId = resource.id;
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
        console.log('[PayPal] Unhandled event type:', eventType);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[PayPal Webhook Error]', error);
    return NextResponse.json({ received: true }, { status: 200 }); // Always return 200 to acknowledge
  }
}
