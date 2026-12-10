import { createMiddleware } from 'hono/factory';
import { getCookie } from 'hono/cookie';
import { readNextAuthSession } from '../lib/nextauth-bridge.js';
import {
  SESSION_COOKIE,
  toSessionUser,
  verifySession,
  type SessionUser,
} from '../lib/session.js';

declare module 'hono' {
  interface ContextVariableMap {
    user: SessionUser;
  }
}

/**
 * 세션 필수 미들웨어.
 * - 신규 `certlab_session` 쿠키를 우선 검증
 * - 전환기에는 기존 NextAuth 세션 쿠키도 허용
 */
export const requireSession = createMiddleware(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    const claims = await verifySession(token);
    if (claims) {
      c.set('user', toSessionUser(claims));
      return next();
    }
  }

  const bridged = await readNextAuthSession(c);
  if (bridged) {
    c.set('user', bridged.user);
    return next();
  }

  return c.json({ message: '인증이 필요합니다.' }, 401);
});
