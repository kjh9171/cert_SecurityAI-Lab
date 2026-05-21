import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth?.token;
    
    // Protect /admin routes
    if (pathname.startsWith('/admin') && token?.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
  },
  {
    callbacks: {
      authorized: ({ req, token }) => {
        const { pathname } = req.nextUrl;
        
        // Always allow public routes
        if (
          pathname === '/' || 
          pathname.startsWith('/auth') || 
          pathname.startsWith('/api/auth') ||
          pathname.startsWith('/pricing') ||
          pathname.startsWith('/inquiry') ||
          pathname.startsWith('/terms') ||
          pathname.startsWith('/privacy') ||
          pathname.startsWith('/api/inquiries') ||
          pathname.startsWith('/dashboard') ||
          pathname.startsWith('/api/dashboard')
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
