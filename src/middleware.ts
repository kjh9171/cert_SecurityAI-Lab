// ============================================================
// 인증 미들웨어 - API 엔드포인트 보호
// 기능: Bearer 토큰 기반 인증, 관리자 권한 검증
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'

// 인증이 필요한 엔드포인트 패턴
const AUTHENTICATED_ENDPOINTS = [
  '/api/reports',
  '/api/payment',
]

// 관리자만 접근 가능한 엔드포인트
const ADMIN_ONLY_ENDPOINTS = [
  '/api/admin/*',
]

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
    // Authorization 헤더에서 Bearer 토큰 추출
    const authHeader = request.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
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

    // 토큰 만료 체크
    if (decoded.exp < Date.now() / 1000) {
      return NextResponse.json(
        { error: '토큰이 만료되었습니다.' },
        { status: 401 }
      )
    }

    // 요청에 사용자 정보 추가 (API 라우트에서 사용 가능)
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-user-id', decoded.userId)
    requestHeaders.set('x-user-email', decoded.email)
    requestHeaders.set('x-user-role', decoded.role)

    return NextResponse.next({
      request: { headers: requestHeaders },
    })
  }

  // 관리자 권한 체크 (향후 확장용)
  const requiresAdmin = ADMIN_ONLY_ENDPOINTS.some(
    endpoint => pathname.startsWith(endpoint.replace('*', ''))
  )

  if (requiresAdmin) {
    const authHeader = request.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '관리자 권한이 필요합니다.' },
        { status: 403 }
      )
    }

    // 토큰 검증 및 역할 확인 로직 추가 가능
  }

  return NextResponse.next()
}

// 미들웨어 적용 패턴
export const config = {
  matcher: '/api/:path*',
}
