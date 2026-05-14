import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// PayPal 결제 취소 페이지 (/payment/cancel)
// 사용자가 PayPal 결제 중 취소를 누르면 리다이렉트됨
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (token) {
      // 해당 결제 레코드를 CANCELLED로 업데이트
      await prisma.payment.updateMany({
        where: { paypalOrderId: token, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
        data: { status: 'CANCELLED' },
      });
    }
  } catch (error) {
    console.error('PayPal cancel 처리 오류:', error);
  }

  // 사용자에게 결제 취소 안내
  return NextResponse.redirect(new URL('/dashboard/billing?status=cancelled', request.url));
}