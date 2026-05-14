import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/paypal/cancel - PayPal 결제 취소 리턴
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    // 결제 레코드 상태를 CANCELLED로 업데이트
    if (token) {
      await prisma.payment.updateMany({
        where: { paypalOrderId: token, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      });
    }

    return NextResponse.redirect(new URL('/billing?cancelled=true', request.url));
  } catch (error) {
    console.error('PayPal cancel error:', error);
    return NextResponse.redirect(new URL('/billing?error=unknown', request.url));
  }
}