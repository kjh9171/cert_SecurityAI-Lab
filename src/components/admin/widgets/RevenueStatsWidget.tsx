'use client';

export interface RevenueStatsWidgetProps {
  mrr: number;
  proUsers: number;
  enterpriseUsers: number;
  isLoading?: boolean;
}

export function RevenueStatsWidget({ mrr, proUsers, enterpriseUsers, isLoading }: RevenueStatsWidgetProps) {
  if (isLoading) {
    return (
      <div className="animate-pulse border border-default bg-white p-5">
        <div className="mb-4 h-10 w-10 bg-hover" />
        <div className="mb-2 h-3 w-20 bg-hover" />
        <div className="mb-4 h-8 w-24 bg-hover" />
        <div className="space-y-2 border-t border-default pt-3">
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
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <div className="space-y-1">
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-secondary">월간 반복 매출 (MRR, USD)</p>
        <p className="text-2xl font-medium tracking-[-0.02em] text-primary">${mrr.toLocaleString()}</p>
      </div>
      <div className="mt-4 space-y-1.5 border-t border-default pt-3">
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-secondary">Pro 구독</span>
          <span className="font-mono text-secondary">{proUsers}</span>
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-secondary">Enterprise 구독</span>
          <span className="font-mono text-secondary">{enterpriseUsers}</span>
        </div>
      </div>
    </div>
  );
}
