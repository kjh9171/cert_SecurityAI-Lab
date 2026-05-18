import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// 인증이 필요한 페이지 목록
const protectedRoutes = [
  '/dashboard',
  '/documents',
  '/gap-analysis',
  '/diagnose/report',
  '/operation-statement',
  '/billing',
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
                       request.cookies.get('__Secure-next-auth.session-token')
  
  if (!sessionToken) {
    // 로그인 페이지로 리디렉션 (callbackUrl 포함)
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', encodeURIComponent(pathname))
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
