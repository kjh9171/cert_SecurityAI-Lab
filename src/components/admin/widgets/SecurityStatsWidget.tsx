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
      <div className="animate-pulse border border-default bg-white p-5">
        <div className="mb-4 h-10 w-10 bg-hover" />
        <div className="mb-2 h-3 w-20 bg-hover" />
        <div className="mb-4 h-8 w-16 bg-hover" />
        <div className="space-y-2 border-t border-default pt-3">
          <div className="h-3 w-full bg-hover" />
          <div className="h-3 w-full bg-hover" />
          <div className="h-3 w-full bg-hover" />
        </div>
      </div>
    );
  }

  return (
    <div className="border border-default bg-white p-5 transition-colors duration-300 hover:border-accent/40">
      <div className="mb-4 flex items-start justify-between">
        <svg className="h-5 w-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
      </div>
      <div className="space-y-1">
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-secondary">보안 진단 현황</p>
        <p className="text-2xl font-medium tracking-[-0.02em] text-primary">{totalScans.toLocaleString()}</p>
      </div>
      <div className="mt-4 space-y-1.5 border-t border-default pt-3">
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-secondary">평균 점수</span>
          <span className="font-mono text-secondary">{avgScore ? `${avgScore}점` : '-'}</span>
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-secondary">Critical</span>
          <span className="font-mono text-secondary">{critical || 0}</span>
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-secondary">High</span>
          <span className="font-mono text-amber-600">{high || 0}</span>
        </div>
      </div>
    </div>
  );
}
