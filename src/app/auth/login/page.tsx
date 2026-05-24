'use client';

import { useState, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import Link from 'next/link';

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
    <div className="flex flex-col w-full max-w-sm mx-auto">
      {/* Logo */}
      <Link href="/" className="inline-flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <span className="text-xl font-bold text-white tracking-tight">CERT SecuAudit</span>
      </Link>

      <h2 className="text-white text-2xl font-bold">로그인</h2>
      <p className="text-slate-400 text-sm mt-1 mb-6">계정에 접속하세요</p>

      {/* Registered success */}
      {registered && (
        <div className="w-full mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center">
          <p className="text-emerald-400 text-sm font-medium">✅ 회원가입 완료! 로그인해주세요.</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-red-400 text-sm flex items-center gap-2">
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-slate-400 mb-1.5 font-medium">이메일</label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@company.com"
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm text-slate-400 font-medium">비밀번호</label>
            <Link href="/auth/reset-password" className="text-cyan-400 text-xs hover:text-cyan-300 transition-colors">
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
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <Button type="submit" className="w-full h-12 text-base" isLoading={loading}>
          로그인
        </Button>
      </form>

      {/* Divider */}
      <div className="my-6 flex items-center gap-3">
        <div className="flex-1 h-px bg-[rgba(255,255,255,0.06)]" />
        <span className="text-xs text-slate-500">또는</span>
        <div className="flex-1 h-px bg-[rgba(255,255,255,0.06)]" />
      </div>

      {/* Register CTA */}
      <p className="text-sm text-slate-500 text-center">
        계정이 없으신가요?{' '}
        <Link href="/auth/register" className="text-cyan-400 hover:text-cyan-300 transition-colors font-medium">
          무료 회원가입
        </Link>
      </p>
    </div>
  );
}

function LoginForm() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
      </div>
    }>
      <LoginFormInner />
    </Suspense>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#0A0E1A] flex">
      {/* Left: Branding Panel (40%) */}
      <div className="hidden lg:flex lg:w-[40%] flex-col relative overflow-hidden bg-gradient-to-br from-[#0A1628] to-[#0F1E3D] border-r border-[rgba(0,212,255,0.1)]">
        {/* Background glow */}
        <div className="absolute bottom-0 right-0 w-[300px] h-[300px] bg-cyan-500/5 rounded-full blur-[100px]" />

        <div className="relative z-10 flex flex-col justify-center px-12 h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center">
              <svg className="w-7 h-7 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <div>
              <span
                className="text-white text-3xl font-bold tracking-tight"
                style={{ fontFamily: "'Rajdhani', sans-serif" }}
              >
                CERT SecuAudit
              </span>
              <sup className="text-[10px] text-cyan-400 bg-cyan-400/20 px-1.5 rounded font-semibold ml-1">2.0</sup>
            </div>
          </div>

          {/* Feature list */}
          <div className="space-y-4">
            {[
              'KISA 기반 취약점 분석',
              'ISMS-P 80개 항목 자동 매핑',
              'AI 기반 즉시 보고서',
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-3 text-slate-400 text-sm">
                <svg className="w-5 h-5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {feature}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Form Panel (60%) */}
      <div className="flex-1 flex items-center justify-center px-8 py-12">
        <LoginForm />
      </div>

      {/* Mobile: full screen form */}
      <div className="lg:hidden fixed inset-0 overflow-y-auto bg-[#0A0E1A]">
        <div className="min-h-screen flex items-center justify-center p-6">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
