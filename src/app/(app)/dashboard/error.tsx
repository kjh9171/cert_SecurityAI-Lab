'use client';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="p-6 min-h-[60vh] flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 mx-auto flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-white mb-2">
          대시보드를 불러오는 중 오류가 발생했습니다
        </h2>
        <p className="text-slate-400 text-sm mb-2">
          일시적인 네트워크 문제 또는 서버 오류일 수 있습니다.
        </p>
        <p className="text-xs text-slate-500 mb-6 font-mono bg-slate-900/50 rounded-lg p-2 break-all">
          {error.message || '알 수 없는 오류'}
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-6 py-2 bg-cyan-500/20 text-cyan-400 rounded-lg border border-cyan-500/30 hover:bg-cyan-500/30 transition-colors text-sm font-medium"
          >
            다시 시도
          </button>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-slate-800 text-slate-300 rounded-lg border border-slate-700 hover:bg-slate-700 transition-colors text-sm font-medium"
          >
            페이지 새로고침
          </button>
        </div>
      </div>
    </div>
  );
}
