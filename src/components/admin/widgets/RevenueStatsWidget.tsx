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
      <div className="rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 p-5 animate-pulse">
        <div className="h-10 w-10 rounded-xl bg-slate-700 mb-4" />
        <div className="h-3 w-20 bg-slate-700 rounded mb-2" />
        <div className="h-8 w-24 bg-slate-700 rounded mb-4" />
        <div className="space-y-2 pt-3 border-t border-slate-700/50">
          <div className="h-3 w-full bg-slate-700 rounded" />
          <div className="h-3 w-full bg-slate-700 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-emerald-500/10">
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-emerald-500/10 blur-2xl" />
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">월간 반복 매출 (MRR, USD)</p>
          <p className="text-2xl font-bold text-emerald-400">${mrr.toLocaleString()}</p>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-700/50 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Pro 구독</span>
            <span className="font-medium text-emerald-400">{proUsers}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Enterprise 구독</span>
            <span className="font-medium text-amber-400">{enterpriseUsers}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
