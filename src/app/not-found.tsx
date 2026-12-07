import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090B] px-6 text-[#ededef]">
      <div className="w-full max-w-lg border border-white/[0.08] bg-[#111114] p-8 break-keep sm:p-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/30">404</p>
        <h1 className="mt-4 text-2xl font-medium tracking-[-0.03em] sm:text-3xl">페이지를 찾을 수 없습니다</h1>
        <p className="mt-3 text-sm leading-relaxed text-white/45">
          요청하신 페이지가 존재하지 않거나 이동되었을 수 있습니다. 주소를 다시 확인해 주세요.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center border border-[#ededef] bg-[#ededef] px-5 text-[13px] font-medium text-[#09090b] transition-colors duration-300 hover:bg-transparent hover:text-[#ededef]"
          >
            홈으로 이동
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center border border-white/20 px-5 text-[13px] font-medium text-white/70 transition-colors duration-300 hover:border-white hover:text-white"
          >
            대시보드
          </Link>
        </div>
      </div>
    </div>
  );
}
