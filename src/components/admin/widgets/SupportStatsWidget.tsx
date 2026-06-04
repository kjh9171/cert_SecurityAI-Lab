'use client';

export interface SupportStatsWidgetProps {
  pendingInquiries: number;
  answeredToday?: number;
  avgResponseTime?: string;
  isLoading?: boolean;
}

export function SupportStatsWidget({ pendingInquiries, answeredToday, avgResponseTime, isLoading }: SupportStatsWidgetProps) {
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
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-rose-500/10">
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-rose-500/10 blur-2xl" />
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <svg className="w-5 h-5 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
            </svg>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">고객 문의 현황</p>
          <p className="text-2xl font-bold text-rose-400">{pendingInquiries}</p>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-700/50 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">대기 중</span>
            <span className="font-medium text-amber-400">{pendingInquiries}건</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">평균 응답</span>
            <span className="font-medium text-slate-300">{avgResponseTime || '-'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
