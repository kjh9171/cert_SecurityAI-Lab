'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { SecurityScoreHero } from '@/components/dashboard/SecurityScoreHero';
import { ScoreTrend } from '@/components/dashboard/ScoreTrend';
import { ImmediateActions } from '@/components/dashboard/ImmediateActions';
import { ScanTimeline } from '@/components/dashboard/ScanTimeline';
import { ComparisonFlowCard } from '@/components/dashboard/ComparisonFlowCard';
import { GapAnalysisGadget } from '@/components/dashboard/GapAnalysisGadget';
import { EmptyState } from '@/components/dashboard/EmptyState';
import MfaModal from '@/components/dashboard/MfaModal';
import { ComparisonReport, DashboardStats, AssetTimeline } from '@/types/dashboard';
import { VulnerabilityAction } from '@/types/dashboard';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [assets, setAssets] = useState<AssetTimeline[]>([]);
  const [gaps, setGaps] = useState<any[]>([]); // Keeping any for now to avoid type issues
  const [dangerousOverconfidence, setDangerousOverconfidence] = useState<any[]>([]);
  const [immediateActions, setImmediateActions] = useState<VulnerabilityAction[]>([]);
  const [recentScans, setRecentScans] = useState<any[]>([]);
  const [scheduledScans, setScheduledScans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (session?.user) {
        try {
          const [statsRes, assetsRes, gapsRes, countRes] = await Promise.all([
            fetch('/api/dashboard/stats'),
            fetch('/api/dashboard/assets'),
            fetch('/api/dashboard/gap-analysis'),
            fetch('/api/dashboard/count'),
          ]);

          // Handle individual API errors gracefully
          const statsData = statsRes.ok ? await statsRes.json() : { stats: null };
          const assetsData = assetsRes.ok ? await assetsRes.json() : { assets: [] };
          const gapsData = gapsRes.ok ? await gapsRes.json() : { gaps: [], dangerous_overconfidence: [] };
          const countData = countRes.ok ? await countRes.json() : null;

          setStats(statsData.stats || null);
          setAssets(assetsData.assets || []);
          setGaps(gapsData.gaps || []);
          setDangerousOverconfidence(gapsData.dangerous_overconfidence || []);

          // Use actual count data if available, otherwise use assets length
          const totalAssets = countData?.total_assets ?? assets.length;
          const activeAssets = countData?.active_assets ?? assets.filter(a => a.status === 'active').length;
          const scanCount = countData?.total_scans ?? 0;

          // Calculate issues from actual scan data if available
          let criticalIssues = 0, highIssues = 0, mediumIssues = 0, lowIssues = 0;
          
          if (assets.length > 0) {
            // Get latest scan for each asset and aggregate issues
            const latestScans = await fetch('/api/dashboard/assets').then(res => res.json());
            criticalIssues = latestScans.assets.reduce((sum, a) => sum + (a.latestScan?.critical || 0), 0);
            highIssues = latestScans.assets.reduce((sum, a) => sum + (a.latestScan?.high || 0), 0);
            mediumIssues = latestScans.assets.reduce((sum, a) => sum + (a.latestScan?.medium || 0), 0);
            lowIssues = latestScans.assets.reduce((sum, a) => sum + (a.latestScan?.low || 0), 0);
          }

          // Fetch immediate actions from API
          try {
            const actionsRes = await fetch('/api/dashboard/immediate-actions');
            if (actionsRes.ok) {
              const actionsData = await actionsRes.json();
              setImmediateActions(actionsData.actions || []);
            }
          } catch (error) {
            console.error('Failed to fetch immediate actions:', error);
          }

          // Use actual data instead of mock for scans if available
          if (scanCount > 0 && assets.length > 0) {
            const latestScans = await fetch('/api/dashboard/assets').then(res => res.json());
            setRecentScans(latestScans.assets.slice(0, 3).map((asset: any) => ({
              id: asset.id,
              timestamp: asset.latestScan?.timestamp || new Date().toISOString(),
              assetName: asset.name,
              assetType: asset.type,
              status: 'completed',
              score: asset.latestScan?.score ?? 85,
              issues: asset.latestScan
            })));
          } else {
            // Keep mock data only when no real scan data exists
            setRecentScans([
              {
                id: 'scan-001',
                timestamp: '2026-05-20T14:30:00',
                assetName: 'web-server-01',
                assetType: 'SERVER',
                status: 'completed',
                score: 85,
                issues: { critical: 0, high: 2, medium: 5, low: 10 }
              },
              {
                id: 'scan-002',
                timestamp: '2026-05-18T09:15:00',
                assetName: 'db-primary',
                assetType: 'DATABASE',
                status: 'completed',
                score: 72,
                issues: { critical: 1, high: 3, medium: 4, low: 8 }
              }
            ]);
          }

          setScheduledScans([
            {
              id: 'schedule-001',
              name: '주간 웹 서버 점검',
              assetGroup: ['web-server-01', 'web-server-02'],
              scanType: 'web',
              scheduledTime: '0 2 * * 0', // 매주 일요일 오전 2 시
              nextRun: '2026-05-26 02:00'
            },
            {
              id: 'schedule-002',
              name: '월간 데이터베이스 종합 점검',
              assetGroup: ['db-primary', 'db-replica'],
              scanType: 'database',
              scheduledTime: '0 3 1 * *', // 매월 1 일 오전 3 시
              nextRun: '2026-06-01 03:00'
            }
          ]);

          // Update stats with actual data
          if (statsData.stats) {
            statsData.stats.total_assets = totalAssets;
            statsData.stats.active_assets = activeAssets;
            statsData.stats.total_scans = scanCount;
            statsData.stats.critical_issues = criticalIssues;
            statsData.stats.high_issues = highIssues;
            statsData.stats.medium_issues = mediumIssues;
            statsData.stats.low_issues = lowIssues;
            setStats(statsData.stats);
          }
        } catch (error) {
          console.error('Failed to fetch dashboard data:', error);
        }

        setLoading(false);
      }
    };

    fetchData();
  }, [session]);

  // Redirect to onboarding if user has no assets and is not already on onboarding page
  useEffect(() => {
    if (!loading && session?.user && assets.length === 0 && pathname !== '/onboarding') {
      router.push('/onboarding');
    }
  }, [loading, session, assets, router, pathname]);

  if (status === 'loading') {
    return (
      <div className="p-8 min-h-[60vh] flex items-center justify-center">
        <div className="max-w-7xl mx-auto text-center space-y-4">
          <div className="inline-block w-12 h-12 border-4 border-brand-primary/30 border-t-brand-primary rounded-full animate-spin"></div>
          <p className="text-slate-400 font-medium">보안 대시보드 데이터를 불러오는 중입니다...</p>
          <p className="text-sm text-slate-500">잠시만 기다려주세요</p>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    // Not authenticated, redirect to login
    window.location.href = '/auth/login';
    return null;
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

        {/* Onboarding/Empty States */}
        {!stats ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center">
            <h3 className="text-lg font-bold text-white mb-4">보안 대시보드</h3>
            <p className="text-slate-400">대시보드 데이터를 불러오는 중입니다...</p>
          </div>
        ) : stats.total_assets === 0 ? (
          <EmptyState onAction="asset" />
        ) : assets.length === 0 ? (
          <EmptyState onAction="asset" />
        ) : recentScans.length === 0 && immediateActions.length === 0 ? (
          <EmptyState onAction="scan" />
        ) : (
          <>
            {/* 보안 점수 히어로 */}
            <SecurityScoreHero
              score={stats?.average_score ?? 0}
              previousScore={stats?.average_score - 5}
              weekChange={5}
              totalAssets={stats?.total_assets ?? assets.length}
              scanCount={stats?.total_scans ?? 0}
              issues={{
                critical: stats?.critical_issues ?? 0,
                high: stats?.high_issues ?? 0,
                medium: stats?.medium_issues ?? 0,
                low: stats?.low_issues ?? 0
              }}
            />

            {/* 보안 점수 트렌드 */}
            <div className="mt-6">
              <h3 className="text-lg font-bold text-neutral-textPrimary mb-4">보안 점수 트렌드</h3>
              <ScoreTrend data={null} />
            </div>

            {/* 즉시 조치 필요 항목 */}
            {immediateActions.length > 0 && (
              <ImmediateActions actions={immediateActions} />
            )}

            {/* 스캔 타임라인 및 예약 스캔 */}
            <ScanTimeline 
              recentScans={recentScans} 
              scheduledScans={scheduledScans} 
            />

            {/* 기존 컴포넌트들 (아래로 이동) */}
            <ComparisonFlowCard 
              report={{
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
              }} 
            />
            
      <MfaModal />
      
      <GapAnalysisGadget 
        gaps={gaps} 
        dangerousOverconfidence={dangerousOverconfidence} 
      />
    </>
  )}
  </div>
</div>
);
}