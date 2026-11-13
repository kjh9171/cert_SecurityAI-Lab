'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';
import { Suspense } from 'react';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams?.get('email') || '';
  const error = searchParams?.get('error') || '';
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

  const errorMessage =
    error === 'expired'
      ? '인증 링크가 만료되었습니다. 아래에서 인증 메일을 다시 요청해주세요.'
      : error === 'invalid'
        ? '인증 링크가 유효하지 않습니다. 아래에서 인증 메일을 다시 요청해주세요.'
        : '';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#080B11] px-4">
      <div className="max-w-md w-full bg-[#0D1321] border border-white/10 p-8 rounded-2xl shadow-lg text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${error ? 'bg-red-500/10' : 'bg-cyan-500/10'}`}>
          {error ? (
            <svg className="w-10 h-10 text-red-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          ) : (
            <svg className="w-10 h-10 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
            </svg>
          )}
        </div>

        <h1 className="text-2xl font-bold text-white mb-3">{error ? '이메일 인증 실패' : '이메일 인증'}</h1>

        {errorMessage ? (
          <p className="text-sm text-red-300 mb-6">{errorMessage}</p>
        ) : (
          <>
            <p className="text-sm text-slate-400 mb-2">회원가입이 완료되었습니다.</p>
            <p className="text-sm text-slate-400 mb-6">
              {email ? (
                <>
                  <span className="text-cyan-400">{email}</span>로 인증 이메일을 발송했습니다.
                  이메일의 인증 링크를 클릭해 주세요.
                </>
              ) : (
                '등록한 이메일에서 인증 링크를 확인해주세요. 메일이 보이지 않으면 스팸함을 확인해 주세요.'
              )}
            </p>
          </>
        )}

        {sent ? (
          <p className="text-emerald-400 text-sm font-medium mb-4 bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/20">
            ✅ 인증 이메일 재발송을 요청했습니다. (해당 이메일이 미인증 상태인 경우 발송됩니다)
          </p>
        ) : email ? (
          <button
            onClick={handleResend}
            disabled={loading}
            className="text-sm text-cyan-400 hover:underline font-medium mb-4 block mx-auto disabled:opacity-50"
          >
            {loading ? '발송 중...' : '이메일 다시 보내기'}
          </button>
        ) : null}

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
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#080B11] text-slate-400">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
