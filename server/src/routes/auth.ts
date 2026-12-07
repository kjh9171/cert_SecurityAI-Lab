import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { readNextAuthSession } from '../lib/nextauth-bridge';
import { requireSession } from '../middleware/auth';
import { sendTelegramAlert } from '../lib/telegram';
import { sendVerificationEmail, smtpConfigured } from '../lib/email-verification';
import { PasswordResetService, TokenException } from '../services/password-reset';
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

/* -------------------------------------------------------------------------- */
/* OAuth 로그인 (Google / GitHub)                                              */
/* -------------------------------------------------------------------------- */

const OAUTH_COOKIE = 'certlab_oauth';
const OAUTH_STATE_TTL_SECONDS = 10 * 60; // 10분

type OAuthProvider = 'google' | 'github';

interface OAuthStatePayload {
  state: string;
  codeVerifier: string | null;
  provider: OAuthProvider;
  callbackUrl: string;
}

interface OAuthProfile {
  email: string | null;
  name: string | null;
  image: string | null;
}

function isOAuthProvider(value: string): value is OAuthProvider {
  return value === 'google' || value === 'github';
}

function oauthSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET (or NEXTAUTH_SECRET) is required');
  return new TextEncoder().encode(secret);
}

/** NEXTAUTH_URL(끝 슬래시 제거) 우선, 없으면 요청 origin. */
function requestOrigin(c: { req: { url: string } }): string {
  const configured = process.env.NEXTAUTH_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  return new URL(c.req.url).origin;
}

/** 상대 경로만 허용해 오픈 리다이렉트를 방지한다. */
function sanitizeCallbackUrl(raw: string | null | undefined): string {
  const fallback = '/dashboard';
  if (!raw || !raw.startsWith('/')) return fallback;
  // '//evil.com' 및 '/\evil.com' (브라우저가 //로 해석) 차단
  if (raw.startsWith('//') || raw.startsWith('/\\')) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback;
  return raw;
}

function oauthProviderConfig(provider: OAuthProvider) {
  return provider === 'google'
    ? {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
      }
    : {
        clientId: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        authorizeUrl: 'https://github.com/login/oauth/authorize',
        tokenUrl: 'https://github.com/login/oauth/access_token',
      };
}

async function verifyOAuthStateCookie(raw: string): Promise<OAuthStatePayload | null> {
  try {
    const { payload } = await jwtVerify(raw, oauthSecretKey(), { algorithms: ['HS256'] });
    if (
      typeof payload.state !== 'string' ||
      typeof payload.callbackUrl !== 'string' ||
      (payload.provider !== 'google' && payload.provider !== 'github') ||
      (payload.codeVerifier != null && typeof payload.codeVerifier !== 'string')
    ) {
      return null;
    }
    return {
      state: payload.state,
      provider: payload.provider,
      codeVerifier: typeof payload.codeVerifier === 'string' ? payload.codeVerifier : null,
      callbackUrl: sanitizeCallbackUrl(payload.callbackUrl),
    };
  } catch {
    return null;
  }
}

async function exchangeOAuthCode(params: {
  tokenUrl: string;
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  codeVerifier?: string | null;
}): Promise<string> {
  const body = new URLSearchParams({
    client_id: params.clientId,
    client_secret: params.clientSecret,
    code: params.code,
    redirect_uri: params.redirectUri,
    grant_type: 'authorization_code',
  });
  if (params.codeVerifier) body.set('code_verifier', params.codeVerifier);

  const res = await fetch(params.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: body.toString(),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => null)) as { access_token?: unknown } | null;
  if (!res.ok || !data || typeof data.access_token !== 'string') {
    throw new Error(`OAuth token exchange failed (status ${res.status})`);
  }
  return data.access_token;
}

