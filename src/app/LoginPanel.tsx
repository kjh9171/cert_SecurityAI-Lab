'use client';
import { useState, Suspense } from 'react';
import { signIn } from '@/lib/auth-client';
import { useRouter, useSearchParams } from '@/lib/router-navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import Link from '@/lib/router-link';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams?.get('registered');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await signIn('credentials', {
      redirect: false,
      email,
      password,
    });

    if (res?.error) {
      setError('이메일 또는 비밀번호가 올바르지 않습니다.');
      setLoading(false);
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-center break-keep px-8 py-12">
      {/* Logo */}
      <div className="mb-8 text-center">
        <Link href="/" className="mb-2 inline-flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center border border-white/20 text-white">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <span className="text-xl font-medium tracking-[-0.02em] text-[#ededef]">CERT SecurityAI Lab</span>
        </Link>
        <p className="text-sm text-white/35">KISA 기반 AI 보안 자동 진단 플랫폼</p>
      </div>

      {/* Registered success message */}
      {registered && (
        <div className="mb-4 w-full border border-emerald-500/25 bg-emerald-500/[0.04] p-3 text-center">
          <p className="text-sm font-medium text-emerald-400">회원가입 완료! 로그인해주세요.</p>
        </div>
      )}

      {/* Login form */}
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <div className="space-y-1">
          <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/35">이메일</label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@company.com"
            required
            autoComplete="email"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/35">비밀번호</label>
            <Link href="/auth/reset-password" className="font-mono text-[10px] text-white/35 underline transition-colors duration-300 hover:text-white">
              비밀번호 찾기
            </Link>
          </div>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호 입력"
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 transition-colors duration-300 hover:text-white"
              aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 표시'}
            >
              {showPassword ? (
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 border border-[#e5484d]/30 p-3 text-sm text-[#f87171]">
            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        <Button type="submit" className="h-12 w-full text-base" isLoading={loading}>
          로그인
        </Button>
      </form>

      {/* Divider */}
      <div className="my-6 flex w-full max-w-sm items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/25">또는</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      {/* OAuth Buttons */}
      <div className="w-full max-w-sm space-y-3">
        <button
          onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
          className="flex h-12 w-full items-center justify-center gap-3 border border-white/20 bg-[#ededef] font-medium text-[#09090b] transition-colors duration-300 hover:bg-white"
          type="button"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Google로 계속하기
        </button>
      </div>

      {/* Register CTA */}
      <div className="w-full max-w-sm text-center">
        <p className="mb-3 text-sm text-white/35">아직 계정이 없으신가요?</p>
        <Link href="/auth/register">
          <Button variant="outline" className="h-12 w-full text-base">
            무료 회원가입 →
          </Button>
        </Link>
      </div>

      {/* Footer links */}
      <div className="mt-8 flex gap-6 font-mono text-[9px] uppercase tracking-[0.08em] text-white/25">
        <Link href="/terms" className="transition-colors duration-300 hover:text-white/60">이용약관</Link>
        <Link href="/privacy" className="transition-colors duration-300 hover:text-white/60">개인정보처리방침</Link>
        <Link href="/pricing-comparison" className="transition-colors duration-300 hover:text-white/60">요금제</Link>
      </div>
    </div>
  );
}

export default function LoginPanel() {
  return (
    <ErrorBoundary>
      <Suspense fallback={
        <div className="flex h-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border border-white/30 border-t-transparent" />
        </div>
      }>
        <LoginFormInner />
      </Suspense>
    </ErrorBoundary>
  );
}
