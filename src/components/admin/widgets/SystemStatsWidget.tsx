'use client';

export interface SystemStatsWidgetProps {
  status?: string;
  activityCount24h?: number;
  activeSessions?: number;
  isLoading?: boolean;
}

export function SystemStatsWidget({ status = '정상', activityCount24h, activeSessions, isLoading }: SystemStatsWidgetProps) {
  if (isLoading) {
    return (
      <div className="animate-pulse border border-default bg-white p-5">
        <div className="mb-4 h-10 w-10 bg-hover" />
        <div className="mb-2 h-3 w-20 bg-hover" />
        <div className="mb-4 h-8 w-16 bg-hover" />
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
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21.75 17.25v-.228a4.5 4.5 0 00-.12-1.03l-2.268-9.64a3.375 3.375 0 00-3.285-2.602H7.923a3.375 3.375 0 00-3.285 2.602l-2.268 9.64a4.5 4.5 0 00-.12 1.03v.228m19.5 0a3 3 0 01-3 3H5.25a3 3 0 01-3-3m19.5 0a3 3 0 00-3-3H5.25a3 3 0 00-3 3m16.5 0h.008v.008h-.008v-.008zm-3 0h.008v.008h-.008v-.008z" />
        </svg>
      </div>
      <div className="space-y-1">
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-secondary">시스템 가동률</p>
        <p className="text-2xl font-medium tracking-[-0.02em] text-emerald-600">{status}</p>
      </div>
      <div className="mt-4 space-y-1.5 border-t border-default pt-3">
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-secondary">24h 활동</span>
          <span className="font-mono text-secondary">{activityCount24h ?? 0}건</span>
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-secondary">활성 세션</span>
          <span className="font-mono text-secondary">{activeSessions ?? 0}</span>
        </div>
      </div>
    </div>
  );
}
