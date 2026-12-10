import type { Context } from 'hono';
import { getCookie } from 'hono/cookie';
import { jwtDecrypt } from 'jose';
import { hkdfSync } from 'node:crypto';
import type { SessionUser } from './session.js';

/**
 * 전환기 세션 브리지.
 *
 * 기존 NextAuth 세션 쿠키(JWE, A256GCM)를 새 Hono 서버에서 직접 복호화한다.
 * → 인증을 먼저 끊지 않고도 API 단위로 트래픽을 이관할 수 있다.
 * 기존 세션 만료(최대 30일) 후 이 파일과 호출부를 삭제한다.
 */

const NEXTAUTH_COOKIES = ['__Secure-next-auth.session-token', 'next-auth.session-token'];
const HKDF_INFO_PREFIX = 'NextAuth.js Generated Encryption Key';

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

/**
 * NextAuth v4 JWE 복호화와 동일한 키 유도:
 * HKDF-SHA256(secret, salt=cookieName, info="NextAuth.js Generated Encryption Key", 32 bytes)
 */
async function decodeNextAuthToken(token: string, cookieName: string): Promise<Record<string, unknown> | null> {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) return null;

  try {
    // NextAuth v4: info = `NextAuth.js Generated Encryption Key (${cookieName})`
    const info = `${HKDF_INFO_PREFIX} (${cookieName})`;
    const key = new Uint8Array(
      hkdfSync('sha256', Buffer.from(secret), Buffer.from(cookieName), Buffer.from(info), 32),
    );
    const { payload } = await jwtDecrypt(token, key);
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function readNextAuthSession(c: Context): Promise<BridgedSession | null> {
  for (const cookieName of NEXTAUTH_COOKIES) {
    const token = getCookie(c, cookieName);
    if (!token) continue;

    const payload = await decodeNextAuthToken(token, cookieName);
    if (!payload) continue;

    const id = (payload.id as string | undefined) || (payload.sub as string | undefined);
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
  }

  return null;
}
