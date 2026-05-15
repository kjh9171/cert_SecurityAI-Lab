// ============================================================
// 결제 사전검증 API - 로그인/구독 상태 확인 후 결제 생성
// 기능: 로그인 검증, 플랜 업그레이드 가능 여부 확인, PayPal 결제 주문 생성
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getPayPalAccessToken, PAYPAL_BASE_URL } from '@/lib/paypal'
import { sendPaymentNotification } from '@/lib/telegram-notify'
import crypto from 'crypto'

export const dynamic = 'force-dynamic'

const PLAN_AMOUNTS = {
  STANDARD: 69,
  PREMIUM: 499,
}

const PLAN_ORDER: Record<string, number> = {
  FREE: 0,
  STANDARD: 1,
  PREMIUM: 2,
}

export async function POST(request: NextRequest) {
  try {
    // 1. 인증 확인
    const session = await auth()
    if (!session || !session.user) {
      return NextResponse.json(
        { error: '로그인이 필요합니다.' },
        { status: 401 }
      )
    }

    const userId = session.user.id as string
    const body = await request.json()
    const { planType } = body

    // 2. 플랜 유효성 검증
    if (!planType || !['STANDARD', 'PREMIUM'].includes(planType)) {
      return NextResponse.json(
        { error: '유효한 플랜을 선택해주세요.' },
        { status: 400 }
      )
    }

    // 3. 사용자 정보 조회
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      return NextResponse.json(
        { error: '사용자 정보를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 4. 이미 해당 플랜 이상 사용 중인지 확인
    const currentLevel = PLAN_ORDER[user.planType as keyof typeof PLAN_ORDER] ?? 0
    const requestedLevel = PLAN_ORDER[planType as keyof typeof PLAN_ORDER] ?? 0

    if (currentLevel >= requestedLevel) {
      return NextResponse.json(
        { error: `이미 ${user.planType} 플랜을 사용 중입니다. 더 높은 플랜을 선택해주세요.` },
        { status: 400 }
      )
    }

    // 5. 미인증 사용자 차단
    if (user.status === 'PENDING_VERIFICATION') {
      return NextResponse.json(
        { error: '이메일 인증이 완료되지 않았습니다.' },
        { status: 403 }
      )
    }

    // 6. 비활성 계정 차단
    if (!user.isActive) {
      return NextResponse.json(
        { error: '비활성화된 계정입니다. 관리자에게 문의하세요.' },
        { status: 403 }
      )
    }

    // 7. PayPal 결제 생성
    const amount = PLAN_AMOUNTS[planType as keyof typeof PLAN_AMOUNTS]
    const accessToken = await getPayPalAccessToken()

    const paypalOrder = await fetch(`${PAYPAL_BASE_URL}/v1/checkout/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
        'PayPal-Request-Id': crypto.randomUUID(),
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            amount: {
              currency_code: 'USD',
              value: amount.toString(),
            },
            description: `CERTLAB ${planType} Plan Subscription`,
          },
        ],
        application_context: {
          return_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/paypal/return`,
          cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/paypal/cancel`,
        },
        payment_source: {
          paypal: {
            experience_context: {
              payment_method_preference: 'IMMEDIATE_PAYMENT_REQUIRED',
            },
          },
        },
      }),
    })

    const orderData = await paypalOrder.json()

    console.log('PayPal order response:', JSON.stringify(orderData))

    if (!paypalOrder.ok) {
      throw new Error(`PayPal 주문 실패: ${JSON.stringify(orderData)}`)
    }

    const approveUrl = orderData.links?.find((l: any) => l.rel === 'approve')?.href
    if (!approveUrl) {
      console.error('No approve URL found in PayPal response:', orderData)
      throw new Error('PayPal 결제 URL을 생성하지 못했습니다.')
    }

    // 8. 결제 레코드 생성 (PENDING 상태)
    const payment = await prisma.payment.create({
      data: {
        userId,
        amount,
        currency: 'USD',
        planType: planType as 'STANDARD' | 'PREMIUM',
        method: 'PAYPAL',
        status: 'PENDING',
        paypalOrderId: orderData.id,
      },
    })

    // 9. 관리자 알림 - 텔레그램
    await sendPaymentNotification(
      user.email || '',
      `₩${amount.toLocaleString()}`,
      planType,
      'pending'
    ).catch((err) => console.error('텔레그램 알림 실패:', err))

    // 10. 관리자 게시판 알림 자동 생성
    const adminUser = await prisma.user.findFirst({
      where: { role: 'ADMIN' },
      select: { id: true },
    })

    if (adminUser) {
      await prisma.board.create({
        data: {
          title: `[결제 대기] ${user.name || user.email} - ${planType} 플랜`,
          content: `**${user.name || user.email}**님이 ${planType} 플랜 결제를 요청했습니다.\n\n- 결제 ID: ${payment.id}\n- 금액: ₩${amount.toLocaleString()}\n- 결제 방법: PayPal\n- 상태: 대기중\n\n[관리자 페이지에서 승인/거절 처리해주세요]`,
          category: 'NOTICE',
          isNotice: true,
          isPublic: false,
          isPinned: false,
          userId: adminUser.id,
        },
      })
    }

    // 11. 응답
    return NextResponse.json({
      success: true,
      orderId: orderData.id,
      approveUrl: approveUrl,
      paymentId: payment.id,
    })
  } catch (error) {
    console.error('결제 사전검증 오류:', error)
    return NextResponse.json(
      { error: '결제 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}