// ============================================================
// 개인정보 요청 API
// POST /api/privacy/request
// 기능: 데이터 주체의 개인정보 열람, 정정, 삭제 요청 처리
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import jwt from 'jsonwebtoken'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, token, requestData } = body

    // 토큰 검증
    if (!token) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      )
    }

    const secret = process.env.NEXTAUTH_SECRET || 'fallback-secret-change-in-production'
    let decoded: any

    try {
      decoded = jwt.verify(token, secret)
    } catch {
      return NextResponse.json(
        { error: '유효하지 않은 토큰입니다.' },
        { status: 401 }
      )
    }

    const userId = decoded.userId

    // 개인정보 열람 요청
    if (action === 'READ') {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          planType: true,
          isActive: true,
          createdAt: true,
        },
      })

      if (!user) {
        return NextResponse.json(
          { error: '사용자를 찾을 수 없습니다.' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        success: true,
        data: user,
        message: '개인정보 조회가 완료되었습니다.',
      })
    }

    // 개인정보 정정 요청
    if (action === 'UPDATE') {
      const { name, email } = requestData || {}

      const updateData: Record<string, string> = {}
      if (name) updateData.name = name
      if (email) {
        // 이메일 중복 체크
        const existingUser = await prisma.user.findUnique({ where: { email } })
        if (existingUser && existingUser.id !== userId) {
          return NextResponse.json(
            { error: '이미 사용 중인 이메일입니다.' },
            { status: 409 }
          )
        }
        updateData.email = email
      }

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: updateData,
      })

      return NextResponse.json({
        success: true,
        data: { id: updatedUser.id, name: updatedUser.name, email: updatedUser.email },
        message: '개인정보가 수정되었습니다.',
      })
    }

    // 개인정보 삭제 요청 (회원 탈퇴)
    if (action === 'DELETE') {
      // 사용자 존재 확인
      const user = await prisma.user.findUnique({ where: { id: userId } })
      if (!user) {
        return NextResponse.json(
          { error: '사용자를 찾을 수 없습니다.' },
          { status: 404 }
        )
      }

      // Cascade로 모든 관련 데이터 삭제
      // Prisma schema에서 관계 설정된 데이터 자동 삭제:
      // - Account, Session, VerificationToken, PasswordResetToken
      // - AuditReport, FileUpload, Document, Payment
      // - Board, SystemLog
      await prisma.user.delete({ where: { id: userId } })

      return NextResponse.json({
        success: true,
        message: '회원 탈퇴가 완료되었습니다. 모든 관련 데이터가 삭제되었습니다.',
      })
    }

    return NextResponse.json(
      { error: '유효하지 않은 액션입니다. (READ, UPDATE, DELETE)' },
      { status: 400 }
    )
  } catch (error) {
    console.error('개인정보 요청 오류:', error)
    return NextResponse.json(
      { error: '개인정보 요청 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}