async function fetchGoogleProfile(accessToken: string): Promise<OAuthProfile> {
  const res = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => null)) as {
    email?: unknown;
    name?: unknown;
    picture?: unknown;
  } | null;
  if (!res.ok || !data) throw new Error(`Google userinfo failed (status ${res.status})`);
  return {
    email: typeof data.email === 'string' ? data.email : null,
    name: typeof data.name === 'string' ? data.name : null,
    image: typeof data.picture === 'string' ? data.picture : null,
  };
}

async function fetchGithubProfile(accessToken: string): Promise<OAuthProfile> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'certlab-auth',
  };

  const userRes = await fetch('https://api.github.com/user', {
    headers,
    signal: AbortSignal.timeout(10_000),
  });
  const userData = (await userRes.json().catch(() => null)) as {
    email?: unknown;
    name?: unknown;
    login?: unknown;
    avatar_url?: unknown;
  } | null;
  if (!userRes.ok || !userData) throw new Error(`GitHub user fetch failed (status ${userRes.status})`);

  let email = typeof userData.email === 'string' ? userData.email : null;

  // 공개 프로필 이메일이 없을 수 있으므로 /user/emails 에서 primary + verified 를 선택한다.
  const emailsRes = await fetch('https://api.github.com/user/emails', {
    headers,
    signal: AbortSignal.timeout(10_000),
  });
  if (emailsRes.ok) {
    const emails = (await emailsRes.json().catch(() => null)) as
      | Array<{ email?: unknown; primary?: unknown; verified?: unknown }>
      | null;
    if (Array.isArray(emails)) {
      const verified = emails
        .filter((entry) => entry.verified === true && typeof entry.email === 'string')
        .map((entry) => ({ email: entry.email as string, primary: entry.primary === true }));
      const picked = verified.find((entry) => entry.primary) ?? verified[0];
      if (picked) email = picked.email;
    }
  }

  return {
    email,
    name:
      (typeof userData.name === 'string' && userData.name) ||
      (typeof userData.login === 'string' ? userData.login : null),
    image: typeof userData.avatar_url === 'string' ? userData.avatar_url : null,
  };
}

/**
 * GET /api/auth/oauth/:provider?callbackUrl=/dashboard
 * OAuth 시작: state(+Google PKCE)를 서명 JWT 쿠키에 저장하고 provider 인증 페이지로 리다이렉트.
 */
auth.get('/oauth/:provider', async (c) => {
  const origin = requestOrigin(c);
  const providerParam = c.req.param('provider');

  if (!isOAuthProvider(providerParam)) {
    return c.redirect(`${origin}/auth/login?error=OAuthProvider`, 302);
  }

  const config = oauthProviderConfig(providerParam);
  if (!config.clientId || !config.clientSecret) {
    return c.redirect(`${origin}/auth/login?error=OAuthNotConfigured`, 302);
  }

  const callbackUrl = sanitizeCallbackUrl(c.req.query('callbackUrl'));
  const state = crypto.randomBytes(32).toString('base64url');
  // Google 은 PKCE(S256) 필수, GitHub 은 client secret 기반 교환.
  const codeVerifier =
    providerParam === 'google' ? crypto.randomBytes(32).toString('base64url') : null;
  const codeChallenge = codeVerifier
    ? crypto.createHash('sha256').update(codeVerifier).digest('base64url')
    : null;

  try {
    const stateToken = await new SignJWT({ state, codeVerifier, provider: providerParam, callbackUrl })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setIssuedAt()
      .setExpirationTime(Math.floor(Date.now() / 1000) + OAUTH_STATE_TTL_SECONDS)
      .sign(oauthSecretKey());

    const baseCookie = cookieOptions(c);
    setCookie(c, OAUTH_COOKIE, stateToken, {
      ...baseCookie,
      secure: baseCookie.secure || origin.startsWith('https://'),
      maxAge: OAUTH_STATE_TTL_SECONDS,
    });
  } catch (error) {
    console.error(
      '[OAuth] state cookie signing failed:',
      error instanceof Error ? error.message : 'unknown error',
    );
    return c.redirect(`${origin}/auth/login?error=OAuthFailed`, 302);
  }

  const authorizeUrl = new URL(config.authorizeUrl);
  authorizeUrl.searchParams.set('client_id', config.clientId);
  authorizeUrl.searchParams.set('redirect_uri', `${origin}/api/auth/callback/${providerParam}`);
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('state', state);

  if (providerParam === 'google') {
    authorizeUrl.searchParams.set('scope', 'openid email profile');
    authorizeUrl.searchParams.set('code_challenge', codeChallenge as string);
    authorizeUrl.searchParams.set('code_challenge_method', 'S256');
    authorizeUrl.searchParams.set('access_type', 'offline');
    authorizeUrl.searchParams.set('prompt', 'consent');
  } else {
    authorizeUrl.searchParams.set('scope', 'read:user user:email');
  }

  return c.redirect(authorizeUrl.toString(), 302);
});

