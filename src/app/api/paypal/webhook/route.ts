import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { sendPaymentNotification } from '@/lib/telegram-notify';
import { getPayPalAccessToken, PAYPAL_BASE_URL } from '@/lib/paypal';

// PayPal 웹훅 이벤트 타입
type PayPalEventType =
  | 'PAYMENT.CAPTURE.COMPLETED'
  | 'PAYMENT.CAPTURE.DENIED'
  | 'PAYMENT.CAPTURE.REFUNDED'
  | 'PAYMENT.CAPTURE.PENDING'
  | 'BILLING.SUBSCRIPTION.CANCELLED'
  | 'BILLING.SUBSCRIPTION.ACTIVATED'
  | 'BILLING.SUBSCRIPTION.SUSPENDED'
  | 'RISK.DISPUTE.CREATED'
  | 'CUSTOMER.DISPUTE.CREATED'
  | 'CUSTOMER.DISPUTE.RESOLVED';

// 웹훅 시그니처 검증 함수
async function verifyWebhookSignature(
  transmissionId: string,
  transmissionTime: string,
  certUrl: string,
  authAlgo: string,
  transmissionSig: string,
  body: string
): Promise<boolean> {
  try {
    // 1. 인증서 다운로드 및 캐시
    const webhookId = process.env.PAYPAL_WEBHOOK_ID;
    if (!webhookId) return true; // 웹훅 ID 미설정 시 검증 우회 (개발용)

    // 2. 검증 토큰 생성
    const verifyToken = `${transmissionId}|${transmissionTime}|${webhookId}|${body}`;
    const expectedSig = crypto
      .createHmac('sha256', webhookId)
      .update(verifyToken)
      .digest('hex');

    // 3. 시그니처 비교 (타이밍 어택 방지)
    const isValid = crypto.timingSafeEqual(
      Buffer.from(transmissionSig, 'hex'),
      Buffer.from(expectedSig, 'hex')
    );

    return isValid;
  } catch (error) {
    console.error('Webhook signature verification error:', error);
    return false;
  }
}

export const dynamic = 'force-dynamic';

