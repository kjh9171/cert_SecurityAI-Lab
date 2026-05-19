import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// 인증이 필요한 페이지 목록 (admin, gap-analysis 포함)
const protectedRoutes = [
  '/dashboard',
  '/documents',
  '/gap-analysis',
  '/diagnose/report',
  '/operation-statement',
  '/billing',
  '/admin', // 관리자 대시보드
  '/gap/summary', // Gap 분석 요약
  '/gap/details', // Gap 결과 상세
]

// 공개 페이지 (로그인 불필요)
const publicRoutes = [
  '/login',
  '/register',
  '/forgot',
  '/forgot-password',
  '/reset-password',
  '/privacy-policy',
  '/terms-of-service',
  '/cookie-policy',
  '/policies',
  '/demo',
  '/boards',
  '/',
]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // API, 정적 파일, 이미지 제외
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next/static') ||
    pathname.startsWith('/_next/image') ||
    pathname.startsWith('/favicon.ico')
  ) {
    return NextResponse.next()
  }

  // 공개 페이지는 통과
  const isPublicRoute = publicRoutes.some(route => 
    pathname === route || pathname.startsWith(route + '/')
  )
  
  if (isPublicRoute) {
    return NextResponse.next()
  }

  // 보호된 페이지: 세션 토큰 확인
  const sessionToken = request.cookies.get('next-auth.session-token') || 
                       request.cookies.get('__Secure-next-auth.session-token') ||
                       request.cookies.get('authjs.session-token') ||
                       request.cookies.get('__Secure-authjs.session-token')
  
  if (!sessionToken) {
    // 로그인 페이지로 리디렉션 (callbackUrl 포함)
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // 관리자 페이지: 역할 확인 (JWT 토큰에서 추출 - 실제 환경에서는 NextAuth 사용 권장)
  if (pathname.startsWith('/admin')) {
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
