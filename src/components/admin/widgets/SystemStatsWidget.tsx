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
      <div className="rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 p-5 animate-pulse">
        <div className="h-10 w-10 rounded-xl bg-slate-700 mb-4" />
        <div className="h-3 w-20 bg-slate-700 rounded mb-2" />
        <div className="h-8 w-16 bg-slate-700 rounded mb-4" />
        <div className="space-y-2 pt-3 border-t border-slate-700/50">
          <div className="h-3 w-full bg-slate-700 rounded" />
          <div className="h-3 w-full bg-slate-700 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/10">
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-purple-500/10 blur-2xl" />
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20">
            <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21.75 17.25v-.228a4.5 4.5 0 00-.12-1.03l-2.268-9.64a3.375 3.375 0 00-3.285-2.602H7.923a3.375 3.375 0 00-3.285 2.602l-2.268 9.64a4.5 4.5 0 00-.12 1.03v.228m19.5 0a3 3 0 01-3 3H5.25a3 3 0 01-3-3m19.5 0a3 3 0 00-3-3H5.25a3 3 0 00-3 3m16.5 0h.008v.008h-.008v-.008zm-3 0h.008v.008h-.008v-.008z" />
            </svg>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">시스템 가동률</p>
          <p className="text-2xl font-bold text-purple-400">{status}</p>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-700/50 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">24h 활동</span>
            <span className="font-medium text-purple-400">{activityCount24h ?? 0}건</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">활성 세션</span>
            <span className="font-medium text-slate-300">{activeSessions ?? 0}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
