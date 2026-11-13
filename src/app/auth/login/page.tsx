'use client';
import { useState, Suspense, useEffect } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { AuthBackground } from '@/components/auth/AuthBackground';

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
    <div className="min-h-screen flex relative">
      <AuthBackground />

      {/* Left: Branding Panel (40%) */}
      <div className="hidden lg:flex lg:w-[40%] flex-col relative overflow-hidden bg-gradient-to-br from-[#0A1628]/80 to-[#0F1E3D]/80 backdrop-blur-sm border-r border-cyan-500/10">
        <div
          className="absolute bottom-0 right-0 w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-[100px]"
          style={{ animation: 'blob-drift 20s ease-in-out infinite' }}
        />
        <div
          className="absolute top-10 left-0 w-[240px] h-[240px] bg-indigo-500/10 rounded-full blur-[90px]"
          style={{ animation: 'blob-drift 26s ease-in-out infinite reverse' }}
        />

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
                CERT SecurityAI Lab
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
      <div className="flex-1 flex items-center justify-center px-8 py-12 relative">
        <div className="glass-premium auth-glass rounded-3xl w-full max-w-md p-8 sm:p-10">
          {/* Logo */}
          <Link href="/" className="inline-flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-white tracking-tight">CERT SecurityAI Lab</span>
          </Link>

          <h2 className="text-white text-2xl font-bold">로그인</h2>
          <p className="text-slate-400 text-sm mt-1 mb-6">계정에 로그인하여 보안 진단을 시작하세요.</p>

          {/* Registered / Verified success message */}
          {verified && (
            <div className="w-full mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center">
              <p className="text-emerald-400 text-sm font-medium">✅ 이메일 인증이 완료되었습니다. 로그인해주세요.</p>
            </div>
          )}
          {registered && !verified && (
            <div className="w-full mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center">
              <p className="text-emerald-400 text-sm font-medium">✅ 회원가입이 완료되었습니다. 안내에 따라 로그인해주세요.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="이메일"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@company.com"
              required
              autoComplete="email"
            />
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-400">비밀번호</label>
                <Link href="/auth/reset-password" className="text-[10px] text-cyan-400 hover:underline">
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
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

            {error && (
              <div className="text-sm text-red-400 bg-red-500/10 p-3 rounded-lg border border-red-500/20 flex items-center gap-2">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}

            <Button type="submit" className="w-full h-12 text-base" isLoading={loading}>
              로그인
            </Button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-800" />
            <span className="text-xs text-slate-500">또는</span>
            <div className="flex-1 h-px bg-slate-800" />
          </div>

          {/* OAuth Buttons */}
          <div className="space-y-3">
            <button
              onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
              className="w-full h-12 flex items-center justify-center gap-3 bg-white border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-colors"
              type="button"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Google로 계속하기
            </button>
          </div>

          {/* Register CTA */}
          <div className="text-center">
            <p className="text-sm text-slate-400 mb-3">아직 계정이 없으신가요?</p>
            <Link href="/auth/register">
              <Button variant="outline" className="w-full h-12 text-base">
                무료 회원가입 →
              </Button>
            </Link>
          </div>

          {/* Footer links */}
          <div className="mt-8 flex justify-center gap-6 text-[10px] text-slate-600">
            <Link href="/terms" className="hover:text-slate-400 transition">이용약관</Link>
            <Link href="/privacy" className="hover:text-slate-400 transition">개인정보처리방침</Link>
            <Link href="/pricing-comparison" className="hover:text-slate-400 transition">요금제</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function LoginPageFallback() {
  return (
    <div className="min-h-screen bg-[#080B11] flex flex-col items-center justify-center px-8">
      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mb-4 shadow-lg shadow-cyan-500/20">
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      </div>
      <div className="w-8 h-8 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin mb-4" />
      <p className="text-slate-400 text-sm">로딩 중...</p>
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
