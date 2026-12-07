import type { Context } from 'hono';
import { getCookie } from 'hono/cookie';
import { decode } from 'next-auth/jwt';
import type { SessionUser } from './session';

/**
 * 전환기 세션 브리지.
 *
 * 기존 NextAuth 세션 쿠키(JWE)를 새 Hono 서버에서 그대로 검증한다.
 * → 인증을 먼저 끊지 않고도 API 단위로 트래픽을 이관할 수 있다.
 * 최종 단계에서 NextAuth 를 제거하면 이 파일도 삭제한다.
 */

const NEXTAUTH_COOKIES = ['__Secure-next-auth.session-token', 'next-auth.session-token'];

export interface BridgedSession {
  user: SessionUser;
  exp?: number;
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'number') return new Date(value).toISOString();
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  return null;
}

export async function readNextAuthSession(c: Context): Promise<BridgedSession | null> {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) return null;

  for (const cookieName of NEXTAUTH_COOKIES) {
    const token = getCookie(c, cookieName);
    if (!token) continue;

    try {
      const payload = await decode({ token, secret, salt: cookieName });
      if (!payload) continue;

      const id = (payload.id as string | undefined) || payload.sub;
      if (!id) continue;

      return {
        user: {
          id,
          email: (payload.email as string | undefined) ?? null,
          name: (payload.name as string | undefined) ?? null,
          role: (payload.role as SessionUser['role']) ?? 'USER',
          plan: (payload.plan as SessionUser['plan']) ?? 'FREE',
          emailVerified: toIso(payload.emailVerified),
          mustChangePassword: Boolean(payload.mustChangePassword),
          isSecurityOfficer: Boolean(payload.isSecurityOfficer),
          canInitiateIsmsReview: Boolean(payload.canInitiateIsmsReview),
        },
        exp: typeof payload.exp === 'number' ? payload.exp * 1000 : undefined,
      };
    } catch {
      // 서명 불일치/만료 → 다음 쿠키 확인
    }
  }

  return null;
}
