'use client';

export interface UserStatsWidgetProps {
  totalUsers: number;
  freeUsers: number;
  proUsers: number;
  enterpriseUsers: number;
  isLoading?: boolean;
}

export function UserStatsWidget({ totalUsers, freeUsers, proUsers, enterpriseUsers, isLoading }: UserStatsWidgetProps) {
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
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-cyan-500/10">
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-cyan-500/10 blur-2xl" />
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
            <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">회원 현황</p>
          <p className="text-2xl font-bold text-cyan-400">{totalUsers.toLocaleString()}</p>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-700/50 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">FREE</span>
            <span className="font-medium text-slate-300">{freeUsers}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">PRO</span>
            <span className="font-medium text-emerald-400">{proUsers}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">ENTERPRISE</span>
            <span className="font-medium text-amber-400">{enterpriseUsers}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
