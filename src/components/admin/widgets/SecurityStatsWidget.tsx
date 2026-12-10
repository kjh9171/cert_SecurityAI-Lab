'use client';

export interface SecurityStatsWidgetProps {
  totalScans: number;
  avgScore?: number;
  critical?: number;
  high?: number;
  isLoading?: boolean;
}

export function SecurityStatsWidget({ totalScans, avgScore, critical, high, isLoading }: SecurityStatsWidgetProps) {
  if (isLoading) {
    return (
      <div className="animate-pulse border border-[#e5e7eb] bg-white p-5">
        <div className="mb-4 h-10 w-10 bg-[#f0f0f0]" />
        <div className="mb-2 h-3 w-20 bg-[#f0f0f0]" />
        <div className="mb-4 h-8 w-16 bg-[#f0f0f0]" />
        <div className="space-y-2 border-t border-[#e5e7eb] pt-3">
          <div className="h-3 w-full bg-[#f0f0f0]" />
          <div className="h-3 w-full bg-[#f0f0f0]" />
          <div className="h-3 w-full bg-[#f0f0f0]" />
        </div>
      </div>
    );
  }

  return (
    <div className="border border-[#e5e7eb] bg-white p-5 transition-colors duration-300 hover:border-[#03c75a]/40">
      <div className="mb-4 flex items-start justify-between">
        <svg className="h-5 w-5 text-[#737373]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
      </div>
      <div className="space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">보안 진단 현황</p>
        <p className="text-2xl font-medium tracking-[-0.02em] text-[#1a1a1a]">{totalScans.toLocaleString()}</p>
      </div>
      <div className="mt-4 space-y-1.5 border-t border-[#e5e7eb] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#737373]">평균 점수</span>
          <span className="font-mono text-[#4a4a4a]">{avgScore ? `${avgScore}점` : '-'}</span>
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#737373]">Critical</span>
          <span className="font-mono text-[#dc2626]">{critical || 0}</span>
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#737373]">High</span>
          <span className="font-mono text-amber-600">{high || 0}</span>
        </div>
      </div>
    </div>
  );
}
