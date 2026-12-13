import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { readNextAuthSession } from '../lib/nextauth-bridge.js';
import { requireSession } from '../middleware/auth.js';
import { sendTelegramAlert } from '../lib/telegram.js';
import { sendVerificationEmail, smtpConfigured } from '../lib/email-verification.js';
import { PasswordResetService, TokenException } from '../services/password-reset.js';
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  isPasswordStale,
  needsRefresh,
  passwordVersion,
  signSession,
  toSessionUser,
  verifySession,
  type SessionClaims,
  type SessionUser,
} from '../lib/session.js';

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
  password: string | null;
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
  const token = await signSession(sessionUser, user.password); // 비밀번호 지문을 넣어 변경 시 폐기되게 한다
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
    // 비밀번호가 바뀐 토큰은 갱신 시점까지 기다리지 않고 즉시 폐기한다.
    if (claims.pwd) {
      const current = await prisma.user.findUnique({ where: { id: claims.id }, select: { password: true } });
      if (!current || isPasswordStale(claims, current.password)) {
        deleteCookie(c, SESSION_COOKIE, { path: '/' });
        return c.json({});
      }
    }
    return c.json(sessionPayload(toSessionUser(claims), claims.exp));
  }

  // 1시간 경과 또는 만료 임박: DB에서 최신 역할/플랜/정지 상태를 재조회한다.
  const dbUser = await prisma.user.findUnique({ where: { id: claims.id } });
  if (!dbUser || dbUser.status === 'SUSPENDED' || isPasswordStale(claims, dbUser.password)) {
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({});
  }

  const refreshed = fromDbUser(dbUser);
  const newToken = await signSession(refreshed, dbUser.password);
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


/** 비밀번호 복잡도: 8자 이상 + 영문자 + 숫자 포함 */
function isPasswordAcceptable(password: string): boolean {
  if (password.length < 8) return false;
  return /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
}

