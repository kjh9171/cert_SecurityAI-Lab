'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from '@/lib/router-navigation';
import Link from '@/lib/router-link';
import { Button } from '@/components/ui/Button';

const inputClass =
  'mt-2 w-full border border-white/[0.08] bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/20 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:border-white/50 focus:outline-none';

const fieldLabelClass = 'text-[11px] font-medium tracking-[0.02em] text-[#A1A1AA]';

function NewPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams?.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('유효하지 않은 접근입니다. 비밀번호 재설정 링크를 확인해주세요.');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setError('');
    if (password.length < 8) {
      setError('비밀번호는 최소 8자 이상이어야 합니다.');
      return;
    }
    if (password !== confirmPassword) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/update-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });

      const data = await res.json();
      if (res.ok) {
        setSuccess(true);
      } else {
        setError(data.message || '비밀번호 변경에 실패했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다.');
    }
    setLoading(false);
  };

  if (success) {
    return (
      <div className="flex min-h-screen flex-col bg-[#09090B] text-[#EDEDEF]">
        <header className="flex items-center justify-between gap-6 border-b border-white/[0.08] px-6 py-5 sm:px-10">
          <Link href="/" className="text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
            CERT SecurityAI Lab
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(04) New password</span>
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-16">
          <div className="w-full max-w-[420px] break-keep">
            <div className="flex h-12 w-12 items-center justify-center border border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-400">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            </div>
            <h2 className="mt-8 text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">비밀번호가 변경되었습니다</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">새 비밀번호로 로그인해주세요.</p>
            <Link href="/auth/login" className="mt-8 block">
              <Button variant="primary" className="w-full">
                로그인하러 가기
              </Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#09090B] text-[#EDEDEF]">
      <header className="flex items-center justify-between gap-6 border-b border-white/[0.08] px-6 py-5 sm:px-10">
        <Link href="/" className="text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
          CERT SecurityAI Lab
        </Link>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(04) New password</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px] break-keep">
          <h2 className="mt-4 text-[2rem] font-medium leading-none tracking-[-0.03em]">새 비밀번호 설정</h2>
          <p className="mt-3 text-sm text-[#A1A1AA]">안전한 새 비밀번호를 입력해주세요.</p>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 border border-red-500/20 bg-red-500/[0.06] px-3 py-2.5 text-[13px] leading-relaxed text-red-400"
            >
              <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <label className="block">
              <span className={fieldLabelClass}>새 비밀번호</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상 입력"
                minLength={8}
                required
                autoComplete="new-password"
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className={fieldLabelClass}>새 비밀번호 확인</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="비밀번호 재입력"
                required
                autoComplete="new-password"
                className={inputClass}
              />
            </label>

            <Button type="submit" className="h-12 w-full text-[13px] tracking-[0.02em]" isLoading={loading}>
              비밀번호 변경 완료
            </Button>
          </form>

          <div className="mt-6 border-t border-white/[0.08] pt-4">
            <Link
              href="/auth/login"
              className="text-[13px] text-[#A1A1AA] underline underline-offset-4 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-[#EDEDEF]"
            >
              ← 로그인으로 돌아가기
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function NewPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#09090B]">
          <div className="h-6 w-6 animate-spin rounded-full border border-white/20 border-t-white" />
        </div>
      }
    >
      <NewPasswordForm />
    </Suspense>
  );
}
