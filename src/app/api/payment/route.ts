// ============================================================
// 결제 API - PayPal REST API 연동
// 기능: 결제 생성, 승인, 환불, 결제 내역 조회
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { sendPaymentNotification } from '@/lib/telegram-notify'

// PayPal 설정
const PAYPAL_BASE_URL = process.env.PAYPAL_MODE === 'live' 
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com'

async function getAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID!
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET!

  const authBuffer = Buffer.from(`${clientId}:${clientSecret}`)
  const authorization = `Basic ${authBuffer.toString('base64')}`

  const response = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': authorization,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'client_credentials' }),
  })

  const data = await response.json()
  
  if (!response.ok) {
    throw new Error(`PayPal 토큰 발급 실패: ${data.message}`)
  }

  return data.access_token
}

// 결제 생성
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session || !session.user) {
      return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
    }

    const userId = session.user.id as string
    const body = await request.json()
    const { amount, currency = 'KRW', planType, description } = body

    if (!amount || !planType) {
      return NextResponse.json(
        { error: '금액과 플랜 타입은 필수입니다.' },
        { status: 400 }
      )
    }

    const accessToken = await getAccessToken()

    // PayPal 결제 생성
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
              currency_code: currency,
              value: amount.toString(),
            },
            description,
          },
        ],
        application_context: {
          return_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/paypal/return`,
          cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/payment/cancel`,
        },
      }),
    })

    const orderData = await paypalOrder.json()

    if (!paypalOrder.ok) {
      throw new Error(`PayPal 주문 실패: ${JSON.stringify(orderData)}`)
    }

    // 결제 레코드 생성
    const payment = await prisma.payment.create({
      data: {
        userId,
        amount: parseFloat(amount),
        currency,
        planType,
        status: 'PENDING',
        paypalOrderId: orderData.id,
      },
    })

    // 텔레그램 결제 알림 발송 (비동기)
    sendPaymentNotification(session.user.email || '', `₩${amount}`, planType, 'pending').catch(err => console.error('텔레그램 알림 실패:', err))

    return NextResponse.json({
      success: true,
      orderId: orderData.id,
      approveUrl: orderData.links?.find((l: any) => l.rel === 'approve')?.href,
      paymentId: payment.id,
    })
  } catch (error) {
    console.error('결제 생성 오류:', error)
    return NextResponse.json(
      { error: '결제 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// 결제 승인 및 캡처
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { orderId, paymentId } = body

    if (!orderId || !paymentId) {
      return NextResponse.json(
        { error: '주문 ID와 결제 ID는 필수입니다.' },
        { status: 400 }
      )
    }

    const accessToken = await getAccessToken()

    // 결제 캡처 (승인)
    const captureResponse = await fetch(`${PAYPAL_BASE_URL}/v1/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    })

    const captureData = await captureResponse.json()

    if (!captureResponse.ok) {
      throw new Error(`PayPal 캡처 실패: ${JSON.stringify(captureData)}`)
    }

    // 결제 상태 업데이트
    await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'COMPLETED',
        paypalPaymentId: captureData.id,
        updatedAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      message: '결제가 완료되었습니다.',
      paymentDetails: captureData,
    })
  } catch (error) {
    console.error('결제 승인 오류:', error)
    return NextResponse.json(
      { error: '결제 승인 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