auth.post('/register', async (c) => {
  try {
    const body = await c.req.json();
    const { name, companyName, email, password } = body;

    // 필수 필드 검증 (이름 / 회사명 중 최소 1개)
    if (!email || !password) {
      return c.json({ message: '이메일과 비밀번호를 입력해주세요.' }, 400);
    }
    if (!name && !companyName) {
      return c.json({ message: '이름 또는 회사명을 입력해주세요.' }, 400);
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return c.json({ message: '올바른 이메일 주소를 입력해주세요.' }, 400);
    }

    if (!isPasswordAcceptable(password)) {
      return c.json(
        { message: '비밀번호는 최소 8자 이상이며, 영문자와 숫자를 모두 포함해야 합니다.' },
        400,
      );
    }

    // 이메일 중복 확인
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return c.json({ message: '이미 사용 중인 이메일입니다.' }, 409);
    }

    const smtp = smtpConfigured();

    // 비밀번호 해시화 후 유저 생성 — SMTP 미설정 환경에서는 검증 메일을 보낼 수 없으므로 즉시 인증 처리한다.
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: name?.trim() || null,
        company: companyName?.trim() || null,
        email: normalizedEmail,
        password: hashedPassword,
        role: 'USER',
        plan: 'FREE',
        emailVerified: smtp ? null : new Date(),
      },
    });

    let requiresEmailVerification = false;
    if (smtp) {
      try {
        await sendVerificationEmail(normalizedEmail, user.name);
        requiresEmailVerification = true;
      } catch (mailError) {
        // 이메일 발송 실패 시 계정이 잠기지 않도록 인증 처리하고 로그를 남긴다.
        console.error('[Register] 인증 메일 발송 실패 — 즉시 인증으로 전환:', mailError);
        await prisma.user.update({ where: { id: user.id }, data: { emailVerified: new Date() } });
      }
    } else {
      console.warn('[Register] SMTP 미설정 — 이메일 검증 없이 가입을 허용합니다. 프로덕션에서는 SMTP를 설정하세요.');
    }

    sendTelegramAlert(
      `🎉 <b>신규 회원가입</b>\n\n👤 이름: ${name || '-'}\n🏢 회사명: ${companyName || '-'}\n📧 이메일: ${normalizedEmail}\n🆔 ID: ${user.id}\n\n⏱ ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`
    ).catch(() => {});

    return c.json(
      {
        message: requiresEmailVerification
          ? '회원가입이 완료되었습니다. 이메일로 발송된 인증 링크를 확인해주세요.'
          : '회원가입이 완료되었습니다.',
        requiresLogin: true,
        requiresEmailVerification,
        userId: user.id,
      },
      201,
    );
  } catch (error) {
    console.error('Registration error:', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

/**
 * GET /api/auth/verify-email?token=...&email=...
 * 가입 확인 이메일의 인증 링크 처리 → 인증 완료 후 /auth/login 으로 리다이렉트.
 */
auth.get('/verify-email', async (c) => {
  const origin = new URL(c.req.url).origin;
  const token = c.req.query('token');
  const email = c.req.query('email')?.trim().toLowerCase();

  const fail = (reason: string) =>
    c.redirect(`${origin}/auth/verify-email?error=${reason}`, 307);

  if (!token || !email) {
    return fail('invalid');
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const identifier = `verify:${email}`;

  const record = await prisma.verificationToken.findUnique({
    where: { token: hashedToken },
  });

  if (!record || record.identifier !== identifier) {
    return fail('invalid');
  }

  if (record.expires < new Date()) {
    await prisma.verificationToken.delete({ where: { token: hashedToken } }).catch(() => {});
    return fail('expired');
  }

  await prisma.user.update({
    where: { email },
    data: { emailVerified: new Date() },
  });
  await prisma.verificationToken.delete({ where: { token: hashedToken } }).catch(() => {});

  return c.redirect(`${origin}/auth/login?verified=1`, 307);
});

/**
 * POST /api/auth/resend-verification
 * 미인증 사용자를 위한 인증 메일 재발송.
 * 계정 존재 여부를 노출하지 않기 위해 항상 동일한 응답을 반환한다.
 */
auth.post('/resend-verification', async (c) => {
  const GENERIC_RESPONSE = { message: '해당 이메일이 미인증 상태라면 인증 메일이 발송됩니다.' };

  try {
    const { email } = await c.req.json();

    if (!email) {
      return c.json({ message: '이메일을 입력해주세요.' }, 400);
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    if (!smtpConfigured()) {
      console.warn('[Resend Verification] SMTP 미설정 — 발송 불가');
      return c.json(GENERIC_RESPONSE);
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, emailVerified: true },
    });

    // 계정이 없거나 이미 인증됨 → 재발송하지 않지만 응답은 동일하게 (enumeration 방지)
    if (user && !user.emailVerified) {
      try {
        await sendVerificationEmail(normalizedEmail, user.name);
      } catch (mailError) {
        console.error('[Resend Verification] Mail error:', mailError);
      }
    }

    return c.json(GENERIC_RESPONSE);
  } catch (error) {
    console.error('[Resend Verification Error]', error);
    return c.json({ message: '서버 오류' }, 500);
  }
});

auth.post('/reset-password', async (c) => {
  try {
    const body = await c.req.json();
    const { email } = body;

    if (!email) {
      return c.json({ message: '이메일을 입력해주세요.' }, 400);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Return same message for security (don't reveal if email exists)
      return c.json({ message: '비밀번호 재설정 링크가 이메일로 전송되었습니다.' });
    }

    const resetService = new PasswordResetService(prisma);
    await resetService.generateAndStoreToken(user.id);

    return c.json({ message: '비밀번호 재설정 링크가 이메일로 전송되었습니다.' });
  } catch (error) {
    console.error('[Reset Password Error]', error);
    let errorMessage = '서버 오류가 발생했습니다.';

    if (error instanceof TokenException) {
      errorMessage = error.message;
    } else if (error instanceof Error && error.message.includes('User with ID')) {
      errorMessage = '해당 계정이 존재하지 않거나 이메일 주소가 잘못되었습니다.';
    }

    return c.json({ message: errorMessage }, 400);
  }
});

auth.post('/update-password', async (c) => {
  try {
    const { token, newPassword } = await c.req.json();

    if (!token || !newPassword) {
      return c.json({ message: '토큰과 새 비밀번호가 필요합니다.' }, 400);
    }

    if (newPassword.length < 8) {
      return c.json({ message: '비밀번호는 최소 8자 이상이어야 합니다.' }, 400);
    }

    const resetService = new PasswordResetService(prisma);
    const validation = await resetService.validateToken(token);

    if (!validation.valid || !validation.email) {
      return c.json({ message: '유효하지 않거나 만료된 토큰입니다.' }, 400);
    }

    // Update password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { email: validation.email },
      data: { password: hashedPassword },
    });

    // Consume token
    await resetService.consumeToken(token);

    return c.json({ message: '비밀번호가 성공적으로 변경되었습니다.' });
  } catch (error) {
    console.error('[Update Password Error]', error);
    return c.json({ message: '서버 오류가 발생했습니다.' }, 500);
  }
});

auth.delete('/delete-account', requireSession, async (c) => {
  const sessionUser = c.get('user');

  try {
    const body = await c.req.json();
    const { password, confirmDeletion } = body;

    if (!password) {
      return c.json({ message: '비밀번호를 입력해주세요.' }, 400);
    }

    if (!confirmDeletion) {
      return c.json({ message: '계정 삭제 확인을 체크해주세요.' }, 400);
    }

    // Verify password
    const user = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { password: true, email: true, name: true },
    });

    if (!user || !user.password) {
      return c.json({ message: '계정 정보를 찾을 수 없습니다.' }, 404);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return c.json({ message: '비밀번호가 일치하지 않습니다.' }, 400);
    }

    // Perform account deletion in a transaction
    // Note: Subscriptions are preserved (onDelete: Cascade is NOT set on Subscription relation)
    // Other user data will be cascade deleted due to onDelete: Cascade in schema
    await prisma.$transaction(async (tx) => {
      // Log the deletion activity before deleting user
      await tx.activityLog.create({
        data: {
          userId: sessionUser.id,
          type: 'ADMIN_ACTION',
          action: '계정 자진 탈퇴',
          target: `User: ${user.email}`,
        },
      });

      // Delete user - cascade will handle related data
      // Subscriptions are NOT cascade deleted (no onDelete: Cascade in schema)
      await tx.user.delete({
        where: { id: sessionUser.id },
      });
    });

    return c.json({
      message: '계정이 성공적으로 삭제되었습니다. 결제 내역은 법적 보관 의무에 따라 별도 보관됩니다.',
    });
  } catch (error) {
    console.error('[Delete Account Error]', error);
    return c.json({ message: '계정 삭제 중 오류가 발생했습니다.' }, 500);
  }
});

export default auth;
