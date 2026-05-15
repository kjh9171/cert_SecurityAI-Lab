import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPayPalAccessToken, PAYPAL_BASE_URL } from '@/lib/paypal';
import { sendPaymentNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

// POST /api/payments/[id]/refund - 환불 처리
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { reason, amount: refundAmount } = body;

    const payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment) {
      return NextResponse.json({ error: '결제 정보를 찾을 수 없습니다' }, { status: 404 });
    }

    if (payment.status !== 'COMPLETED') {
      return NextResponse.json({ error: '완료된 결제만 환불 가능합니다' }, { status: 400 });
    }

    const accessToken = await getPayPalAccessToken();
    const refundPayload: any = {
      reason: reason || '고객 요청에 의한 환불',
    };

    // 부분 환불인 경우 금액 지정
    if (refundAmount && refundAmount < Number(payment.amount)) {
      refundPayload.amount = {
        currency_code: payment.currency || 'KRW',
        value: refundAmount.toString(),
      };
    }

    const refundResponse = await fetch(
      `${PAYPAL_BASE_URL}/v2/payments/captures/${payment.paypalPaymentId}/refund`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
          'PayPal-Request-Id': crypto.randomUUID(),
        },
        body: JSON.stringify(refundPayload),
      }
    );

    const refundData = await refundResponse.json();

    if (!refundResponse.ok) {
      throw new Error(`PayPal 환불 실패: ${JSON.stringify(refundData)}`);
    }

    // 결제 상태 업데이트
    // NOTE: Prisma PaymentStatus에 PARTIALLY_REFUNDED 없으므로 환불은 REFUNDED로 통일
    await prisma.payment.update({
      where: { id },
      data: {
        status: 'REFUNDED',
        receiptUrl: refundData.links?.find((l: any) => l.rel === 'self')?.href,
        updatedAt: new Date(),
      },
    });

    // 텔레그램 알림
    const user = await prisma.user.findUnique({ where: { id: payment.userId } });
    sendPaymentNotification(
      user?.email || '',
      `₩${refundAmount || payment.amount}`,
      payment.planType || 'FREE',
      'refunded'
    ).catch(err => console.error('텔레그램 알림 실패:', err));

return NextResponse.json({
       success: true,
       refundId: refundData.id,
       status: 'REFUNDED',
     });
  } catch (error) {
    console.error('환불 처리 오류:', error);
    return NextResponse.json({ error: '환불 처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

// GET /api/payments/stats - 결제 통계 (관리자용)
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'month';

    let dateFilter: any = {};
    const now = new Date();
    if (period === 'week') {
      dateFilter = { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
    } else if (period === 'month') {
      dateFilter = { gte: new Date(now.getFullYear(), now.getMonth() - 1, 1) };
    } else if (period === 'year') {
      dateFilter = { gte: new Date(now.getFullYear() - 1, 0, 1) };
    }

    const payments = await prisma.payment.findMany({
      where: { createdAt: dateFilter },
      orderBy: { createdAt: 'desc' },
    });

    const stats = {
      totalCount: payments.length,
      completed: payments.filter(p => p.status === 'COMPLETED').length,
      pending: payments.filter(p => p.status === 'PENDING').length,
      failed: payments.filter(p => p.status === 'FAILED').length,
      cancelled: payments.filter(p => p.status === 'CANCELLED').length,
      refunded: payments.filter(p => p.status === 'REFUNDED').length,
      totalRevenue: payments
        .filter(p => p.status === 'COMPLETED')
        .reduce((sum, p) => sum + Number(p.amount), 0),
      byPlan: {
        FREE: payments.filter(p => p.planType === 'FREE').length,
        STANDARD: payments.filter(p => p.planType === 'STANDARD').length,
        PREMIUM: payments.filter(p => p.planType === 'PREMIUM').length,
      },
      byMethod: {
        PAYPAL: payments.filter(p => p.method === 'PAYPAL').length,
        TRANSFER: payments.filter(p => p.method === 'TRANSFER').length,
      },
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('결제 통계 조회 오류:', error);
    return NextResponse.json({ error: '결제 통계 조회 실패' }, { status: 500 });
  }
}