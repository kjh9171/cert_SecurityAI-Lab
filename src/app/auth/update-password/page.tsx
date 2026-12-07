'use client';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from '@/lib/router-navigation';
import { Button } from '@/components/ui/Button';
import Link from '@/lib/router-link';

const inputClass =
  'mt-2 w-full border border-white/[0.08] bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/20 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:border-white/50 focus:outline-none';

const fieldLabelClass = 'text-[11px] font-medium tracking-[0.02em] text-[#A1A1AA]';

function UpdatePasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams?.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (password !== confirm) {
      setError('비밀번호가 일치하지 않습니다.');
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError('비밀번호는 최소 8자 이상이어야 합니다.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/update-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => router.push('/auth/login'), 2000);
      } else {
        setError(data.message || '오류가 발생했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다.');
    }
    setLoading(false);
  };

  if (!token) {
    return (
      <div className="flex min-h-screen flex-col bg-[#09090B] text-[#EDEDEF]">
        <header className="flex items-center justify-between gap-6 border-b border-white/[0.08] px-6 py-5 sm:px-10">
          <Link href="/" className="text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
            CERT SecurityAI Lab
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(06) Update password</span>
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-16">
          <div className="w-full max-w-[420px] break-keep">
            <div className="flex h-12 w-12 items-center justify-center border border-red-500/20 bg-red-500/[0.06] text-red-400">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
            <h1 className="mt-8 text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">유효하지 않은 접근</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">비밀번호 재설정 링크가 올바르지 않습니다.</p>
            <div className="mt-8 border-t border-white/[0.08] pt-6">
              <Link href="/auth/reset-password">
                <Button variant="primary">다시 요청하기</Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-screen flex-col bg-[#09090B] text-[#EDEDEF]">
        <header className="flex items-center justify-between gap-6 border-b border-white/[0.08] px-6 py-5 sm:px-10">
          <Link href="/" className="text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
            CERT SecurityAI Lab
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(06) Update password</span>
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-16">
          <div className="w-full max-w-[420px] break-keep">
            <div className="flex h-12 w-12 items-center justify-center border border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-400">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="mt-8 text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">비밀번호 변경 완료</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">로그인 페이지로 이동합니다...</p>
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
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(06) Update password</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px] break-keep">
          <h1 className="mt-4 text-[2rem] font-medium leading-none tracking-[-0.03em]">새 비밀번호 설정</h1>
          <p className="mt-3 text-sm text-[#A1A1AA]">새로운 비밀번호를 입력해주세요.</p>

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
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className={fieldLabelClass}>비밀번호 확인</span>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="비밀번호를 다시 입력"
                required
                className={inputClass}
              />
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 border border-red-500/20 bg-red-500/[0.06] px-3 py-2.5 text-[13px] leading-relaxed text-red-400"
              >
                <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}

            <Button type="submit" className="h-12 w-full text-[13px] tracking-[0.02em]" isLoading={loading}>
              비밀번호 변경
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function UpdatePassword() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#09090B] text-sm text-[#A1A1AA]">
          Loading...
        </div>
      }
    >
      <UpdatePasswordForm />
    </Suspense>
  );
}
