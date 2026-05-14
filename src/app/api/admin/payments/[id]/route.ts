import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendPaymentNotification } from '@/lib/telegram-notify';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; action: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.role || (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: '권한 없음' }, { status: 403 });
    }

    const { id, action } = await params;
    const { searchParams } = new URL(request.url);
    const actionType = searchParams.get('action') || action;

    const payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment) {
      return NextResponse.json({ error: '결제 정보를 찾을 수 없습니다' }, { status: 404 });
    }

    const user = await prisma.user.findUnique({ where: { id: payment.userId } });

    if (actionType === 'approve') {
      // 플랜 업그레이드 적용 및 결제 완료 처리
      await prisma.$transaction([
        prisma.user.update({
          where: { id: payment.userId },
          data: { planType: payment.planType as any },
        }),
        prisma.payment.update({
          where: { id },
          data: {
            status: 'COMPLETED',
            approvedAt: new Date(),
          },
        }),
      ]);

      // 사용자에게 승인 알림
      if (user) {
        await sendPaymentNotification(
          user.email || '',
          `₩${payment.amount.toLocaleString()}`,
          payment.planType || payment.plan as string,
          'approved'
        ).catch(err => console.error('사용자 승인 알림 실패:', err));
      }

      // 관리자 승인 완료 시스템 로그
      await prisma.systemLog.create({
        data: {
          level: 'INFO' as const,
          category: 'PAYMENT' as const,
          message: `${user?.email || '알 수 없는 사용자'}님의 ${payment.planType} 플랜 승인 완료`,
          userId: payment.userId,
          userName: user?.name || undefined,
        },
      });
    } else {
      // 거절
      await prisma.payment.update({
        where: { id },
        data: { status: 'REJECTED' },
      });

      if (user) {
        await sendPaymentNotification(
          user.email || '',
          `₩${payment.amount.toLocaleString()}`,
          payment.planType || payment.plan as string,
          'rejected'
        ).catch(err => console.error('사용자 거절 알림 실패:', err));
      }
    }

    return NextResponse.json({
      success: true,
      payment: {
        id: payment.id,
        status: actionType === 'approve' ? 'COMPLETED' : 'REJECTED',
      },
    });
  } catch (error) {
    console.error('Payment action failed:', error);
    return NextResponse.json({ error: '작업 실패' }, { status: 500 });
  }
}