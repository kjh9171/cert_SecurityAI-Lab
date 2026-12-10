'use client';

import { useState, type FormEvent } from 'react';
import Link from '@/lib/router-link';
import { useRouter } from '@/lib/router-navigation';
import { signIn } from '@/lib/auth-client';
import { accessCopy } from '@/data/siteContent';

export default function AccessSection() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [company, setCompany] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const switchMode = (nextIsLogin: boolean) => {
    setIsLogin(nextIsLogin);
    setError('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    if (isLogin) {
      const result = await signIn('credentials', {
        redirect: false,
        email,
        password,
      });

      if (result?.error) {
        setError('이메일 또는 비밀번호가 올바르지 않습니다.');
        setLoading(false);
      } else {
        router.push('/dashboard');
      }
      return;
    }

    if (!company.trim()) {
      setError('회사명/소속을 입력해주세요.');
      setLoading(false);
      return;
    }
    if (!agreeTerms) {
      setError('이용약관과 개인정보처리방침에 동의해주세요.');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: company, companyName: company, email, password }),
      });

      if (response.ok) {
        router.push('/auth/login?registered=true');
      } else {
        const data: unknown = await response.json().catch(() => null);
        const message =
          data && typeof data === 'object' && typeof (data as { message?: unknown }).message === 'string'
            ? (data as { message: string }).message
            : '회원가입에 실패했습니다.';
        setError(message);
        setLoading(false);
      }
    } catch {
      setError('서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
      setLoading(false);
    }
  };

  return (
    <section id="access" className="scroll-mt-[72px] border-t border-white/[0.08]">
      <div className="lp-shell py-20 md:py-32">
        <div className="mb-14 flex items-center justify-between border-b border-white/[0.08] pb-4 md:mb-20">
          <span className="lp-label">{accessCopy.index}</span>
          <span className="lp-label">{accessCopy.label}</span>
        </div>

        <div className="grid gap-12 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-5">
            <h2 className="lp-title lp-keep max-w-[13ch] text-[var(--lp-fg)]">{accessCopy.title}</h2>
            <p className="lp-body lp-keep mt-6 max-w-[40ch] text-[0.9375rem]">{accessCopy.body}</p>
            <p className="lp-label mt-8 text-white/50">{accessCopy.note}</p>
          </div>

          <div id="access-container" className="md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-8">
            <div className="flex items-center gap-6 border-b border-white/[0.08]">
              {[
                { label: '로그인', value: true },
                { label: '회원가입', value: false },
              ].map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => switchMode(tab.value)}
                  aria-pressed={isLogin === tab.value}
                  className={`-mb-px border-b pb-3 text-[13px] transition-colors duration-300 ${
                    isLogin === tab.value
                      ? 'border-white text-white'
                      : 'border-transparent text-white/50 hover:text-white/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {error && (
              <p
                role="alert"
                aria-live="polite"
                className="mt-5 border-l border-[var(--lp-danger)] pl-3 text-[12px] leading-relaxed text-[var(--lp-danger)]"
              >
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
              <div>
                <label htmlFor="access-email" className="lp-label mb-1 block text-white/50">
                  Email
                </label>
                <input
                  id="access-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="lp-field"
                />
              </div>

              <div>
                <div className="mb-1 flex items-baseline justify-between">
                  <label htmlFor="access-password" className="lp-label text-white/50">
                    Password
                  </label>
                  {isLogin && (
                    <Link
                      href="/auth/reset-password"
                      className="lp-underline text-[11px] text-white/50 transition-colors hover:text-white"
                    >
                      비밀번호 찾기
                    </Link>
                  )}
                </div>
                <input
                  id="access-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="lp-field"
                />
              </div>

              {!isLogin && (
                <>
                  <div>
                    <label htmlFor="access-company" className="lp-label mb-1 block text-white/50">
                      Organization
                    </label>
                    <input
                      id="access-company"
                      type="text"
                      required
                      autoComplete="organization"
                      placeholder="회사명 / 소속"
                      value={company}
                      onChange={(event) => setCompany(event.target.value)}
                      className="lp-field"
                    />
                  </div>

                  <label htmlFor="access-terms" className="flex cursor-pointer items-start gap-3">
                    <input
                      id="access-terms"
                      type="checkbox"
                      required
                      checked={agreeTerms}
                      onChange={(event) => setAgreeTerms(event.target.checked)}
                      className="mt-1 h-3.5 w-3.5 shrink-0 accent-[#ededef]"
                    />
                    <span className="lp-keep text-[12px] leading-relaxed text-white/55">
                      <Link href="/terms" target="_blank" rel="noopener noreferrer" className="lp-underline text-white/70 hover:text-white">
                        이용약관
                      </Link>{' '}
                      및{' '}
                      <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="lp-underline text-white/70 hover:text-white">
                        개인정보처리방침
                      </Link>
                      에 동의합니다.
                    </span>
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="lp-btn lp-btn-solid group w-full"
              >
                {loading ? '처리 중' : isLogin ? '로그인' : '회원가입'}
                <span aria-hidden className="lp-arrow text-[13px] leading-none">→</span>
              </button>
            </form>

          </div>
        </div>
      </div>
    </section>
  );
}
