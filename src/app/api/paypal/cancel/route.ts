import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (token) {
      await prisma.payment.updateMany({
        where: { paypalOrderId: token, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
        data: { status: 'CANCELLED' },
      });
    }
  } catch (error) {
    console.error('PayPal cancel 처리 오류:', error);
  }

  return NextResponse.redirect(new URL('/billing?status=cancelled', request.url));
}
