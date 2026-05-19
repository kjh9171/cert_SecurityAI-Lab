import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 });
    }

    const payments = await prisma.payment.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const mapped = payments.map(p => ({
      id: p.id,
      amount: Number(p.amount),
      currency: p.currency,
      planType: p.planType,
      method: p.method,
      status: p.status,
      transactionId: p.transactionId,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    }));

    return NextResponse.json({ payments: mapped });
  } catch (error) {
    console.error('Failed to fetch payments:', error);
    return NextResponse.json({ error: '조회 실패' }, { status: 500 });
  }
}
