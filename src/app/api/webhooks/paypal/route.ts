import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createNotification } from '@/lib/notifications';

/**
 * Get PayPal API access token using Client ID + Secret
 */
async function getPayPalAccessToken(): Promise<string | null> {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const baseUrl = process.env.PAYPAL_MODE === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';

  try {
    const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    const data = await res.json();
    return data.access_token || null;
  } catch (err) {
    console.error('[PayPal] Failed to get access token:', err);
    return null;
  }
}

/**
 * Verify PayPal webhook signature using PayPal REST API.
 * Returns true if verified, false otherwise.
 */
async function verifyWebhookSignature(
  req: Request,
  bodyText: string
): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) {
    console.warn('[PayPal] PAYPAL_WEBHOOK_ID not configured — skipping signature verification');
    return true; // Allow unverified when not configured (dev mode)
  }

  const authAlgo = req.headers.get('paypal-auth-algo');
  const certUrl = req.headers.get('paypal-cert-url');
  const transmissionId = req.headers.get('paypal-transmission-id');
  const transmissionSig = req.headers.get('paypal-transmission-sig');
  const transmissionTime = req.headers.get('paypal-transmission-time');

  if (!authAlgo || !certUrl || !transmissionId || !transmissionSig || !transmissionTime) {
    console.warn('[PayPal] Missing webhook signature headers');
    return false;
  }

  const accessToken = await getPayPalAccessToken();
  if (!accessToken) {
    console.warn('[PayPal] Cannot verify webhook — no access token');
    return false;
  }

  const baseUrl = process.env.PAYPAL_MODE === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';

  try {
    const res = await fetch(`${baseUrl}/v1/notifications/verify-webhook-signature`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        auth_algo: authAlgo,
        cert_url: certUrl,
        transmission_id: transmissionId,
        transmission_sig: transmissionSig,
        transmission_time: transmissionTime,
        webhook_id: webhookId,
        webhook_event: JSON.parse(bodyText),
      }),
    });

    const result = await res.json();
    const verified = result.verification_status === 'SUCCESS';

    if (!verified) {
      console.warn('[PayPal] Webhook signature verification failed:', result.verification_status);
    }

    return verified;
  } catch (err) {
    console.error('[PayPal] Webhook signature verification error:', err);
    return false;
  }
}

/**
 * PayPal Webhook handler
 * Handles PAYMENT.SALE.COMPLETED, BILLING.SUBSCRIPTION.CANCELLED, PAYMENT.SALE.REFUNDED
 */
export async function POST(req: Request) {
  // Read body text first (needed for signature verification before JSON parse)
  const bodyText = await req.text();
  let body: any;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const eventType = body.event_type;
  const resource = body.resource;

  // Verify webhook signature
  const verified = await verifyWebhookSignature(req, bodyText);
  if (!verified) {
    console.error('[PayPal] Webhook rejected — signature verification failed');
    return NextResponse.json({ error: 'Verification failed' }, { status: 401 });
  }

  try {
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

        // Check for duplicate payment
        const existingSub = await prisma.subscription.findFirst({
          where: { paymentId },
        });
        if (existingSub) {
          console.log('[PayPal] Duplicate payment event ignored:', paymentId);
          return NextResponse.json({ received: true });
        }

        // Get exchange rate for KRW display (한국은행 고시 기준)
        const exchangeRate = 1380; // Default: 1 USD = 1,380 KRW
        const exchangeRateDate = new Date();

        // Create subscription record
        await prisma.subscription.create({
          data: {
            userId,
            plan: plan === 'enterprise' ? 'ENTERPRISE' : 'PRO',
            paymentId,
            paymentStatus: 'active',
            amount,
            currency: resource.amount?.currency || 'USD',
            exchangeRate,
            exchangeRateDate,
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
        console.warn('[PayPal] Unhandled event type:', eventType);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[PayPal Webhook Error]', error);
    return NextResponse.json({ received: true }, { status: 200 });
  }
}
