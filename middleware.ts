import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

// Custom middleware for resource restriction (e.g., asset deletion)
function restrictDelete(req: any) {
  const { pathname } = req.nextUrl;
  // Check if the request is a DELETE method targeting an asset management endpoint
  if (pathname.includes('/api/assets') && req.method === 'DELETE') {
    return NextResponse.json({ 
      error: "자산 삭제 기능은 정책상 제한됩니다.", 
      message: "Asset deletion is restricted by policy." 
    }, { status: 403 }); // Forbidden
  }
  return null; // No restriction applied
}

// ENTERPRISE 플랜 전용 페이지
const ENTERPRISE_ROUTES = ['/gap', '/manual', '/reports'];

export default withAuth(
  function middleware(req) {
    // 1. Resource Restriction Check (New Logic)
    const deleteRestriction = restrictDelete(req);
    if (deleteRestriction) {
      return deleteRestriction;
    }

    const { pathname } = req.nextUrl;
    const token = req.nextauth?.token;
    
    // Redirect to change password if mustChangePassword is true and not already on auth or change password page
    if (token?.mustChangePassword === true && 
        !pathname.startsWith('/auth') && 
        pathname !== '/auth/update-password' &&
        !pathname.startsWith('/api/auth')) {
      return NextResponse.redirect(new URL('/auth/update-password', req.url));
    }

    // Protect ISMS review and admin routes (Requires ADMIN role OR specific permission)
    const requiresAdminOrIsmsReview = pathname.startsWith('/admin/isms-specs') || pathname.startsWith('/admin');

    if (requiresAdminOrIsmsReview && token?.role !== 'ADMIN' && token?.canInitiateIsmsReview !== true) {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }

    // Plan-based access control
    for (const route of ENTERPRISE_ROUTES) {
      if (pathname === route || pathname.startsWith(route + '/')) {
        if (token?.plan !== 'ENTERPRISE') {
          return NextResponse.redirect(new URL('/pricing-comparison', req.url));
        }
      }
    }
  },
  {
    callbacks: {
      authorized: ({ req, token }) => {
        const { pathname } = req.nextUrl;

      // Public routes (no login required)
      if (
        pathname === '/' || 
        pathname.startsWith('/auth') || 
        pathname.startsWith('/api/auth') ||
        pathname.startsWith('/pricing') ||
        pathname.startsWith('/inquiry') ||
        pathname.startsWith('/terms') ||
        pathname.startsWith('/privacy') ||
        pathname.startsWith('/api/inquiries') ||
        pathname.startsWith('/notices') ||
        pathname.startsWith('/api/notices')
      ) {
        return true;
      }
         
        // Require login for everything else
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
