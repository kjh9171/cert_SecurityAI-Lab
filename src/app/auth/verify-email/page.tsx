'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';
import { Suspense } from 'react';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams?.get('email') || '';
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleResend = async () => {
    if (!email) return;
    setLoading(true);
    try {
      await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } catch { /* ignore */ }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-bg px-4">
      <div className="max-w-md w-full bg-surface border border-white/10 p-8 rounded-xl shadow-soft text-center">
        <div className="w-20 h-20 bg-cyan-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-white mb-3">이메일 인증</h1>
        <p className="text-sm text-slate-400 mb-2">
          회원가입이 완료되었습니다!
        </p>
        <p className="text-sm text-slate-400 mb-6">
          {email ? (
            <>
              <span className="text-cyan-400">{email}</span>로 인증 이메일을 발송했습니다.
              이메일을 확인하여 인증을 완료해주세요.
            </>
          ) : (
            '등록한 이메일에서 인증 링크를 확인해주세요.'
          )}
        </p>

        {sent ? (
          <p className="text-emerald-400 text-sm font-medium mb-4 bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/20">
            ✅ 인증 이메일이 재발송되었습니다.
          </p>
        ) : (
          <button
            onClick={handleResend}
            disabled={loading || !email}
            className="text-sm text-cyan-400 hover:underline font-medium mb-4 block mx-auto disabled:opacity-50"
          >
            {loading ? '발송 중...' : '이메일 다시 보내기'}
          </button>
        )}

        <Link href="/auth/login">
          <Button variant="primary" className="w-full">
            로그인하러 가기
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmail() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
