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
      <div className="rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 p-5 animate-pulse">
        <div className="h-10 w-10 rounded-xl bg-slate-700 mb-4" />
        <div className="h-3 w-20 bg-slate-700 rounded mb-2" />
        <div className="h-8 w-16 bg-slate-700 rounded mb-4" />
        <div className="space-y-2 pt-3 border-t border-slate-700/50">
          <div className="h-3 w-full bg-slate-700 rounded" />
          <div className="h-3 w-full bg-slate-700 rounded" />
          <div className="h-3 w-full bg-slate-700 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-amber-500/10">
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-amber-500/10 blur-2xl" />
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">보안 진단 현황</p>
          <p className="text-2xl font-bold text-amber-400">{totalScans.toLocaleString()}</p>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-700/50 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">평균 점수</span>
            <span className="font-medium text-cyan-400">{avgScore ? `${avgScore}점` : '-'}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Critical</span>
            <span className="font-medium text-rose-400">{critical || 0}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">High</span>
            <span className="font-medium text-amber-400">{high || 0}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