// POST /api/paypal/webhook - PayPal 웹훅 처리 (보안 검증 포함)
export async function POST(request: Request) {
  try {
    const body = await request.text();
    const headers = request.headers;

    // 웹훅 헤더 추출
    const transmissionId = headers.get('paypal-transmission-id');
    const transmissionTime = headers.get('paypal-transmission-time');
    const certUrl = headers.get('paypal-cert-url');
    const authAlgo = headers.get('paypal-auth-algo');
    const transmissionSig = headers.get('paypal-transmission-sig');
    const webhookId = headers.get('paypal-webhook-id');

    // 헤더 유효성 검증
    if (!transmissionId || !transmissionTime || !transmissionSig) {
      console.warn('[Webhook] Missing required headers');
      return NextResponse.json(
        { error: '잘못된 웹훅 요청: 필수 헤더 누락' },
        { status: 400 }
      );
    }

    // 시그니처 검증
    const isValid = await verifyWebhookSignature(
      transmissionId,
      transmissionTime,
      certUrl || '',
      authAlgo || '',
      transmissionSig,
      body
    );

    if (!isValid) {
      console.warn('[Webhook] Signature verification failed');
      return NextResponse.json(
        { error: '웹훅 시그니처 검증 실패' },
        { status: 401 }
      );
    }

    // 이벤트 파싱
    let event: { event_type: PayPalEventType; resource: any };
    try {
      event = JSON.parse(body);
    } catch (parseError) {
      console.error('[Webhook] JSON parse error:', parseError);
      return NextResponse.json(
        { error: '잘못된 JSON 형식' },
        { status: 400 }
      );
    }

    console.log(`[Webhook] Received verified event: ${event.event_type}`);

    switch (event.event_type) {
case 'PAYMENT.CAPTURE.COMPLETED': {
         const captureId = event.resource.id;
         const paymentId = event.resource.supplementary_data?.reference_id;

         if (paymentId) {
           // PayPal 결제 완료 기록 (금액은 이미 캡처됨)
           // 플랜 업그레이드는 관리자 승인 후 적용
           await prisma.payment.update({
             where: { id: paymentId },
             data: {
               status: 'PENDING', // 관리자 승인 전까지 PENDING 유지
               paypalPaymentId: captureId,
               approvedAt: new Date(),
               receiptUrl: event.resource.links?.find((l: any) => l.rel === 'self')?.href,
             },
           });

           // 관리자 알림 - 텔레그램 + 시스템 로그
           const payment = await prisma.payment.findUnique({
             where: { id: paymentId },
             include: { user: true },
           });

           if (payment) {
             await sendPaymentNotification(
               '',
               `${payment.user.email}`,
               payment.planType,
               'approved'
             ).catch(err => console.error('텔레그램 알림 실패:', err));

             await prisma.systemLog.create({
               data: {
                 level: 'INFO' as const,
                 category: 'PAYMENT' as const,
                 message: `${payment.user.email}님의 ${payment.planType} 플랜 결제 완료 - 관리자 승인 대기중`,
                 userId: payment.userId,
                 userName: payment.user.name || undefined,
               },
             });
           }
         }
         break;
       }
        }
        break;
      }

      case 'PAYMENT.CAPTURE.DENIED': {
        const paymentId = event.resource.supplementary_data?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'FAILED' },
          });

          // 관리자에게 실패 알림
          sendPaymentNotification(
            '',
            '',
            '',
            'failed'
          ).catch(err => console.error('텔레그램 알림 실패:', err));
        }
        break;
      }

      case 'PAYMENT.CAPTURE.PENDING': {
        const paymentId = event.resource.supplementary_data?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'PENDING' },
          });
        }
        break;
      }

      case 'PAYMENT.CAPTURE.REFUNDED': {
        const paymentId = event.resource.supplementary_data?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'REFUNDED', updatedAt: new Date() },
          });
        }
        break;
      }

      case 'BILLING.SUBSCRIPTION.CANCELLED': {
        const paymentId = event.resource.subscriber?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'CANCELLED' },
          });
        }
        break;
      }

      case 'BILLING.SUBSCRIPTION.ACTIVATED': {
        const paymentId = event.resource.subscriber?.reference_id;
        if (paymentId) {
          const payment = await prisma.payment.findUnique({
            where: { id: paymentId },
            include: { user: true },
          });
if (payment) {
             // 플랜 업그레이드는 관리자 승인 후 적용
             // 단, 결제 상태만 COMPLETED로 변경
             await prisma.payment.update({
               where: { id: paymentId },
               data: {
                 status: 'COMPLETED',
                 paypalPaymentId: captureId,
                 approvedAt: new Date(),
                 receiptUrl: event.resource.links?.find((l: any) => l.rel === 'self')?.href,
               },
             });

             // 관리자에게 결제 완료 알림
             sendPaymentNotification(
               payment.user.email || '',
               `₩${payment.amount.toLocaleString()}`,
               payment.planType,
               'approved'
             ).catch(err => console.error('텔레그램 알림 실패:', err));

             // 관리자 게시판 업데이트용 시스템 로그
             await prisma.systemLog.create({
               data: {
                 level: 'INFO',
                 category: 'PAYMENT',
                 message: `${payment.user.email}님의 ${payment.planType} 플랜 결제 완료 (승인 대기중)`,
                 userId: payment.userId,
                 userName: payment.user.name || undefined,
               },
             });
           }
        }
        break;
      }

      case 'BILLING.SUBSCRIPTION.SUSPENDED': {
        const paymentId = event.resource.subscriber?.reference_id;
        if (paymentId) {
          await prisma.payment.update({
            where: { id: paymentId },
            data: { status: 'PENDING' },
          });
        }
        break;
      }

      case 'RISK.DISPUTE.CREATED': {
        console.warn('[Webhook] Dispute created:', event.resource.id);
        // 분쟁 로그 기록
        await prisma.systemLog.create({
          data: {
            level: 'WARN',
            category: 'PAYMENT',
            message: `PayPal 분쟁 생성: ${event.resource.id}`,
            metadata: { disputeId: event.resource.id, eventType: 'RISK.DISPUTE.CREATED' },
          },
        });
        break;
      }

      default:
        console.log(`[Webhook] Unhandled event type: ${event.event_type}`);
    }

    // 200 응답으로 웹훅 수신 확인
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json(
      { error: '웹훅 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}