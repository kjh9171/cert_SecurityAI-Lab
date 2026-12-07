'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/router-navigation';
import { Button } from '@/app/(app)/ui/Button';

const inputClass =
  'mt-2 w-full border border-white/[0.08] bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/20 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:border-white/50 focus:outline-none';

const fieldLabelClass = 'text-[11px] font-medium tracking-[0.02em] text-[#A1A1AA]';

function ChangePasswordForm() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!currentPassword) {
      setError('현재 비밀번호를 입력해주세요.');
      setLoading(false);
      return;
    }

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
      const res = await fetch('/api/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword: password }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => router.push('/dashboard'), 2000);
      } else {
        setError(data.message || '오류가 발생했습니다.');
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
          <span className="text-[13px] font-medium tracking-[-0.01em]">CERT SecurityAI Lab</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(07) Change password</span>
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-16">
          <div className="w-full max-w-[420px] break-keep">
            <div className="flex h-12 w-12 items-center justify-center border border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-400">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="mt-8 text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">비밀번호 변경 완료</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">대시보드로 이동합니다...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#09090B] text-[#EDEDEF]">
      <header className="flex items-center justify-between gap-6 border-b border-white/[0.08] px-6 py-5 sm:px-10">
        <span className="text-[13px] font-medium tracking-[-0.01em]">CERT SecurityAI Lab</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(07) Change password</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px] break-keep">
          <h1 className="mt-4 text-[2rem] font-medium leading-none tracking-[-0.03em]">비밀번호 변경</h1>
          <p className="mt-3 text-sm text-[#A1A1AA]">현재 비밀번호와 새 비밀번호를 입력해주세요.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <label className="block">
              <span className={fieldLabelClass}>현재 비밀번호</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="현재 비밀번호 입력"
                required
                className={inputClass}
              />
            </label>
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

export default function ChangePassword() {
  return <ChangePasswordForm />;
}
