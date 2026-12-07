import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { readNextAuthSession } from '../lib/nextauth-bridge';
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  needsRefresh,
  signSession,
  toSessionUser,
  verifySession,
  type SessionClaims,
  type SessionUser,
} from '../lib/session';

const auth = new Hono();

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

function cookieOptions(c: { req: { header: (name: string) => string | undefined } }) {
  const forwardedProto = c.req.header('x-forwarded-proto');
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || forwardedProto === 'https',
    sameSite: 'Lax' as const,
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

function fromDbUser(user: {
  id: string;
  email: string | null;
  name: string | null;
  role: string;
  plan: string;
  emailVerified: Date | null;
  mustChangePassword: boolean;
  isSecurityOfficer: boolean;
  can_initiate_isms_review: boolean;
}): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as SessionUser['role'],
    plan: user.plan as SessionUser['plan'],
    emailVerified: user.emailVerified ? user.emailVerified.toISOString() : null,
    mustChangePassword: user.mustChangePassword,
    isSecurityOfficer: user.isSecurityOfficer,
    canInitiateIsmsReview: user.can_initiate_isms_review,
  };
}

/** NextAuth 호환 세션 응답 (user.exp 는 ms 단위) */
function sessionPayload(user: SessionUser, exp: number) {
  return {
    user: { ...user, exp: exp * 1000 },
    expires: new Date(exp * 1000).toISOString(),
  };
}

auth.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: '이메일과 비밀번호를 확인해주세요.' }, 400);
  }

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    return c.json({ error: '이메일 또는 비밀번호가 올바르지 않습니다.' }, 401);
  }
  if (user.status === 'SUSPENDED') {
    return c.json({ error: '정지된 계정입니다. 관리자에게 문의하세요.' }, 403);
  }

  const sessionUser = fromDbUser(user);
  const token = await signSession(sessionUser);
  setCookie(c, SESSION_COOKIE, token, cookieOptions(c));

  return c.json({ ok: true, user: sessionUser });
});

auth.get('/session', async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) {
    // 전환기: 기존 NextAuth 세션 쿠키를 그대로 해석한다.
    const bridged = await readNextAuthSession(c);
    if (!bridged) return c.json({});
    return c.json({
      user: { ...bridged.user, exp: bridged.exp },
      expires: bridged.exp ? new Date(bridged.exp).toISOString() : undefined,
    });
  }

  const claims = await verifySession(token);
  if (!claims) {
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({});
  }

  if (!needsRefresh(claims)) {
    return c.json(sessionPayload(toSessionUser(claims), claims.exp));
  }

  // 1시간 경과 또는 만료 임박: DB에서 최신 역할/플랜/정지 상태를 재조회한다.
  const dbUser = await prisma.user.findUnique({ where: { id: claims.id } });
  if (!dbUser || dbUser.status === 'SUSPENDED') {
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({});
  }

  const refreshed = fromDbUser(dbUser);
  const newToken = await signSession(refreshed);
  setCookie(c, SESSION_COOKIE, newToken, cookieOptions(c));

  const newClaims: SessionClaims = {
    ...refreshed,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  return c.json(sessionPayload(refreshed, newClaims.exp));
});

auth.post('/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

export default auth;
