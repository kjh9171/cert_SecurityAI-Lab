import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { canAccessRoute } from "@/lib/permissions";

const ENTERPRISE_ROUTES = ['/gap', '/manual', '/reports', '/consulting'];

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

export default withAuth(
  function middleware(req) {
    const deleteRestriction = restrictDelete(req);
    if (deleteRestriction) {
      return deleteRestriction;
    }

    const { pathname } = req.nextUrl;
    const token = req.nextauth?.token;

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
          
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
