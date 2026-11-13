import { NextRequest, NextResponse } from 'next/server';
import { redisFixedWindowHit } from '@/lib/redis';

// In-memory store for rate limiting fallback (REDIS_URL 설정 시 Node runtime에서 Redis 분산 카운터 사용)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

interface RateLimitOptions {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  keyGenerator?: (req: NextRequest) => string; // Custom key generator
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  message?: string;
  statusCode?: number;
}

const DEFAULT_OPTIONS: RateLimitOptions = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 100, // 100 requests per minute
  message: '너무 많은 요청이 발생했습니다. 잠시 후 다시 시도해주세요.',
  statusCode: 429,
};

/**
 * 미들웨어/핸들러에서 req.ip 는 플랫폼에 따라 undefined 일 수 있다.
 * 프록시(Vercel/Docker reverse proxy)가 설정한 x-forwarded-for 의 첫 번째 값을 사용한다.
 * (직접 노출 환경에서는 신뢰할 수 없는 헤더이지만, 레이트리밋은 best-effort 방어선이다.)
 */
export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return req.ip || 'unknown';
}

function defaultKey(req: NextRequest): string {
  return `${getClientIp(req)}:${req.nextUrl.pathname}`;
}

function memoryHit(key: string, windowMs: number): { count: number; resetTime: number } {
  const now = Date.now();
  const record = rateLimitStore.get(key);
  if (!record || now > record.resetTime) {
    const fresh = { count: 1, resetTime: now + windowMs };
    rateLimitStore.set(key, fresh);
    return fresh;
  }
  record.count++;
  rateLimitStore.set(key, record);
  return record;
}

export function createRateLimiter(options: Partial<RateLimitOptions> = {}) {
  const config = { ...DEFAULT_OPTIONS, ...options };

  return async function rateLimiter(req: NextRequest): Promise<NextResponse | null> {
    // Generate key based on IP + path (or custom generator)
    const key = config.keyGenerator
      ? config.keyGenerator(req)
      : defaultKey(req);

    // Node runtime + REDIS_URL 설정 시 분산 카운터 사용, 그 외(Edge/미설정/실패)는 in-memory
    const hit = (await redisFixedWindowHit(key, config.windowMs)) ?? memoryHit(key, config.windowMs);

    if (hit.count > config.maxRequests) {
      // Rate limit exceeded
      const retryAfter = Math.max(1, Math.ceil((hit.resetTime - Date.now()) / 1000));

      return NextResponse.json(
        {
          message: config.message,
          retryAfter,
        },
        {
          status: config.statusCode,
          headers: {
            'Retry-After': String(retryAfter),
            'X-RateLimit-Limit': String(config.maxRequests),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil(hit.resetTime / 1000)),
          },
        }
      );
    }

    return null;
  };
}

// Pre-configured rate limiters for different endpoint types
export const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 100, // 100 requests per minute per IP per endpoint
});

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 10, // 10 login attempts per 15 minutes
  message: '로그인 시도가 너무 많습니다. 15분 후 다시 시도해주세요.',
});

export const uploadRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 20, // 20 uploads per hour
  message: '업로드 횟수 제한을 초과했습니다. 1시간 후 다시 시도해주세요.',
});

export const scanRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10, // 10 scan requests per minute
  message: '진단 요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
});

// Cleanup old entries periodically (run every 5 minutes) — in-memory fallback only
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    const keysToDelete: string[] = [];
    rateLimitStore.forEach((record, key) => {
      if (now > record.resetTime) {
        keysToDelete.push(key);
      }
    });
    keysToDelete.forEach((key) => rateLimitStore.delete(key));
  }, 5 * 60 * 1000);
}
