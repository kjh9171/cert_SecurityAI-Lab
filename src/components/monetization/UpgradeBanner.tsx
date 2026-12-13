'use client';
import Link from '@/lib/router-link';
import { Sparkles, ArrowRight } from 'lucide-react';

export function UpgradeBanner({ plan }: { plan?: string }) {
  if (plan === 'PRO' || plan === 'ENTERPRISE') return null;
  return (
    <div className="border border-[#e2e8f0] bg-white px-6 py-5">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
            <Sparkles className="h-3 w-3" strokeWidth={1.6} />
            Pro upgrade
          </div>
          <h3 className="text-[15px] font-medium leading-tight tracking-[-0.01em] text-[#333333]">
            ISMS-P Gap 분석, PDF 보고서, 팀 협업을 지금 시작하세요
          </h3>
          <p className="mt-1 text-[12px] leading-relaxed text-[#7d7d7d]">
            Pro 플랜으로 업그레이드하여 보고서, 갭 분석, 운영명세서 등 고급 기능을 이용하세요.
          </p>
        </div>
        <Link
          href="/pricing-comparison"
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap border border-[#10b981] bg-[#10b981] px-5 py-2.5 text-[12px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#10b981]"
        >
          Pro 업그레이드
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
