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
    <nav className="border-b border-default bg-white">
      <div className="mx-auto flex h-14 max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 text-primary">
            <span className="text-[14px] font-bold tracking-[-0.045em] text-accent">CERT</span>
            <span aria-hidden className="h-3 w-px border-hover" />
            <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-secondary">
              Security AI Lab
            </span>
          </Link>
          <span className="hidden border border-default px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.1em] text-muted sm:inline">
            Beta
          </span>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/pricing-comparison"
            className="hidden font-mono text-[12px] uppercase tracking-[0.12em] text-safe transition-colors hover:text-accent sm:block"
          >
            요금제
          </Link>
          <Link
            href="/contact"
            className="hidden font-mono text-[12px] uppercase tracking-[0.12em] text-safe transition-colors hover:text-accent sm:block"
          >
            문의
          </Link>

          {isAuthenticated ? (
            <>
              <div className="mr-1 hidden items-center gap-2 sm:flex">
                <span className="max-w-[140px] truncate text-[12px] text-secondary">
                  {user?.name || user?.email}
                </span>
                <span className="border border-hover px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-secondary">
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
                className="text-[12px] text-safe transition-colors hover:text-accent"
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
