import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#080B11] text-slate-100 flex items-center justify-center px-6">
      <div className="max-w-lg w-full text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 mb-6">
          <span className="text-2xl font-bold text-cyan-400">404</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-2">페이지를 찾을 수 없습니다</h1>
        <p className="text-slate-400 mb-8 leading-relaxed">
          요청하신 페이지가 존재하지 않거나 이동되었을 수 있습니다. 주소를 다시 확인해 주세요.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium transition-colors"
          >
            홈으로 이동
          </Link>
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-200 hover:text-white transition-colors"
          >
            대시보드
          </Link>
        </div>
      </div>
    </div>
  );
}
