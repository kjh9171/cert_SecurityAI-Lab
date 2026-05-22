'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { SecurityScoreHero } from '@/components/dashboard/SecurityScoreHero';
import { SeverityStatCards } from '@/components/dashboard/SeverityStatCards';
import { ImmediateActions } from '@/components/dashboard/ImmediateActions';
import { VulnerabilityTrendChart } from '@/components/dashboard/VulnerabilityTrendChart';
import { ComplianceProgress } from '@/components/dashboard/ComplianceProgress';
import { AssetOverview } from '@/components/dashboard/AssetOverview';
import { ScanTimeline } from '@/components/dashboard/ScanTimeline';
import { GapAnalysisGadget } from '@/components/dashboard/GapAnalysisGadget';
import { EmptyState } from '@/components/dashboard/EmptyState';
import {
  DashboardStats,
  AssetTimeline,
  VulnerabilityAction,
  TrendDataPoint,
  ComplianceStatus,
  ScanRecord,
  ScheduledScan,
} from '@/types/dashboard';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [assets, setAssets] = useState<AssetTimeline[]>([]);
  const [immediateActions, setImmediateActions] = useState<VulnerabilityAction[]>([]);
  const [trendData, setTrendData] = useState<TrendDataPoint[]>([]);
  const [compliance, setCompliance] = useState<ComplianceStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [gapDangerous, setGapDangerous] = useState<any[]>([]);
  const [gapBalanced, setGapBalanced] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    if (!session?.user) {
      setLoading(false);
      return;
    }
    try {
      const [
        statsRes, assetsRes, actionsRes,
        trendRes, complianceRes, gapRes,
      ] = await Promise.all([
        fetch('/api/dashboard/stats'),
        fetch('/api/dashboard/assets'),
        fetch('/api/dashboard/immediate-actions'),
        fetch('/api/dashboard/trend'),
        fetch('/api/dashboard/compliance'),
        fetch('/api/dashboard/gap-analysis'),
      ]);

      const statsData = statsRes.ok ? await statsRes.json() : null;
      const assetsData = assetsRes.ok ? await assetsRes.json() : { assets: [] };
      const actionsData = actionsRes.ok ? await actionsRes.json() : { actions: [] };
      const trendData_ = trendRes.ok ? await trendRes.json() : { trend: [] };
      const complianceData = complianceRes.ok ? await complianceRes.json() : { compliance: [] };
      const gapData = gapRes.ok ? await gapRes.json() : { gaps: [], dangerousOverconfidence: [] };

      setStats(statsData?.stats || null);
      setAssets(assetsData.assets || []);
      setImmediateActions(actionsData.actions || []);
      setTrendData(trendData_.trend || []);
      setCompliance(complianceData.compliance || []);
      setGapDangerous(gapData.dangerousOverconfidence || []);
      setGapBalanced(gapData.gaps || []);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!loading && session?.user && assets.length === 0 && pathname !== '/onboarding') {
      router.push('/onboarding');
    }
  }, [loading, session, assets, router, pathname]);

  if (status === 'loading') {
    return (
      <div className="p-8 min-h-[60vh] flex items-center justify-center">
        <div className="max-w-7xl mx-auto text-center space-y-4">
          <div className="inline-block w-12 h-12 border-4 border-brand-primary/30 border-t-brand-primary rounded-full animate-spin" />
          <p className="text-slate-400 font-medium">보안 대시보드 데이터를 불러오는 중입니다...</p>
          <p className="text-sm text-slate-500">잠시만 기다려주세요</p>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    window.location.href = '/auth/login';
    return null;
  }

  const hasAssets = stats && stats.total_assets > 0 && assets.length > 0;

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">보안 대시보드</h1>
            <p className="text-sm text-slate-400 mt-0.5">자산별 진단 이력 및 갭 분석 현황</p>
          </div>
          <button
            onClick={() => router.push('/scan')}
            className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/80 text-white text-sm font-semibold rounded-lg transition-colors shadow-md"
          >
            + 새 스캔 시작
          </button>
        </div>

        {/* ───────────────────────────────────────────── */}
        {/* SECTION 1: Security Score + Severity Cards    */}
        {/* ───────────────────────────────────────────── */}
        {stats && stats.average_score > 0 && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2">
              <SecurityScoreHero
                score={stats.average_score}
                previousScore={Math.max(0, stats.average_score - 5)}
                weekChange={5}
                totalAssets={stats.total_assets || assets.length}
                scanCount={stats.total_scans || 0}
                issues={{
                  critical: stats.critical_issues || 0,
                  high: stats.high_issues || 0,
                  medium: stats.medium_issues || 0,
                  low: stats.low_issues || 0,
                }}
              />
            </div>
            <div>
              <SeverityStatCards
                stats={[
                  { label: 'Critical', count: stats.critical_issues || 0, deadline: '24시간 이내', color: 'critical' },
                  { label: 'High', count: stats.high_issues || 0, deadline: '7일 이내', color: 'high' },
                  { label: 'Medium', count: stats.medium_issues || 0, deadline: '30일 이내', color: 'medium' },
                  { label: 'Low', count: stats.low_issues || 0, deadline: '90일 이내', color: 'low' },
                ]}
              />
            </div>
          </div>
        )}

        {/* ───────────────────────────────────────────── */}
        {/* EMPTY STATE                                  */}
        {/* ───────────────────────────────────────────── */}
        {(!stats || stats.total_assets === 0) && (
          <EmptyState onAction="asset" />
        )}
        {stats && stats.total_assets > 0 && assets.length === 0 && (
          <EmptyState onAction="scan" />
        )}

        {/* ───────────────────────────────────────────── */}
        {/* SECTION 2: Trend Chart + Immediate Actions    */}
        {/* ───────────────────────────────────────────── */}
        {hasAssets && (
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
            <div className="xl:col-span-3">
              <VulnerabilityTrendChart data={trendData} />
            </div>
            <div className="xl:col-span-2">
              <ImmediateActions actions={immediateActions} />
            </div>
          </div>
        )}

        {/* ───────────────────────────────────────────── */}
        {/* SECTION 3: Asset + Compliance + Scan Timeline  */}
        {/* ───────────────────────────────────────────── */}
        {hasAssets && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <AssetOverview assets={assets} />
              <ComplianceProgress items={compliance} />
            </div>
            <ScanTimeline recentScans={[]} scheduledScans={[]} />
            {(gapDangerous.length > 0 || gapBalanced.length > 0) && (
              <GapAnalysisGadget
                gaps={gapBalanced}
                dangerousOverconfidence={gapDangerous}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
