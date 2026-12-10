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
          <div className="flex h-10 w-10 items-center justify-center border border-[#d1d5db] text-[#1a1a1a]">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <span className="text-xl font-medium tracking-[-0.02em] text-[#1a1a1a]">CERT SecurityAI Lab</span>
        </Link>
        <p className="text-sm text-[#7d7d7d]">KISA 기반 AI 보안 자동 진단 플랫폼</p>
      </div>

      {/* Registered success message */}
      {registered && (
        <div className="mb-4 w-full border border-emerald-500/25 bg-emerald-500/[0.04] p-3 text-center">
          <p className="text-sm font-medium text-emerald-600">회원가입 완료! 로그인해주세요.</p>
        </div>
      )}

      {/* Login form */}
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <div className="space-y-1">
          <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">이메일</label>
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
            <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">비밀번호</label>
            <Link href="/auth/reset-password" className="font-mono text-[10px] text-[#7d7d7d] underline transition-colors duration-300 hover:text-[#10b981]">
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
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] transition-colors duration-300 hover:text-[#10b981]"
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
          <div className="flex items-center gap-2 border border-[#dc2626]/30 p-3 text-sm text-[#dc2626]">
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

      {/* Register CTA */}
      <div className="mt-6 w-full max-w-sm text-center">
        <p className="mb-3 text-sm text-[#7d7d7d]">아직 계정이 없으신가요?</p>
        <Link href="/auth/register">
          <Button variant="outline" className="h-12 w-full text-base">
            무료 회원가입 →
          </Button>
        </Link>
      </div>

      {/* Footer links */}
      <div className="mt-8 flex gap-6 font-mono text-[9px] uppercase tracking-[0.08em] text-[#929292]">
        <Link href="/terms" className="transition-colors duration-300 hover:text-[#10b981]/60">이용약관</Link>
        <Link href="/privacy" className="transition-colors duration-300 hover:text-[#10b981]/60">개인정보처리방침</Link>
        <Link href="/pricing-comparison" className="transition-colors duration-300 hover:text-[#10b981]/60">요금제</Link>
      </div>
    </div>
  );
}

export default function LoginPanel() {
  return (
    <ErrorBoundary>
      <Suspense fallback={
        <div className="flex h-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border border-[#c0c0c0] border-t-transparent" />
        </div>
      }>
        <LoginFormInner />
      </Suspense>
    </ErrorBoundary>
  );
}
