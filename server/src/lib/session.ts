import { SignJWT, jwtVerify } from 'jose';

export interface SessionUser {
  id: string;
  email: string | null;
  name: string | null;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  plan: 'FREE' | 'PRO' | 'ENTERPRISE';
  emailVerified: string | null;
  mustChangePassword: boolean;
  isSecurityOfficer: boolean;
  canInitiateIsmsReview: boolean;
}

export interface SessionClaims extends SessionUser {
  iat: number;
  exp: number;
}

export const SESSION_COOKIE = 'certlab_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const REFRESH_AFTER_SECONDS = 60 * 60; // 1 hour

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error('AUTH_SECRET (or NEXTAUTH_SECRET) is required');
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(user: SessionUser): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(user.id)
    .setIssuedAt(now)
    .setExpirationTime(now + SESSION_MAX_AGE_SECONDS)
    .sign(secretKey());
}

export async function verifySession(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    if (!payload.sub || typeof payload.iat !== 'number' || typeof payload.exp !== 'number') return null;
    return {
      id: payload.sub,
      email: (payload.email as string | null) ?? null,
      name: (payload.name as string | null) ?? null,
      role: (payload.role as SessionUser['role']) ?? 'USER',
      plan: (payload.plan as SessionUser['plan']) ?? 'FREE',
      emailVerified: (payload.emailVerified as string | null) ?? null,
      mustChangePassword: Boolean(payload.mustChangePassword),
      isSecurityOfficer: Boolean(payload.isSecurityOfficer),
      canInitiateIsmsReview: Boolean(payload.canInitiateIsmsReview),
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export function needsRefresh(claims: SessionClaims): boolean {
  const now = Math.floor(Date.now() / 1000);
  return now - claims.iat >= REFRESH_AFTER_SECONDS || claims.exp - now < 5 * 60;
}

export function toSessionUser(claims: SessionClaims): SessionUser {
  const { iat: _iat, exp: _exp, ...user } = claims;
  return user;
}
