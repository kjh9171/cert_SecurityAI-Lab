'use client';
import Link from 'next/link';
import { Lock, ArrowUpRight, Sparkles } from 'lucide-react';

export function PlanUpgradePrompt({ feature, planNeeded = 'PRO' }: { feature: string; planNeeded?: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0D1321] via-[#111827] to-[#0A0E1A] border border-white/10 p-8 md:p-12 text-center shadow-2xl shadow-cyan-900/10">
      <div className="absolute top-0 left-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-[80px] -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-48 h-48 bg-indigo-500/10 rounded-full blur-[60px] translate-x-1/3 translate-y-1/3" />

      <div className="relative z-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1 text-xs font-bold mb-6">
          <Lock className="w-3.5 h-3.5" />
          {planNeeded} 전용 기능
        </div>
        <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-3">{feature}</h2>
        <p className="text-slate-400 max-w-lg mx-auto mb-8 leading-relaxed">
          이 기능은 <span className="text-cyan-300 font-semibold">{planNeeded}</span> 플랜에서만 이용할 수 있습니다.
          ISMS-P Gap 분석과 보고서 서비스로 보안 컴플라이언스를 완성하세요.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/pricing-comparison"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-extrabold px-7 py-3.5 shadow-lg shadow-cyan-500/25 transition-all hover:-translate-y-0.5"
          >
            <Sparkles className="w-4 h-4" />
            {planNeeded} 업그레이드
            <ArrowUpRight className="w-4 h-4" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-semibold px-7 py-3.5 transition-colors"
          >
            영업팀 문의
          </Link>
        </div>
      </div>
    </div>
  );
}
