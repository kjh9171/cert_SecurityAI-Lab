'use client';

export interface SupportStatsWidgetProps {
  pendingInquiries: number;
  answeredToday?: number;
  avgResponseTime?: string;
  isLoading?: boolean;
}

export function SupportStatsWidget({ pendingInquiries, avgResponseTime, isLoading }: SupportStatsWidgetProps) {
  if (isLoading) {
    return (
      <div className="animate-pulse border border-white/[0.08] bg-[#111114] p-5">
        <div className="mb-4 h-10 w-10 bg-white/[0.06]" />
        <div className="mb-2 h-3 w-20 bg-white/[0.06]" />
        <div className="mb-4 h-8 w-16 bg-white/[0.06]" />
        <div className="space-y-2 border-t border-white/[0.08] pt-3">
          <div className="h-3 w-full bg-white/[0.06]" />
          <div className="h-3 w-full bg-white/[0.06]" />
        </div>
      </div>
    );
  }

  return (
    <div className="border border-white/[0.08] bg-[#111114] p-5 transition-colors duration-300 hover:border-white/20">
      <div className="mb-4 flex items-start justify-between">
        <svg className="h-5 w-5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
        </svg>
      </div>
      <div className="space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">고객 문의 현황</p>
        <p className="text-2xl font-medium tracking-[-0.02em] text-amber-400">{pendingInquiries}</p>
      </div>
      <div className="mt-4 space-y-1.5 border-t border-white/[0.08] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-white/40">대기 중</span>
          <span className="font-mono text-amber-400">{pendingInquiries}건</span>
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-white/40">평균 응답</span>
          <span className="font-mono text-white/70">{avgResponseTime || '-'}</span>
        </div>
      </div>
    </div>
  );
}
