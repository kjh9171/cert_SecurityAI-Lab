// ============================================================
// 회원가입 API
// 기능: 새 계정 생성, 비밀번호 해싱, 이메일 검증 토큰 발송
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { sendNewUserNotification } from '@/lib/telegram-notify'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, name } = body

    // 유효성 검증
    if (!email || !password) {
      return NextResponse.json(
        { error: '이메일과 비밀번호는 필수입니다.' },
        { status: 400 }
      )
    }

    // 이메일 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: '올바른 이메일 형식이 아닙니다.' },
        { status: 400 }
      )
    }

    // 비밀번호 길이 검증
    if (password.length < 8) {
      return NextResponse.json(
        { error: '비밀번호는 최소 8자 이상이어야 합니다.' },
        { status: 400 }
      )
    }

    // 이메일 중복 체크
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: '이미 가입된 이메일입니다.' },
        { status: 409 }
      )
    }

    // 비밀번호 해싱
    const hashedPassword = await bcrypt.hash(password, 12)

    // 인증 토큰 생성
    const verificationToken = crypto.randomBytes(32).toString('hex')

    // 사용자 생성
    const user = await prisma.user.create({
      data: {
        email,
        name: name || undefined,
        hashedPassword,
        status: 'PENDING_VERIFICATION',
      },
    })

    // 검증 토큰 저장 (이메일 검증용)
    await prisma.verificationToken.create({
      data: {
        identifier: `register-${user.id}`,
        token: verificationToken,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24시간
      },
    })

    // 텔레그램 새 회원 가입 알림 발송 (비동기)
    sendNewUserNotification(email, name).catch(err => console.error('텔레그램 알림 실패:', err))

    // TODO: 실제 이메일 발송 구현 (Resend API)
    console.log('이메일 검증 링크:', `/auth/verify?token=${verificationToken}`)

    return NextResponse.json({
      success: true,
      message: '회원가입이 완료되었습니다. 이메일을 확인해주세요.',
      userId: user.id,
    })
  } catch (error) {
    console.error('회원가입 오류:', error)
    return NextResponse.json(
      { error: '회원가입 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
