'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import Link from 'next/link';

export default function ResetPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setSent(true);
      } else {
        setError(data.message || '오류가 발생했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다.');
    }
    setLoading(false);
  };

  if (sent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-bg px-4">
        <div className="max-w-md w-full bg-surface border border-white/10 p-8 rounded-xl shadow-soft text-center">
          <div className="w-16 h-16 bg-cyan-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-white mb-2">이메일 발송 완료</h1>
          <p className="text-sm text-slate-400 mb-6">
            비밀번호 재설정 링크가 <span className="text-cyan-400">{email}</span>로 전송되었습니다.
            이메일을 확인해주세요.
          </p>
          <Link href="/auth/login">
            <Button variant="outline">로그인으로 돌아가기</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-bg px-4">
      <div className="max-w-md w-full bg-surface border border-white/10 p-8 rounded-xl shadow-soft">
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-bold text-cyan-400 inline-block mb-2">
            🔒 CERT SecuAudit
          </Link>
          <h1 className="text-xl font-bold text-white mt-2">비밀번호 재설정</h1>
          <p className="text-slate-400 text-sm mt-1">가입한 이메일을 입력하면 재설정 링크를 보내드립니다.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="이메일"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@company.com"
            required
          />

          {error && (
            <div className="text-sm text-red-400 bg-red-500/10 p-3 rounded-lg border border-red-500/20">
              ❌ {error}
            </div>
          )}

          <Button type="submit" className="w-full" isLoading={loading}>
            재설정 링크 보내기
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-400">
          <Link href="/auth/login" className="text-cyan-400 font-medium hover:underline">
            로그인으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}
