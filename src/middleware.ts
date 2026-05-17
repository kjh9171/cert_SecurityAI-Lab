import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Rate Limiting 및 보안 중재 레이어
export function middleware(request: NextRequest) {
  const loginPath = '/login'
  const registerPath = '/register'
  const forgotPasswordPath = '/forgot'
  
  // 인증이 필요한 페이지 제외
  if (request.nextUrl.pathname.startsWith('/dashboard') || 
      request.nextUrl.pathname.startsWith('/documents') ||
      request.nextUrl.pathname.startsWith('/gap-analysis')) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const loginCount = parseInt(request.headers.get('x-login-attempt-count') || '0')
  
  // 로그인 시도 제한 (5 회 초과 시 차단)
  if (request.nextUrl.pathname === loginPath && loginCount > 5) {
    const response = NextResponse.redirect(new URL('/login?blocked=true', request.url))
    response.headers.set('Retry-After', '300') // 5 분 후 재시도
    return response
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
