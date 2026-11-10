'use client';
import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';

export function UpgradeBanner({ plan }: { plan?: string }) {
  if (plan === 'PRO' || plan === 'ENTERPRISE') return null;
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-900/40 via-indigo-900/30 to-cyan-900/40 border border-cyan-400/20 px-6 py-5 shadow-lg shadow-cyan-500/5">
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-cyan-300" />
            <span className="text-xs font-bold text-cyan-300 tracking-wide uppercase">Pro Upgrade</span>
          </div>
          <h3 className="text-white font-bold text-lg leading-tight">ISMS-P Gap 분석, PDF 보고서, 팀 협업을 지금 시작하세요</h3>
          <p className="text-slate-400 text-sm mt-1">Pro 플랜으로 업그레이드하여 보고서, 갭 분석, 운영명세서 등 고급 기능을 이용하세요.</p>
        </div>
        <Link
          href="/pricing-comparison"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#080B11] font-extrabold px-6 py-3 shadow-lg shadow-cyan-500/20 transition-colors whitespace-nowrap"
        >
          Pro 업그레이드
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
