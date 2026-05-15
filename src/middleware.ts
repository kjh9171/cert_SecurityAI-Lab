// --------------------------------------------------
// 인증 미들웨어 - API 엔드포인트 보호
// 기능: Bearer 토큰 기반 인증 (보고서/결제 API)
// 주의: /api/admin/* 은 NextAuth auth()가 처리하므로
//       여기서 Bearer 토큰 중복 검증하지 않음
// --------------------------------------------------

import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'

// 인증이 필요한 엔드포인트 패턴
const AUTHENTICATED_ENDPOINTS = [
  '/api/reports',
  '/api/payment',
  '/api/boards',
  '/api/diagnose',
  '/api/documents',
  '/api/gap-reports',
];

const ADMIN_ENDPOINTS = [
  '/api/admin',
];

interface DecodedToken {
  userId: string
  email: string
  role: string
  exp: number
}

// 토큰 검증
function verifyToken(token: string): DecodedToken | null {
  try {
    const secret = process.env.NEXTAUTH_SECRET || 'fallback-secret-change-in-production'
    return jwt.verify(token, secret) as DecodedToken
  } catch (error) {
    return null
  }
}

// 인증 미들웨어 함수
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // API 엔드포인트인지 확인
  if (!pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // 인증이 필요한 엔드포인트 체크
  const requiresAuth = AUTHENTICATED_ENDPOINTS.some(
    endpoint => pathname.startsWith(endpoint)
  )

  if (requiresAuth) {
    const authHeader = request.headers.get('authorization')
    const isAdminEndpoint = ADMIN_ENDPOINTS.some(e => pathname.startsWith(e))

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      if (isAdminEndpoint) {
        return NextResponse.next()
      }
      return NextResponse.json(
        { error: '인증이 필요합니다.' },
        { status: 401 }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const decoded = verifyToken(token)

    if (!decoded) {
      return NextResponse.json(
        { error: '유효하지 않은 토큰입니다.' },
        { status: 401 }
      )
    }

    if (decoded.exp < Date.now() / 1000) {
      return NextResponse.json(
        { error: '토큰이 만료되었습니다.' },
        { status: 401 }
      )
    }

    if (isAdminEndpoint) {
      if (decoded.role !== 'ADMIN' && decoded.role !== 'SUPER_ADMIN') {
        return NextResponse.json(
          { error: '관리자 권한이 필요합니다.' },
          { status: 403 }
        )
      }
    }

    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-user-id', decoded.userId)
    requestHeaders.set('x-user-email', decoded.email)
    requestHeaders.set('x-user-role', decoded.role)

    return NextResponse.next({
      request: { headers: requestHeaders },
    })
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/api/:path*'],
}
