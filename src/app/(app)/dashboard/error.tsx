'use client';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="w-full max-w-md border border-default bg-white p-8">
        <p className="mb-4 font-mono text-[12px] uppercase tracking-[0.16em] text-secondary">
          Error · Dashboard
        </p>
        <div className="mb-5 flex h-10 w-10 items-center justify-center border border-secondary/40 text-secondary">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
        </div>
        <h2 className="break-keep text-[15px] font-medium text-primary">
          대시보드를 불러오는 중 오류가 발생했습니다
        </h2>
        <p className="mt-2 break-keep text-[12px] leading-relaxed text-secondary">
          일시적인 네트워크 문제 또는 서버 오류일 수 있습니다.
        </p>
        <p className="mt-4 break-all border border-default bg-black/30 p-2 font-mono text-[12px] text-muted">
          {error.message || '알 수 없는 오류'}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={reset}
            className="inline-flex h-9 items-center justify-center border text-accent text-accent px-4 text-[12px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-accent focus:outline-none focus-visible:ring-1 focus-visible:text-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
          >
            다시 시도
          </button>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex h-9 items-center justify-center border border-hover bg-transparent px-4 text-[12px] font-medium text-secondary transition-colors duration-300 hover:text-accent hover:text-accent focus:outline-none focus-visible:ring-1 focus-visible:text-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
          >
            페이지 새로고침
          </button>
        </div>
      </div>
    </div>
  );
}
