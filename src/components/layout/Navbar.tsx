'use client';

import Link from '@/lib/router-link';
import { useSession, signOut } from '@/lib/auth-client';
import { Button } from '@/components/ui/Button';

export function Navbar() {
  const { data: session } = useSession();
  const user = session?.user;
  const isAuthenticated = !!user;

  const planLabel =
    user?.plan === 'ENTERPRISE'
      ? 'Enterprise'
      : user?.plan === 'PRO'
        ? 'Pro'
        : 'Free';

  return (
    <nav className="border-b border-white/[0.08] bg-[#09090b]">
      <div className="mx-auto flex h-14 max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 text-white">
            <span className="text-[14px] font-semibold tracking-[-0.045em]">CERT</span>
            <span aria-hidden className="h-3 w-px bg-white/20" />
            <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-white/40">
              Security AI Lab
            </span>
          </Link>
          <span className="hidden border border-white/10 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-white/30 sm:inline">
            Beta
          </span>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/pricing-comparison"
            className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-white/35 transition-colors hover:text-white sm:block"
          >
            요금제
          </Link>
          <Link
            href="/contact"
            className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-white/35 transition-colors hover:text-white sm:block"
          >
            문의
          </Link>

          {isAuthenticated ? (
            <>
              <div className="mr-1 hidden items-center gap-2 sm:flex">
                <span className="max-w-[140px] truncate text-[11px] text-white/40">
                  {user?.name || user?.email}
                </span>
                <span className="border border-white/15 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-white/50">
                  {planLabel}
                </span>
              </div>
              <Link href="/dashboard">
                <Button variant="outline" size="sm">
                  대시보드
                </Button>
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: '/' })}
                className="text-[11px] text-white/35 transition-colors hover:text-white"
              >
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link href="/auth/login">
                <Button variant="outline" size="sm">
                  로그인
                </Button>
              </Link>
              <Link href="/auth/register">
                <Button variant="primary" size="sm">
                  무료 시작하기
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
