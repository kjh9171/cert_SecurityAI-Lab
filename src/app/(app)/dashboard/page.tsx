'use client';

import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    redirect('/auth/login');
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center border-b border-slate-900 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">보안 대시보드</h1>
            <p className="text-sm text-slate-400 mt-1">자산별 진단 이력 대조 및 갭 분석</p>
          </div>
          <span className="text-xs font-mono bg-slate-900 px-3 py-1.5 rounded border border-slate-800 text-slate-400">
            Engine v2.0.0 Connected
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-6">
          <p className="text-slate-400">환영합니다! 대시보드가 성공적으로 로드되었습니다.</p>
        </div>
      </div>
    </div>
  );
}