'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import { Shield, Mail, Lock, Eye, EyeOff, Loader2, Home } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const rawCallbackUrl = searchParams.get('callbackUrl') || '/dashboard';
  const callbackUrl = decodeURIComponent(rawCallbackUrl).replace(/^(https?:\/\/[^/]+)?\/?/, '/');

  // 이미 로그인한 사용자는 대시보드로 리디렉션
  useEffect(() => {
    if (status === 'authenticated') {
      window.location.href = callbackUrl;
    }
  }, [status, callbackUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('이메일과 비밀번호를 입력해주세요.');
      return;
    }

    setLoading(true);

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        if (result.error === 'CredentialsSignin') {
          setError('이메일 또는 비밀번호가 일치하지 않습니다.');
        } else {
          setError(result.error);
        }
        return;
      }

      if (result?.ok) {
        window.location.href = callbackUrl;
      }
    } catch (err) {
      setError('로그인 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 세션 체크 중일 때 로딩 화면 표시
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <Loader2 className="h-8 w-8 text-cyan-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">로딩 중...</p>
        </div>
      </div>
    );
  }

  // 이미 로그인한 경우 아무것도 렌더링하지 않음 (리디렉션됨)
  if (status === 'authenticated') {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-cyan-400 mb-4">
          <Home className="h-4 w-4" />
          홈으로
        </Link>
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <Shield className="h-10 w-10 text-cyan-500" />
            <span className="text-2xl font-bold text-white">{process.env.NEXT_PUBLIC_BRAND_NAME || 'CERTLAB AI'}</span>
          </Link>
          <h1 className="mt-6 text-2xl font-bold text-white">로그인</h1>
          <p className="mt-2 text-slate-400">보안 전문가가 아니어도 OK — 지금 시작하세요</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg bg-red-950/50 border border-red-900 p-4 text-sm text-red-400">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
                이메일 <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 pl-12 pr-4 py-3 text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-2">
                비밀번호 <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 pl-12 pr-4 py-3 text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  로그인 중...
                </>
              ) : (
                '로그인'
              )}
            </button>
          </form>

          <div className="mt-4 text-center">
            <Link href="/forgot-password" className="text-sm text-slate-400 hover:text-cyan-400 hover:underline">
              비밀번호를 잊으셨나요?
            </Link>
          </div>

          <div className="mt-6 text-center">
            <span className="text-slate-400">아직 계정이 없으신가요? </span>
            <Link href="/register" className="text-cyan-400 hover:text-cyan-300 font-medium">
              회원가입
            </Link>
          </div>
        </div>

        <div className="mt-6 text-center">
          <div className="flex flex-col gap-2 text-sm text-slate-400">
            <Link href="/privacy-policy" className="hover:text-cyan-400 hover:underline">개인정보처리방침</Link>
            <Link href="/cookie-policy" className="hover:text-cyan-400 hover:underline">쿠키 정책</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <Loader2 className="h-8 w-8 text-cyan-500 animate-spin" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
