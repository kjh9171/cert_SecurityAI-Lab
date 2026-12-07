'use client';
import { useState, Suspense } from 'react';
import { useSearchParams } from '@/lib/router-navigation';
import { Button } from '@/components/ui/Button';
import Link from '@/lib/router-link';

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
    <div className="flex min-h-screen flex-col bg-[#09090B] text-[#EDEDEF]">
      <header className="flex items-center justify-between gap-6 border-b border-white/[0.08] px-6 py-5 sm:px-10">
        <Link href="/" className="text-[13px] font-medium tracking-[-0.01em] text-[#EDEDEF]">
          CERT SecurityAI Lab
        </Link>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">(05) Verify email</span>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-[440px] break-keep">
          <div
            className={`flex h-12 w-12 items-center justify-center border ${
              error ? 'border-red-500/20 bg-red-500/[0.06] text-red-400' : 'border-white/[0.08] text-[#EDEDEF]'
            }`}
          >
            {error ? (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
              </svg>
            )}
          </div>

          <h1 className="mt-8 text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">
            {error ? '이메일 인증 실패' : '이메일 인증'}
          </h1>

          {errorMessage ? (
            <p className="mt-3 text-sm leading-relaxed text-red-300">{errorMessage}</p>
          ) : (
            <>
              <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">회원가입이 완료되었습니다.</p>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                {email ? (
                  <>
                    <span className="text-[#EDEDEF] underline underline-offset-4">{email}</span>로 인증 이메일을 발송했습니다.
                    이메일의 인증 링크를 클릭해 주세요.
                  </>
                ) : (
                  '등록한 이메일에서 인증 링크를 확인해주세요. 메일이 보이지 않으면 스팸함을 확인해 주세요.'
                )}
              </p>
            </>
          )}

          {sent ? (
            <p className="mt-6 border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2.5 text-[13px] leading-relaxed text-emerald-400">
              인증 이메일 재발송을 요청했습니다. (해당 이메일이 미인증 상태인 경우 발송됩니다)
            </p>
          ) : email ? (
            <button
              onClick={handleResend}
              disabled={loading}
              className="mt-6 block text-[13px] font-medium text-[#EDEDEF] underline underline-offset-4 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-[#A1A1AA] disabled:opacity-50"
            >
              {loading ? '발송 중...' : '이메일 다시 보내기'}
            </button>
          ) : null}

          <div className="mt-8 border-t border-white/[0.08] pt-6">
            <Link href="/auth/login">
              <Button variant="primary" className="w-full">
                로그인하러 가기
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function VerifyEmail() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#09090B] text-sm text-[#A1A1AA]">
          Loading...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
