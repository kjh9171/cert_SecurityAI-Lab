'use client';
import Link from '@/lib/router-link';
import { Lock, ArrowUpRight, Sparkles } from 'lucide-react';

export function PlanUpgradePrompt({ feature, planNeeded = 'PRO' }: { feature: string; planNeeded?: string }) {
  return (
    <div className="break-keep overflow-hidden border border-[#e5e7eb] bg-white p-8 md:p-12">
      <div className="max-w-2xl">
        <div className="mb-6 inline-flex items-center gap-2 border border-[#d9dde3] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#666666]">
          <Lock className="h-3.5 w-3.5" />
          {planNeeded} 전용 기능
        </div>
        <h2 className="mb-3 text-2xl font-medium tracking-[-0.03em] text-[#1a1a1a] md:text-3xl">{feature}</h2>
        <p className="mb-8 max-w-lg text-[15px] leading-relaxed text-[#737373]">
          이 기능은 <span className="font-medium text-[#3a3a3a]">{planNeeded}</span> 플랜에서만 이용할 수 있습니다.
          ISMS-P Gap 분석과 보고서 서비스로 보안 컴플라이언스를 완성하세요.
        </p>

        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <Link
            href="/pricing-comparison"
            className="inline-flex items-center gap-2 border border-[#03c75a] bg-[#03c75a] px-7 py-3.5 text-sm font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#03c75a]"
          >
            <Sparkles className="h-4 w-4" />
            {planNeeded} 업그레이드
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 border border-[#d1d5db] px-7 py-3.5 text-sm font-medium text-[#555555] transition-colors duration-300 hover:border-[#03c75a] hover:text-[#03c75a]"
          >
            영업팀 문의
          </Link>
        </div>
      </div>
    </div>
  );
}
