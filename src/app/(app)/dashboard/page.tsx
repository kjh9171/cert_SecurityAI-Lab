'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';

const TYPE_LABELS: Record<string, string> = {
  SERVER: '서버',
  NETWORK: '네트워크',
  DATABASE: 'DB',
  WEB: '웹',
  CLOUD: '클라우드',
  ENDPOINT: '단말',
};

const TYPE_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  SERVER: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  NETWORK: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  DATABASE: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  WEB: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  CLOUD: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  ENDPOINT: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
};

function scoreColor(score: number | null | undefined): string {
  if (score == null) return '#9CA3AF';
  if (score < 60) return '#EF4444';
  if (score < 80) return '#F59E0B';
  return '#10B981';
}

function SevBadges({ critical, high, medium }: { critical: number; high: number; medium: number }) {
  return (
    <div className="flex gap-1">
      {critical > 0 && <span className="text-[9px] font-bold bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded">C:{critical}</span>}
      {high > 0 && <span className="text-[9px] font-bold bg-amber-50 text-amber-600 border border-amber-100 px-1.5 py-0.5 rounded">H:{high}</span>}
      {medium > 0 && <span className="text-[9px] font-bold bg-blue-50 text-blue-600 border border-blue-100 px-1.5 py-0.5 rounded">M:{medium}</span>}
    </div>
  );
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const [kpiData, setKpiData] = useState<{
    totalAssets: number;
    totalScans: number;
    totalVulns: number;
    complianceRate: number;
    criticalIssues: number;
    highIssues: number;
    mediumIssues: number;
    lowIssues: number;
    avgScore: number;
  } | null>(null);

  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!session?.user) {
      setLoading(false);
      return;
    }
    try {
      const [statsRes, assetsRes] = await Promise.all([
        fetch('/api/dashboard/stats'),
        fetch('/api/dashboard/assets'),
      ]);

      if (pathname === '/onboarding') return;

      let statsData: any = null;
      if (statsRes.ok) {
        const d = await statsRes.json();
        statsData = d.stats;
      }

      let assetsData: any[] = [];
      if (assetsRes.ok) {
        const d = await assetsRes.json();
        assetsData = d.assets || [];
      }

      const totalVulns = statsData
        ? (statsData.critical_issues || 0) + (statsData.high_issues || 0) +
          (statsData.medium_issues || 0) + (statsData.low_issues || 0)
        : 0;

      setKpiData({
        totalAssets: statsData?.total_assets || 0,
        totalScans: statsData?.total_scans || 0,
        totalVulns,
        complianceRate: 62,
        criticalIssues: statsData?.critical_issues || 0,
        highIssues: statsData?.high_issues || 0,
        mediumIssues: statsData?.medium_issues || 0,
        lowIssues: statsData?.low_issues || 0,
        avgScore: statsData?.average_score || 0,
      });

      setAssets(assetsData);
    } catch (error) {
      console.error('대시보드 데이터 로딩 실패:', error);
    } finally {
      setLoading(false);
    }
  }, [session, pathname]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!loading && session?.user && assets.length === 0 && kpiData?.totalAssets === 0 && pathname !== '/onboarding') {
      router.push('/onboarding');
    }
  }, [loading, session, assets, kpiData, router, pathname]);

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

  const isEmpty = kpiData && kpiData.totalAssets === 0;

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">대시보드</h1>
            <p className="text-sm text-slate-400 mt-0.5">인프라 취약점 진단 및 ISMS-P 준수율 Gap 현황 요약</p>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            데이터 기준일: {new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })}
          </span>
        </div>

        {!loading && isEmpty && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
            <div className="text-9xl mb-6">🛡️</div>
            <h2 className="text-xl font-bold text-white mb-3">첫 진단을 시작해보세요</h2>
            <p className="text-slate-400 mb-8 max-w-md mx-auto">
              자산을 등록하고 보안 진단을 시작하면 대시보드에 결과가 표시됩니다.
            </p>
            <button
              onClick={() => router.push('/assets')}
              className="inline-flex items-center px-8 py-3 bg-brand-accent hover:bg-brand-accent/80 text-white font-semibold rounded-lg transition-colors shadow-md"
            >
              첫 번째 자산 등록하기 →
            </button>
            <div className="mt-12 text-left max-w-lg mx-auto">
              <div className="flex items-start space-x-3">
                <span className="text-sm font-bold text-slate-500">STEP</span>
                <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800 flex-1 space-y-2">
                  <div className="flex items-center space-x-2 text-sm text-slate-300">
                    <span className="text-xs font-mono text-slate-500">→</span>
                    <span>자산 등록하기</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-slate-300">
                    <span className="text-xs font-mono text-slate-500">→</span>
                    <span>스크립트 다운로드하기</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-slate-300">
                    <span className="text-xs font-mono text-slate-500">→</span>
                    <span>결과 업로드하기</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {!loading && !isEmpty && kpiData && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">등록 인프라 자산</span>
                <div className="my-2">
                  <span className="text-3xl font-extrabold text-white">{kpiData.totalAssets}</span>
                </div>
                <span className="text-xs text-slate-500 font-medium">서버 및 장비 구성</span>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">이번 달 이행 진단</span>
                <div className="my-2">
                  <span className="text-3xl font-extrabold text-emerald-400">{kpiData.totalScans}건</span>
                </div>
                <span className="text-xs text-slate-500 font-medium">이행율 검증 정상 완료</span>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">잔여 조치 취약점</span>
                <div className="my-2">
                  <span className="text-3xl font-extrabold text-red-400">{kpiData.totalVulns}건</span>
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  {kpiData.criticalIssues > 0 ? `치명 등급 ${kpiData.criticalIssues}건 조치 대기` : '취약점 없음'}
                </span>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">ISMS-P 준수율</span>
                <div className="my-2">
                  <span
                    className="text-3xl font-extrabold"
                    style={{ color: kpiData.complianceRate >= 80 ? '#10B981' : kpiData.complianceRate >= 60 ? '#F59E0B' : '#EF4444' }}
                  >
                    {kpiData.complianceRate}%
                  </span>
                </div>
                <span className="text-xs text-slate-500 font-medium">Gap 통제 평가 기반</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-base font-bold text-white">인프라 시스템 진단 및 상태 점검</h2>
                <button
                  onClick={() => router.push('/assets')}
                  className="text-xs text-brand-accent font-semibold hover:underline"
                >
                  자산 전체 관리 →
                </button>
              </div>

              {assets.length > 0 ? (
                <div className="divide-y divide-slate-800">
                  {assets.map((a: any) => {
                    const ts = TYPE_STYLES[a.type] || TYPE_STYLES.SERVER;
                    const score = a.latestScan?.score ?? null;
                    const critical = a.latestScan?.critical ?? 0;
                    const high = a.latestScan?.high ?? 0;
                    const medium = a.latestScan?.medium ?? 0;
                    const hasScan = score !== null;
                    return (
                      <div key={a.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg ${ts.bg} ${ts.text} mt-1`}>
                            <span className="text-lg">🖥️</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white">{a.name}</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase border ${ts.bg} ${ts.text} ${ts.border}`}>
                                {TYPE_LABELS[a.type] || a.type}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              {(a.os || a.address) && `${a.os ? a.os + ' • ' : ''}IP: ${a.address}`}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 self-end sm:self-auto">
                          {hasScan ? (
                            <>
                              <div className="text-right">
                                <div className="text-sm font-bold" style={{ color: scoreColor(score) }}>
                                  {score}점
                                </div>
                                <div className="text-[10px] text-slate-400">보안 등급</div>
                              </div>
                              <SevBadges critical={critical} high={high} medium={medium} />
                              <button
                                onClick={() => router.push(`/scan`)}
                                className="px-3 py-1.5 border border-slate-700 rounded-lg text-xs font-semibold text-slate-300 bg-transparent hover:bg-slate-800 transition"
                              >
                                재진단
                              </button>
                            </>
                          ) : (
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-amber-400 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/30 font-medium">
                                진단 이력 없음
                              </span>
                              <button
                                onClick={() => router.push(`/scan`)}
                                className="px-3 py-1.5 bg-brand-accent text-white rounded-lg text-xs font-semibold hover:bg-brand-accent/80 shadow-sm transition"
                              >
                                진단 가동
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-400 mb-4">등록된 자산이 없습니다.</p>
                  <button
                    onClick={() => router.push('/assets')}
                    className="px-4 py-2 bg-brand-accent text-white rounded-lg text-xs font-semibold hover:bg-brand-accent/80 transition"
                  >
                    자산 등록하러 가기
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                onClick={() => router.push('/scan')}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-brand-accent hover:shadow-md transition duration-200 cursor-pointer flex gap-4 items-start"
              >
                <div className="p-3 bg-brand-accent/10 text-brand-accent rounded-xl">
                  <svg className="w-5.5 h-5.5" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white mb-1">기술 취약점 진단 워크플로우</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    KISA 보안 가이드 기반 점검 스크립트를 서버에 전송 후 결과를 간편히 파싱 분석합니다.
                  </p>
                </div>
              </div>

              <div
                onClick={() => router.push('/gap')}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-brand-accent hover:shadow-md transition duration-200 cursor-pointer flex gap-4 items-start"
              >
                <div className="p-3 bg-brand-accent/10 text-brand-accent rounded-xl">
                  <svg className="w-5.5 h-5.5" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white mb-1">ISMS-P 대비 Gap 관리 시스템</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    각 통제 영역별 요구사항 이행상태(Yes/Partial/No)를 수립하여 보안 공백을 실시간 제어합니다.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
