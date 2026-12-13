import { createHash } from 'node:crypto'; // 비밀번호 해시 지문 생성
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
  pwd?: string; // 발급 시점의 비밀번호 해시 지문(비밀번호 변경 시 기존 토큰 폐기용)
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

/** bcrypt 해시를 짧은 지문으로 변환한다. 토큰에 원본 해시를 넣지 않기 위해 단방향 해시를 사용한다. */
export function passwordVersion(passwordHash: string | null | undefined): string | null {
  if (!passwordHash) return null; // 소셜 로그인 계정은 비밀번호가 없으므로 검사하지 않는다
  return createHash('sha256').update(passwordHash).digest('hex').slice(0, 24);
}

/** 토큰 발급 시점과 현재 비밀번호가 다른지 확인한다. 지문이 없는 구 토큰은 전환기 위해 그대로 허용한다. */
export function isPasswordStale(claims: SessionClaims, currentPasswordHash: string | null | undefined): boolean {
  if (!claims.pwd || !currentPasswordHash) return false;
  return claims.pwd !== passwordVersion(currentPasswordHash);
}

export async function signSession(user: SessionUser, passwordHash?: string | null): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const claims: Record<string, unknown> = { ...user }; // 사용자 정보를 클레임에 복사
  const version = passwordVersion(passwordHash);
  if (version) claims.pwd = version; // 비밀번호가 있는 계정만 지문 포함
  return new SignJWT(claims)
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
      pwd: typeof payload.pwd === 'string' ? payload.pwd : undefined,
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
  const { iat: _iat, exp: _exp, pwd: _pwd, ...user } = claims; // 지문은 응답에 노출하지 않는다
  return user;
}
