import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const payments = await prisma.payment.findMany({
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });

    const formattedPayments = payments.map(p => ({
      id: p.id,
      userId: p.userId,
      userName: p.user.name || 'Unknown',
      userEmail: p.user.email,
      planType: p.planType,
      amount: p.amount,
      method: p.method,
      status: p.status,
      createdAt: p.createdAt.toISOString(),
      approvedAt: p.approvedAt?.toISOString() || null,
      transactionId: p.transactionId,
    }));

    return NextResponse.json(formattedPayments);
  } catch (error) {
    console.error('Failed to fetch payments:', error);
    return NextResponse.json({ error: '결제 조회 실패' }, { status: 500 });
  }
}