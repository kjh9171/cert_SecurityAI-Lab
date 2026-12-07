'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[App Error]', error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090B] px-6 text-[#ededef]">
      <div className="w-full max-w-lg border border-white/[0.08] bg-[#111114] p-8 break-keep sm:p-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#f87171]">Error</p>
        <h1 className="mt-4 text-2xl font-medium tracking-[-0.03em] sm:text-3xl">문제가 발생했습니다</h1>
        <p className="mt-3 text-sm leading-relaxed text-white/45">
          요청을 처리하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-[10px] tracking-[0.08em] text-white/30">오류 코드: {error.digest}</p>
        )}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => reset()}
            className="inline-flex h-10 items-center justify-center border border-[#ededef] bg-[#ededef] px-5 text-[13px] font-medium text-[#09090b] transition-colors duration-300 hover:bg-transparent hover:text-[#ededef]"
          >
            다시 시도
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center border border-white/20 px-5 text-[13px] font-medium text-white/70 transition-colors duration-300 hover:border-white hover:text-white"
          >
            홈으로 이동
          </Link>
        </div>
      </div>
    </div>
  );
}
