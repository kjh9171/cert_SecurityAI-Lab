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
      <div className="animate-pulse border border-white/[0.08] bg-[#111114] p-5">
        <div className="mb-4 h-10 w-10 bg-white/[0.06]" />
        <div className="mb-2 h-3 w-20 bg-white/[0.06]" />
        <div className="mb-4 h-8 w-16 bg-white/[0.06]" />
        <div className="space-y-2 border-t border-white/[0.08] pt-3">
          <div className="h-3 w-full bg-white/[0.06]" />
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
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
      </div>
      <div className="space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">회원 현황</p>
        <p className="text-2xl font-medium tracking-[-0.02em] text-[#ededef]">{totalUsers.toLocaleString()}</p>
      </div>
      <div className="mt-4 space-y-1.5 border-t border-white/[0.08] pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-white/40">FREE</span>
          <span className="font-mono text-white/70">{freeUsers}</span>
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-white/40">PRO</span>
          <span className="font-mono text-white/70">{proUsers}</span>
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-white/40">ENTERPRISE</span>
          <span className="font-mono text-white/70">{enterpriseUsers}</span>
        </div>
      </div>
    </div>
  );
}
