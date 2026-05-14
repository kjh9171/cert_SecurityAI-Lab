import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendPaymentNotification } from '@/lib/telegram-notify';

export const dynamic = 'force-dynamic';

// POST /api/payments/transfer - 계좌이체 결제 신청
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
    }

    const userId = session.user.id as string;
    const body = await request.json();
    const { planType, amount } = body;

    if (!planType || !amount) {
      return NextResponse.json(
        { error: '플랜 타입과 금액은 필수입니다.' },
        { status: 400 }
      );
    }

    // 거래 ID 생성 (은행 고유 번호 형식)
    const transactionId = `TRF-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // 결제 레코드 생성
    const payment = await prisma.payment.create({
      data: {
        userId,
        amount: parseFloat(amount),
        currency: 'KRW',
        planType,
        method: 'TRANSFER',
        status: 'PENDING',
        transactionId,
      },
    });

    // 사용자 플랜 즉시 업데이트 (계좌이체는 승인 후 플랜 적용)
    // 관리자 승인 후 최종 플랜 변경을 위해 여기서는 요청 상태만 유지

    // 텔레그램 알림 발송 (비동기)
    sendPaymentNotification(
      session.user.email || '',
      `₩${amount}`,
      planType,
      'pending'
    ).catch(err => console.error('텔레그램 알림 실패:', err));

    return NextResponse.json({
      success: true,
      message: '계좌이체 결제 신청이 완료되었습니다.',
      paymentId: payment.id,
      transactionId,
      bankInfo: {
        bank: '카카오뱅크',
        accountNumber: '3333-01-0731396',
        accountHolder: '김종환',
        amount: parseFloat(amount),
      },
    });
  } catch (error) {
    console.error('계좌이체 결제 생성 오류:', error);
    return NextResponse.json(
      { error: '계좌이체 결제 신청 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}