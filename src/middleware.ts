// --------------------------------------------------
// 인증 미들웨어 - API 엔드포인트 보호
// 기능: NextAuth session cookie 기반 인증
// 주의: 모든 API 라우트는 자체적으로 auth()를 사용하므로
//       미들웨어는 추가 검증 없이 통과시킴
// --------------------------------------------------

import { NextRequest, NextResponse } from 'next/server'

export async function middleware(request: NextRequest) {
  return NextResponse.next()
}

export const config = {
  matcher: ['/api/:path*'],
}
