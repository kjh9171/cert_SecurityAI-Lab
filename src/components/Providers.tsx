'use client';
import { useEffect, useRef } from 'react';
import { SessionProvider, useSession } from 'next-auth/react';

/**
 * 세션 클레임 자동 리프레시
 * - JWT의 exp 클레임이 5분 이내로 만료되면 update()를 호출해 세션 쿠키를
 *   재발급한다 (next-auth v4의 trigger:'update' → jwt 콜백이 DB에서 최신 클레임
 *   (플랜/역할/정지 상태/…) 을 재조회).
 * - 결제 승인·플랜 변경·관리자 제재 직후 재로그인 없이 반영되도록 하는 핵심 UX.
 */
function SessionRefresher() {
  const { data: session, update } = useSession();
  const refreshingRef = useRef(false);
  const lastAttemptAtRef = useRef(0);

  useEffect(() => {
    const user = session?.user as { exp?: number } | undefined;
    if (!user) return;
    const now = Date.now();
    const exp = typeof user.exp === 'number' ? user.exp : 0;
    const stale = !exp || exp < now + 5 * 60 * 1000;
    if (!stale) return;
    if (refreshingRef.current) return;
    if (now - lastAttemptAtRef.current < 30 * 1000) return; // 30s throttle
    refreshingRef.current = true;
    lastAttemptAtRef.current = now;
    void update()
      .catch(() => {})
      .finally(() => {
        refreshingRef.current = false;
      });
  }, [session?.user, update]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SessionRefresher />
      {children}
    </SessionProvider>
  );
}
