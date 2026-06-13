import { withAuth } from "next-auth/middleware";
import { NextRequest, NextResponse } from "next/server";
import { canAccessRoute } from "@/lib/permissions";
import { apiRateLimiter, authRateLimiter, uploadRateLimiter, scanRateLimiter } from "@/lib/rate-limit";

// 플랜별 라우트 가드 (v2.x — plan matrix 리팩토링)
//  FREE + (모든 인증 사용자): /reports, /risk-assessment, /scan
//  PRO + :                  /gap, /manual (갭분석&운영명세서)
//  ENTERPRISE only:         /consulting (보안 컨설팅) - 미구현으로 제거
const ENTERPRISE_ROUTES: string[] = [];

function restrictDelete(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.includes('/api/assets') && req.method === 'DELETE') {
    return NextResponse.json({ 
      error: "자산 삭제 기능은 정책상 제한됩니다.", 
      message: "Asset deletion is restricted by policy." 
    }, { status: 403 });
  }
  return null;
}

// Rate limiting for API routes
async function applyRateLimit(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const method = req.method;
  
  // Skip rate limiting for non-API routes and static assets
  if (!pathname.startsWith('/api/')) {
    return null;
  }
  
  // Apply specific rate limiters based on endpoint
  if (pathname.startsWith('/api/auth/') && method === 'POST') {
    return authRateLimiter(req);
  }
  
  if (pathname === '/api/scan' && method === 'POST') {
    return uploadRateLimiter(req);
  }
  
  if (pathname.startsWith('/api/scan') && method === 'POST') {
    return scanRateLimiter(req);
  }
  
  if (pathname.startsWith('/api/upload') && method === 'POST') {
    return uploadRateLimiter(req);
  }
  
  // Default API rate limiter
  return apiRateLimiter(req);
}

export default withAuth(
  async function middleware(req) {
    // Apply rate limiting for API routes
    const rateLimitResponse = await applyRateLimit(req);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const deleteRestriction = restrictDelete(req);
    if (deleteRestriction) {
      return deleteRestriction;
    }

    const { pathname } = req.nextUrl;
    const token = req.nextauth?.token;

    if (token && token.emailVerified === null && 
        !pathname.startsWith('/auth') && 
        !pathname.startsWith('/api/auth') &&
        pathname !== '/auth/verify-email') {
      return NextResponse.redirect(new URL('/auth/verify-email', req.url));
    }

    if (token?.mustChangePassword === true && 
        !pathname.startsWith('/auth') && 
        pathname !== '/auth/update-password' &&
        !pathname.startsWith('/api/auth')) {
      return NextResponse.redirect(new URL('/auth/update-password', req.url));
    }

    const user = token ? {
      id: token.id as string,
      role: (token.role as 'USER' | 'MANAGER' | 'ADMIN') || 'USER',
      plan: (token.plan as 'FREE' | 'PRO' | 'ENTERPRISE') || 'FREE',
      canInitiateIsmsReview: token.canInitiateIsmsReview as boolean | undefined,
      isSecurityOfficer: token.isSecurityOfficer as boolean | undefined,
      emailVerified: token.emailVerified as Date | null | undefined,
    } : null;

    if (pathname.startsWith('/admin') || pathname.startsWith('/admin/isms-specs')) {
      if (!canAccessRoute(user, pathname)) {
        return NextResponse.redirect(new URL('/dashboard', req.url));
      }
    }

    for (const route of ENTERPRISE_ROUTES) {
      if (pathname === route || pathname.startsWith(route + '/')) {
        if (!canAccessRoute(user, pathname)) {
          let redirectPath = '/pricing';
          if (token?.plan === 'PRO') {
            redirectPath = '/pricing-comparison';
          }
          return NextResponse.redirect(new URL(redirectPath, req.url));
        }
      }
    }

    const PRO_ROUTES = ['/gap', '/manual', '/scan/results', '/reports/summary'];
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
          pathname.startsWith('/api/notices') ||
          pathname.startsWith('/training') ||
          pathname.startsWith('/api/training')
        ) {
          return true;
        }
          
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
