'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { SecurityScoreHero } from '@/components/dashboard/SecurityScoreHero';
import { ImmediateActions } from '@/components/dashboard/ImmediateActions';
import { GapAnalysisGadget } from '@/components/dashboard/GapAnalysisGadget';
import { EmptyState } from '@/components/dashboard/EmptyState';
import MfaModal from '@/components/dashboard/MfaModal';
import { DashboardStats, AssetTimeline, VulnerabilityAction } from '@/types/dashboard';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [assets, setAssets] = useState<AssetTimeline[]>([]);
  const [immediateActions, setImmediateActions] = useState<VulnerabilityAction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (session?.user) {
      try {
        const [statsRes, assetsRes, actionsRes] = await Promise.all([
          fetch('/api/dashboard/stats'),
          fetch('/api/dashboard/assets'),
          fetch('/api/dashboard/immediate-actions'),
        ]);

        const statsData = statsRes.ok ? await statsRes.json() : null;
        const assetsData = assetsRes.ok ? await assetsRes.json() : { assets: [] };
        const actionsData = actionsRes.ok ? await actionsRes.json() : { actions: [] };

        setStats(statsData?.stats || null);
        setAssets(assetsData.assets || []);
        setImmediateActions(actionsData.actions || []);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    } else {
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
          <div className="inline-block w-12 h-12 border-4 border-brand-primary/30 border-t-brand-primary rounded-full animate-spin"></div>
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

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center border-b border-slate-900 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">보안 대시보드</h1>
            <p className="text-sm text-slate-400 mt-1">자산별 진단 이력 및 갭 분석</p>
          </div>
        </div>

        {/* Empty States */}
        {!stats ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center">
            <h3 className="text-lg font-bold text-white mb-4">보안 대시보드 로딩 중...</h3>
            <p className="text-slate-400">잠시만 기다려주세요</p>
          </div>
        ) : stats.total_assets === 0 ? (
          <EmptyState onAction="asset" />
        ) : assets.length === 0 ? (
          <EmptyState onAction="scan" />
        ) : (
          <>
            {/* Security Score Hero */}
            {stats.average_score > 0 && (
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
                  low: stats.low_issues || 0
                }}
              />
            )}

            {/* Immediate Actions */}
            {immediateActions.length > 0 && (
              <ImmediateActions actions={immediateActions} />
            )}

            {/* Gap Analysis Gadget */}
            <GapAnalysisGadget gaps={[]} dangerousOverconfidence={[]} />
          </>
        )}
      </div>
    </div>
  );
}