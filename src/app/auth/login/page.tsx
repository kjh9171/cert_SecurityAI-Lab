'use client';
import { useState, Suspense, useEffect } from 'react';
import { signIn } from '@/lib/auth-client';
import { useRouter, useSearchParams } from '@/lib/router-navigation';
import Link from '@/lib/router-link';
import { Button } from '@/components/ui/Button';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

const inputClass =
  'mt-2 w-full border border-white/[0.08] bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/20 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:border-white/50 focus:outline-none';

const fieldLabelClass = 'text-[11px] font-medium tracking-[0.02em] text-[#A1A1AA]';

const googleButtonClass =
  'flex h-11 w-full items-center justify-center gap-3 border border-white/[0.18] bg-transparent text-[13px] text-[#EDEDEF] transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-white hover:bg-white/[0.04] focus:outline-none focus-visible:ring-1 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]';

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams?.get('registered');
  const verified = searchParams?.get('verified');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!password) {
      setError('비밀번호를 입력해주세요.');
      setLoading(false);
      return;
    }

    try {
      const res = await signIn('credentials', {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        setError(res.error === 'CredentialsSignin' ? '이메일 또는 비밀번호가 올바르지 않습니다.' : '로그인 실패');
        setLoading(false);
      } else if (res?.ok) {
        router.push('/dashboard');
      } else {
        setError('로그인 처리 중 오류가 발생했습니다.');
        setLoading(false);
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('서버 오류: ' + (process.env.NODE_ENV === 'development' ? String(err) : '로그인 실패'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#EDEDEF] lg:grid lg:grid-cols-12">
      {/* Left: Editorial Panel */}
      <aside className="relative hidden border-r border-white/[0.08] lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12 xl:px-16">
        <div className="flex items-center justify-between gap-6">
          <Link href="/" className="text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
            CERT SecurityAI Lab
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">v2.0</span>
        </div>

        <div className="break-keep py-16">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">Security operations</p>
          <h1 className="mt-6 max-w-[16ch] text-[3.25rem] font-medium leading-[0.95] tracking-[-0.03em] text-[#EDEDEF] xl:text-[4rem]">
            보안 진단을 위한 단일한 작업 공간.
          </h1>
          <p className="mt-6 max-w-[34ch] text-sm leading-relaxed text-[#A1A1AA]">
            KISA 기반 취약점 분석부터 ISMS-P 매핑, AI 보고서까지 한 흐름으로.
          </p>

          <ul className="mt-12 border-t border-white/[0.08]">
            {[
              'KISA 기반 취약점 분석',
              'ISMS-P 80개 항목 자동 매핑',
              'AI 기반 즉시 보고서',
            ].map((feature, index) => (
              <li
                key={feature}
                className="flex items-baseline justify-between gap-6 border-b border-white/[0.08] py-4 text-sm text-[#A1A1AA]"
              >
                <span>{feature}</span>
                <span className="font-mono text-[10px] tracking-[0.14em] text-[#7B7B7D]">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">
          © 2026 CERT SecurityAI Lab
        </p>
      </aside>

      {/* Right: Form Panel */}
      <main className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10 lg:col-span-7 lg:min-h-0 lg:px-16 xl:px-24">
        <div className="w-full max-w-[400px]">
          <Link
            href="/"
            className="mb-10 inline-flex items-center gap-2 text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF] lg:hidden"
          >
            CERT SecurityAI Lab
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">2.0</span>
          </Link>

          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(01) Access</p>
          <h2 className="mt-4 text-[2rem] font-medium leading-none tracking-[-0.03em]">로그인</h2>
          <p className="mt-3 text-sm text-[#A1A1AA] break-keep">계정에 로그인하여 보안 진단을 시작하세요.</p>

          {verified && (
            <div className="mt-6 border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2.5 text-[13px] leading-relaxed text-emerald-400 break-keep">
              이메일 인증이 완료되었습니다. 로그인해주세요.
            </div>
          )}
          {registered && !verified && (
            <div className="mt-6 border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2.5 text-[13px] leading-relaxed text-emerald-400 break-keep">
              회원가입이 완료되었습니다. 안내에 따라 로그인해주세요.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="login-email" className={fieldLabelClass}>
                이메일
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@company.com"
                required
                autoComplete="email"
                className={inputClass}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="login-password" className={fieldLabelClass}>
                  비밀번호
                </label>
                <Link
                  href="/auth/reset-password"
                  className="text-[11px] text-[#7B7B7D] underline underline-offset-4 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-[#EDEDEF]"
                >
                  비밀번호 찾기
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  required
                  autoComplete="current-password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 표시'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7B7B7D] transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-[#EDEDEF] focus:outline-none focus-visible:text-[#EDEDEF]"
                >
                  {showPassword ? (
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 border border-red-500/20 bg-red-500/[0.06] px-3 py-2.5 text-[13px] leading-relaxed text-red-400 break-keep"
              >
                <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}

            <Button type="submit" className="h-12 w-full text-[13px] tracking-[0.02em]" isLoading={loading}>
              로그인
            </Button>
          </form>

          {/* Divider */}
          <div className="my-8 flex items-center gap-4">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">또는</span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          {/* OAuth Buttons */}
          <button
            onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
            className={googleButtonClass}
            type="button"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Google로 계속하기
          </button>

          {/* Register CTA */}
          <div className="mt-8 text-center">
            <p className="mb-3 text-sm text-[#A1A1AA]">아직 계정이 없으신가요?</p>
            <Link href="/auth/register">
              <Button variant="outline" className="h-11 w-full text-[13px]">
                무료 회원가입 →
              </Button>
            </Link>
          </div>

          {/* Footer links */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-white/[0.08] pt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">
            <Link href="/terms" className="transition-colors duration-300 hover:text-[#EDEDEF]">
              이용약관
            </Link>
            <Link href="/privacy" className="transition-colors duration-300 hover:text-[#EDEDEF]">
              개인정보처리방침
            </Link>
            <Link href="/pricing-comparison" className="transition-colors duration-300 hover:text-[#EDEDEF]">
              요금제
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

function LoginPageFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#09090B] px-8">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">CERT SecurityAI Lab</p>
      <div className="h-6 w-6 animate-spin rounded-full border border-white/20 border-t-white" />
      <p className="text-sm text-[#A1A1AA]">로딩 중...</p>
    </div>
  );
}

export default function LoginPage() {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = '로그인 | CERT SecurityAI Lab';
    }
  }, []);

  return (
    <ErrorBoundary>
      <Suspense fallback={<LoginPageFallback />}>
        <LoginFormInner />
      </Suspense>
    </ErrorBoundary>
  );
}