/**
 * GET /api/auth/callback/:provider
 * OAuth 콜백: state 검증 → code 교환 → 프로필 조회 → 사용자 upsert → 세션 발급.
 */
auth.get('/callback/:provider', async (c) => {
  const origin = requestOrigin(c);
  const providerParam = c.req.param('provider');
  const rawStateCookie = getCookie(c, OAUTH_COOKIE);
  deleteCookie(c, OAUTH_COOKIE, { path: '/' });

  const fail = (reason: 'OAuthState' | 'OAuthEmail' | 'OAuthFailed') =>
    c.redirect(`${origin}/auth/login?error=${reason}`, 302);

  if (!isOAuthProvider(providerParam) || !rawStateCookie) {
    return fail('OAuthState');
  }

  const stateData = await verifyOAuthStateCookie(rawStateCookie);
  const stateParam = c.req.query('state');
  if (!stateData || !stateParam || stateParam !== stateData.state || stateData.provider !== providerParam) {
    return fail('OAuthState');
  }

  // 사용자가 동의를 거부했거나 provider 가 오류를 반환한 경우
  if (c.req.query('error')) {
    return fail('OAuthFailed');
  }

  const code = c.req.query('code');
  const config = oauthProviderConfig(providerParam);
  if (!code || !config.clientId || !config.clientSecret) {
    return fail('OAuthFailed');
  }

  try {
    const accessToken = await exchangeOAuthCode({
      tokenUrl: config.tokenUrl,
      code,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      redirectUri: `${origin}/api/auth/callback/${providerParam}`,
      codeVerifier: stateData.codeVerifier,
    });

    const profile =
      providerParam === 'google'
        ? await fetchGoogleProfile(accessToken)
        : await fetchGithubProfile(accessToken);

    const email = profile.email?.trim().toLowerCase();
    if (!email) {
      return fail('OAuthEmail');
    }

    // NextAuth signIn 콜백과 동일한 upsert 규칙.
    const existingUser = await prisma.user.findUnique({ where: { email } });
    let user = existingUser;
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: profile.name ?? email.split('@')[0],
          image: profile.image,
          role: 'USER',
          plan: 'FREE',
          password: '',
        },
      });
    } else if (profile.image && !user.image) {
      // 기존 사용자의 DB 이름/역할/플랜은 보존하고, 이미지가 없을 때만 채운다.
      await prisma.user
        .update({ where: { id: user.id }, data: { image: profile.image } })
        .catch(() => {});
    }

    if (user.status === 'SUSPENDED') {
      return fail('OAuthFailed');
    }

    const sessionUser = fromDbUser(user);
    const token = await signSession(sessionUser);
    setCookie(c, SESSION_COOKIE, token, cookieOptions(c));

    return c.redirect(`${origin}${sanitizeCallbackUrl(stateData.callbackUrl)}`, 302);
  } catch (error) {
    console.error(
      `[OAuth Callback] ${providerParam} failed:`,
      error instanceof Error ? error.message : 'unknown error',
    );
    return fail('OAuthFailed');
  }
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
