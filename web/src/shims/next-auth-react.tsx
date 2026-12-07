import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: 'USER' | 'MANAGER' | 'ADMIN';
  plan?: 'FREE' | 'PRO' | 'ENTERPRISE';
  company?: string | null;
  emailVerified?: string | null;
  mustChangePassword?: boolean;
  canInitiateIsmsReview?: boolean;
  isSecurityOfficer?: boolean;
  exp?: number;
  [key: string]: unknown;
}

export interface Session {
  user: SessionUser;
  expires: string;
}

export type SessionStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  data: Session | null;
  status: SessionStatus;
  update: () => Promise<Session | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * signIn(redirect:false) 성공 후 SessionProvider 의 상태를 즉시 갱신하기 위한 훅.
 * (NextAuth 의 signIn 은 세션 쿠키를 갱신하지만 SPA 컨텍스트는 자동 갱신되지 않는다)
 */
let refreshSession: (() => Promise<Session | null>) | null = null;

/** SPA 가 /spa 하위에 배포될 때 콜백 URL 앞에 base path 를 붙인다. */
function withBase(url: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  if (!base || !url.startsWith('/') || url.startsWith(`${base}/`)) return url;
  return `${base}${url}`;
}

async function fetchSession(): Promise<Session | null> {
  try {
    const res = await fetch('/api/auth/session', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.user ? (data as Session) : null;
  } catch {
    return null;
  }
}

async function getCsrfToken(): Promise<string> {
  const res = await fetch('/api/auth/csrf', { credentials: 'include' });
  const data = await res.json();
  return data.csrfToken as string;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Session | null>(null);
  const [status, setStatus] = useState<SessionStatus>('loading');

  const update = useCallback(async () => {
    const session = await fetchSession();
    setData(session);
    setStatus(session ? 'authenticated' : 'unauthenticated');
    return session;
  }, []);

  useEffect(() => {
    void update();
  }, [update]);

  useEffect(() => {
    refreshSession = update;
    return () => {
      if (refreshSession === update) refreshSession = null;
    };
  }, [update]);

  const value = useMemo(() => ({ data, status, update }), [data, status, update]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useSession(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useSession must be used within <SessionProvider>');
  return ctx;
}

export async function getSession(): Promise<Session | null> {
  return fetchSession();
}

export interface SignInOptions {
  callbackUrl?: string;
  redirect?: boolean;
  email?: string;
  password?: string;
  [key: string]: unknown;
}

export interface SignInResult {
  error?: string | null;
  ok: boolean;
  status: number;
  url?: string | null;
}

function submitForm(action: string, fields: Record<string, string>): void {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = action;
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

export async function signIn(provider: string, options: SignInOptions = {}): Promise<SignInResult> {
  const callbackUrl = withBase(options.callbackUrl || '/dashboard');
  const csrfToken = await getCsrfToken();

  if (provider === 'credentials') {
    const body = new URLSearchParams({
      csrfToken,
      email: String(options.email || ''),
      password: String(options.password || ''),
      callbackUrl,
      json: 'true',
    });

    const res = await fetch('/api/auth/callback/credentials', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });

    let url: string | null = null;
    try {
      url = (await res.json())?.url ?? null;
    } catch {
      // NextAuth 가 JSON 을 반환하지 않는 경우 (리다이렉트 폴백)
    }

    if (!res.ok || (url ? /[?&]error=/.test(url) : false)) {
      return { error: 'CredentialsSignin', ok: false, status: res.status, url };
    }

    // SPA 컨텍스트의 세션을 먼저 갱신한 뒤 페이지가 라우팅하도록 한다.
    await refreshSession?.();

    if (options.redirect !== false) window.location.assign(callbackUrl);
    return { error: null, ok: true, status: res.status, url };
  }

  // OAuth: NextAuth signin 엔드포인트로 form POST → provider 로 이동
  submitForm(`/api/auth/signin/${provider}`, { csrfToken, callbackUrl });
  return { error: null, ok: true, status: 200, url: callbackUrl };
}

export async function signOut(options: { callbackUrl?: string; redirect?: boolean } = {}): Promise<void> {
  const callbackUrl = withBase(options.callbackUrl || '/auth/login');
  try {
    const csrfToken = await getCsrfToken();
    await fetch('/api/auth/signout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrfToken, callbackUrl, json: 'true' }),
    });
  } finally {
    if (options.redirect !== false) window.location.assign(callbackUrl);
  }
}
