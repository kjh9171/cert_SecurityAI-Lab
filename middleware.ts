// ============================================================
// middleware.ts — SecuAudit 2.0 인증 및 권한 미들웨어
// NextAuth.js withAuth 기반으로 경로별 접근 제어 수행
// ============================================================
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

// ============================================================
// DELETE 메서드 제한: 자산 삭제 API는 정책상 차단
// ============================================================
function restrictDelete(req: any) {
  const { pathname } = req.nextUrl;
  if (pathname.includes('/api/assets') && req.method === 'DELETE') {
    return NextResponse.json({ 
      error: "자산 삭제 기능은 정책상 제한됩니다.", 
      message: "Asset deletion is restricted by policy." 
    }, { status: 403 });
  }
  return null;
}

// ============================================================
// ENTERPRISE 플랜 전용 페이지 목록
// Free/Pro 사용자는 접근 시 요금제 비교 페이지로 리다이렉트
// ============================================================
const ENTERPRISE_ROUTES = ['/gap', '/manual', '/reports', '/consulting'];

// ============================================================
// 플랜별 한글 라벨 매핑 (로깅/디버깅용)
// ============================================================
const PLAN_LABELS: Record<string, string> = {
  FREE: 'Free',
  PRO: 'Pro',
  ENTERPRISE: 'Enterprise',
};

export default withAuth(
  function middleware(req) {
    // -------------------------------------------------------
    // 1. 자원 삭제 제한 체크 (DELETE /api/assets)
    // -------------------------------------------------------
    const deleteRestriction = restrictDelete(req);
    if (deleteRestriction) {
      return deleteRestriction;
    }

    const { pathname } = req.nextUrl;
    const token = req.nextauth?.token;

    // -------------------------------------------------------
    // 2. 강제 비밀번호 변경 리다이렉트
    // mustChangePassword 플래그가 true이고, 비밀번호 변경
    // 페이지가 아닌 경우 해당 페이지로 강제 이동
    // -------------------------------------------------------
    if (token?.mustChangePassword === true && 
        !pathname.startsWith('/auth') && 
        pathname !== '/auth/update-password' &&
        !pathname.startsWith('/api/auth')) {
      return NextResponse.redirect(new URL('/auth/update-password', req.url));
    }

    // -------------------------------------------------------
    // 3. 관리자/ISMS 검토 경로 보호
    // ADMIN 또는 MANAGER 역할이거나 canInitiateIsmsReview 권한이 있는
    // 사용자만 접근 가능
    // -------------------------------------------------------
    const requiresAdminOrIsmsReview = pathname.startsWith('/admin/isms-specs') || pathname.startsWith('/admin');
    if (requiresAdminOrIsmsReview && token?.role !== 'ADMIN' && token?.role !== 'MANAGER' && token?.canInitiateIsmsReview !== true) {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }

    // -------------------------------------------------------
    // 4. 플랜 기반 페이지 접근 제어
    // ENTERPRISE 전용 페이지는 ENTERPRISE 플랜 사용자만 접근 가능
    // 단, /manual/review 경로는 보안담당자(ADMIN/canInitiateIsmsReview) 접근 허용
    // -------------------------------------------------------
    for (const route of ENTERPRISE_ROUTES) {
      if (pathname === route || pathname.startsWith(route + '/')) {
        // 보안담당자 예외: /manual/review 경로는 ADMIN 또는 보안담당자 접근 허용
        if (route === '/manual' && pathname.startsWith('/manual/review')) {
          if (token?.role === 'ADMIN' || token?.role === 'MANAGER' || token?.canInitiateIsmsReview === true) {
            continue;
          }
        }
        if (token?.plan !== 'ENTERPRISE') {
          // 플랜에 따라 다른 리디렉션 페이지
          let redirectPath = '/pricing';
          if (token?.plan === 'PRO') {
            redirectPath = '/pricing-comparison';
          }
          return NextResponse.redirect(new URL(redirectPath, req.url));
        }
      }
    }

    // -------------------------------------------------------
    // 5. PRO 플랜 전용 페이지 접근 제어 (추가)
    // -------------------------------------------------------
    const PRO_ROUTES = ['/scan/results', '/reports/summary'];
    for (const route of PRO_ROUTES) {
      if (pathname === route || pathname.startsWith(route + '/')) {
        if (token?.plan === 'FREE') {
          return NextResponse.redirect(new URL('/pricing', req.url));
        }
      }
    }
  },
  {
    callbacks: {
      authorized: ({ req, token }) => {
        const { pathname } = req.nextUrl;

        // -------------------------------------------------------
        // 공개 경로 (로그인 불필요)
        // 루트, 인증 페이지, API/auth, 요금제, 문의, 약관 등
        // -------------------------------------------------------
        if (
          pathname === '/' || 
          pathname.startsWith('/auth') || 
          pathname.startsWith('/api/auth') ||
          pathname.startsWith('/pricing') ||
          pathname.startsWith('/inquiry') ||
          pathname.startsWith('/contact') ||
          pathname.startsWith('/terms') ||
          pathname.startsWith('/privacy') ||
          pathname.startsWith('/api/inquiries') ||
          pathname.startsWith('/api/contact') ||
          pathname.startsWith('/notices') ||
          pathname.startsWith('/api/notices')
        ) {
          return true;
        }
          
        // -------------------------------------------------------
        // 그 외 모든 경로는 로그인 필수
        // 유효한 JWT 토큰이 있어야 접근 가능
        // -------------------------------------------------------
        return !!token;
      },
    },
  }
);

// ============================================================
// 미들웨어 적용 범위 설정
// 정적 파일, 이미지, 파비콘, 확장자 있는 파일은 제외
// ============================================================
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
