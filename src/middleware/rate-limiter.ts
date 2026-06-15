// src/middleware/rate-limiter.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Middleware to enforce rate limiting on sensitive endpoints (e.g., /api/auth/inquire-reset).
 * Limits: 5 attempts per IP address every 15 minutes.
 */
export async function rateLimiterMiddleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // Only apply to the inquiry endpoint
  if (path !== '/api/auth/inquire-reset') {
    return NextResponse.next();
  }

  const ipAddress = request.ip || 'unknown';
  const limitKey = `rate_limit:${ipAddress}:inquiry`;
  const windowMs = 15 * 60 * 1000; // 15 minutes in milliseconds
  const maxAttempts = 5;

  // --- Simulation of Redis/Cache Check ---
  // In a real app, this would use redis.get(limitKey) and increment/expire commands.
  const currentCount = await getRateLimitCount(limitKey); // Assume async function exists
  const lastAttemptTime = await getRateLimitLastAttempt(limitKey);

  if (currentCount >= maxAttempts) {
    const timeRemaining = Math.ceil((lastAttemptTime + windowMs - Date.now()) / 1000);
    return new NextResponse(`Too many requests. Try again in ${timeRemaining} seconds.`, { status: 429 });
  }

  // Increment and set expiry (simulated)
  await incrementRateLimit(limitKey, windowMs);

  return NextResponse.next();
}

// Placeholder functions for actual Redis/Cache interaction
async function getRateLimitCount(key: string): Promise<number> { return 0; }
async function getRateLimitLastAttempt(key: string): Promise<number> { return Date.now(); }
async function incrementRateLimit(key: string, windowMs: number): Promise<void> { /* Logic to set/increment */ }