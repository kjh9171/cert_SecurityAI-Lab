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

/** SPA 가 루트(/)에 서빙되므로 별도 base path 보정이 필요 없다. */
function withBase(url: string): string {
  return url;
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

export async function signIn(provider: string, options: SignInOptions = {}): Promise<SignInResult> {
  const callbackUrl = withBase(options.callbackUrl || '/dashboard');

  if (provider === 'credentials') {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: options.email, password: options.password }),
    });

    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
      return {
        error: payload?.error || payload?.message || 'CredentialsSignin',
        ok: false,
        status: res.status,
        url: null,
      };
    }

    // SPA 컨텍스트의 세션을 먼저 갱신한 뒤 페이지가 라우팅하도록 한다.
    await refreshSession?.();

    if (options.redirect !== false) window.location.assign(callbackUrl);
    return { error: null, ok: true, status: res.status, url: callbackUrl };
  }

  // 소셜 로그인은 지원하지 않는다. 이메일/비밀번호 로그인만 사용한다.
  return { error: 'UnsupportedProvider', ok: false, status: 400, url: null };
}

export async function signOut(options: { callbackUrl?: string; redirect?: boolean } = {}): Promise<void> {
  const callbackUrl = withBase(options.callbackUrl || '/auth/login');
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  } finally {
    if (options.redirect !== false) window.location.assign(callbackUrl);
  }
}
