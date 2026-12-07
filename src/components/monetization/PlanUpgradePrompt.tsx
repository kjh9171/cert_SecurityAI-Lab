'use client';
import Link from '@/lib/router-link';
import { Lock, ArrowUpRight, Sparkles } from 'lucide-react';

export function PlanUpgradePrompt({ feature, planNeeded = 'PRO' }: { feature: string; planNeeded?: string }) {
  return (
    <div className="break-keep overflow-hidden border border-white/[0.08] bg-[#111114] p-8 md:p-12">
      <div className="max-w-2xl">
        <div className="mb-6 inline-flex items-center gap-2 border border-white/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white/50">
          <Lock className="h-3.5 w-3.5" />
          {planNeeded} 전용 기능
        </div>
        <h2 className="mb-3 text-2xl font-medium tracking-[-0.03em] text-[#ededef] md:text-3xl">{feature}</h2>
        <p className="mb-8 max-w-lg text-[15px] leading-relaxed text-white/40">
          이 기능은 <span className="font-medium text-white/80">{planNeeded}</span> 플랜에서만 이용할 수 있습니다.
          ISMS-P Gap 분석과 보고서 서비스로 보안 컴플라이언스를 완성하세요.
        </p>

        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <Link
            href="/pricing-comparison"
            className="inline-flex items-center gap-2 border border-[#ededef] bg-[#ededef] px-7 py-3.5 text-sm font-medium text-[#09090b] transition-colors duration-300 hover:bg-transparent hover:text-[#ededef]"
          >
            <Sparkles className="h-4 w-4" />
            {planNeeded} 업그레이드
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 border border-white/20 px-7 py-3.5 text-sm font-medium text-white/60 transition-colors duration-300 hover:border-white hover:text-white"
          >
            영업팀 문의
          </Link>
        </div>
      </div>
    </div>
  );
}
