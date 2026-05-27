import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Middleware to enforce absolute restriction on asset deletion requests.
 * Intercepts all DELETE requests targeting assets and returns 403 Forbidden.
 */
const ASSET_API_PATH = '/api/assets'; 
const FORBIDDEN_MESSAGE = '자산 삭제 기능은 정책상 제한됩니다.';

export async function middleware(request: NextRequest) {
  // Check if the request method is DELETE and targets the asset API path.
  if (request.method === 'DELETE' && request.nextUrl.pathname.startsWith(ASSET_API_PATH)) {
    
    // Return 403 Forbidden response immediately, blocking all further processing.
    return new NextResponse(FORBIDDEN_MESSAGE, {
      status: 403,
      headers: {
        'Content-Type': 'text/plain',
        'X-Custom-Error': 'Forbidden', // Custom header for client debugging
      },
    });
  }

  // For all other requests (GET, POST, PUT, etc., or different paths), proceed normally.
  return NextResponse.next();
}

// Configuration to define which paths the middleware should run on.
export const config = {
  matcher: [
    /* Match all API routes and public pages that need protection */
    '/api/:path*', 
    '/',
    '/auth/:path*', // Protect auth flow if necessary, or exclude it
    // Add other paths that require middleware checks here.
  ],
};