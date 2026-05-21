'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { ComparisonFlowCard } from '@/components/dashboard/ComparisonFlowCard';
import { GapAnalysisGadget } from '@/components/dashboard/GapAnalysisGadget';
import MfaModal from '@/components/dashboard/MfaModal';
import { ComparisonReport, GapAnalysis, DashboardStats, AssetTimeline } from '@/types/dashboard';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [assets, setAssets] = useState<AssetTimeline[]>([]);
  const [gaps, setGaps] = useState<GapAnalysis[]>([]);
  const [dangerousOverconfidence, setDangerousOverconfidence] = useState<GapAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (session?.user) {
        try {
          const [statsRes, assetsRes, gapsRes] = await Promise.all([
            fetch('/api/dashboard/stats'),
            fetch('/api/dashboard/assets'),
            fetch('/api/dashboard/gap-analysis'),
          ]);

          const statsData = await statsRes.json();
          const assetsData = await assetsRes.json();
          const gapsData = await gapsRes.json();

          setStats(statsData.stats);
          setAssets(assetsData.assets);
          setGaps(gapsData.gaps);
          setDangerousOverconfidence(gapsData.dangerous_overconfidence);
        } catch (error) {
          console.error('Failed to fetch dashboard data:', error);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchData();
  }, [session]);

  if (status === 'loading') {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-slate-400">로딩 중...</div>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    // Not authenticated, redirect to login
    window.location.href = '/auth/login';
    return null;
  }

  const mockComparisonReport: ComparisonReport = {
    asset_id: "ASSET-7791",
    asset_name: "Core_Payment_API",
    masked_ip: "192.168.10.*",
    flow: {
      initial_baseline: {
        timestamp: "2026-05-17T10:00:00",
        self_score: 90.0,
        server_score: 15.0,
        high_vulns: 4,
        mid_vulns: 5,
        gap_status: "DANGEROUS_OVERCONFIDENCE"
      },
      latest_re_audit: {
        timestamp: "2026-05-21T14:30:00",
        self_score: 95.0,
        server_score: 95.0,
        high_vulns: 0,
        mid_vulns: 1,
        gap_status: "BALANCED"
      }
    },
    improvement_summary: {
      score_improved: 80.0,
      high_risk_resolved: 4,
      status: "IMPROVED"
    }
  };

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

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">총 자산 수</div>
              <div className="text-2xl font-bold text-white">{stats.total_assets}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">총 스캔 수</div>
              <div className="text-2xl font-bold text-white">{stats.total_scans}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">평균 점수</div>
              <div className="text-2xl font-bold text-emerald-400">{stats.average_score}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-1">위험 취약점</div>
              <div className="text-2xl font-bold text-red-400">
                {stats.critical_issues + stats.high_issues}
              </div>
            </div>
          </div>
        )}

        <ComparisonFlowCard report={mockComparisonReport} />
        
        <MfaModal />

        <GapAnalysisGadget gaps={gaps} dangerousOverconfidence={dangerousOverconfidence} />
       </div>
     </div>
   );
}