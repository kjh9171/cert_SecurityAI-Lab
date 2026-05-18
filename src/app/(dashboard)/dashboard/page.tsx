'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { 
  Server, Shield, AlertTriangle, CheckCircle, TrendingUp,
  Clock, ArrowRight, FileText, Target, Activity, Plus, Crown, CreditCard,
} from 'lucide-react';
import { SEV, scoreColor } from '@/data/mock-data';
import { hasFeature, PLAN_LABELS } from '@/lib/plan-features';
import type { PlanType } from '@/lib/plan-features';

interface DashboardStats {
  totalReports: number;
  criticalVulnerabilities: number;
  highCount: number;
  mediumVulnerabilities: number;
  lowCount: number;
  complianceScore: number;
  recentReports: Array<{
    id: string;
    title: string;
    status: string;
    riskLevel: string;
    vulnCount: number;
    highCount: number;
    score: number;
    createdAt: string;
  }>;
  controlStats?: {
    total: number;
    implemented: number;
    rate: number;
    statusCounts: Record<string, number>;
  };
  gapAnalysis?: {
    latestScore: number | null;
    latestYear: number | null;
    totalReports: number;
  };
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<DashboardStats>({
    totalReports: 0, criticalVulnerabilities: 0, highCount: 0,
    mediumVulnerabilities: 0, lowCount: 0, complianceScore: 0, recentReports: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchStats(); }, []);

  const fetchStats = async () => {
    try {
      const [reportsRes, controlsRes] = await Promise.all([
        fetch('/api/reports'),
        fetch('/api/controls'),
      ]);
      let reportsData = { total: 0, critical: 0, high: 0, medium: 0, low: 0, complianceScore: 0, reports: [] };
      if (reportsRes.ok) reportsData = await reportsRes.json();
      let controlStats = { total: 0, implemented: 0, rate: 0, statusCounts: {} as Record<string, number> };
      if (controlsRes.ok) {
        const c = await controlsRes.json();
        const categories = c.categories || [];
        let total = 0, implemented = 0;
        const sc: Record<string, number> = {};
        categories.forEach((cat: any) => {
          cat.items.forEach((item: any) => {
            total++;
            const s = item.userStatus?.status || '수립';
            sc[s] = (sc[s] || 0) + 1;
            if (s === '이행' || s === '문서화') implemented++;
          });
        });
        controlStats = { total, implemented, rate: total > 0 ? Math.round((implemented / total) * 100) : 0, statusCounts: sc };
      }
      setStats({
        totalReports: reportsData.total || 0,
        criticalVulnerabilities: reportsData.critical || 0,
        highCount: reportsData.high || 0,
        mediumVulnerabilities: reportsData.medium || 0,
        lowCount: reportsData.low || 0,
        complianceScore: reportsData.complianceScore || 0,
        recentReports: reportsData.reports || [],
        controlStats,
      });
    } catch (err) { console.error('Failed to fetch stats:', err); }
    finally { setLoading(false); }
  };

  const userPlan = (session?.user as any)?.plan || 'FREE';
  const userRole = (session?.user as any)?.role || 'USER';
  const isPremium = userPlan === 'PREMIUM';
  const isPaid = userPlan === 'STANDARD' || isPremium;

  const kpis = [
    { label: '등록 자산', value: stats.totalReports.toString(), sub: `진단 ${stats.totalReports}회`, icon: Server, color: 'text-cyan-400', bg: 'bg-cyan-900/30' },
    { label: '미조치 취약점', value: (stats.criticalVulnerabilities + stats.highCount).toString(), sub: `치명 ${stats.criticalVulnerabilities}건 포함`, icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-900/30' },
    { label: '준수율', value: `${stats.complianceScore}%`, sub: '보안 점수', icon: TrendingUp, color: 'text-green-400', bg: 'bg-green-900/30' },
    { label: '통제 이행률', value: `${stats.controlStats?.rate || 0}%`, sub: `${stats.controlStats?.implemented || 0}/${stats.controlStats?.total || 0} 항목`, icon: Shield, color: 'text-cyan-400', bg: 'bg-cyan-900/30' },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-800" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">대시보드</h1>
          <p className="mt-1 text-sm text-slate-400">보안 진단 및 ISMS-P 현황을 한눈에 확인하세요</p>
        </div>
        <Link href="/diagnose" className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Activity className="h-4 w-4" /> 새 진단 시작
        </Link>
      </div>

      {/* KPI 4열 그리드 */}
      <div className="grid gap-4 md:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-500">{k.label}</span>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${k.bg}`}>
                <k.icon className={`h-4 w-4 ${k.color}`} />
              </div>
            </div>
            <div className={`text-2xl font-bold ${k.color}`}>{k.value}</div>
            <div className="mt-1 text-[10px] text-slate-500">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* 플랜 정보 */}
      {!isPaid && (
        <div className="rounded-xl border border-yellow-800 bg-yellow-950/20 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-yellow-900/30">
              <Crown className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <div className="text-sm font-medium text-white">{PLAN_LABELS[userPlan as PlanType]} 플랜</div>
              <div className="text-[11px] text-slate-400">Standard 플랜으로 업그레이드하여 갭 분석, 운영명세서 등 고급 기능을 사용하세요</div>
            </div>
          </div>
          <Link href="/billing" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors shrink-0">
            <CreditCard className="h-3 w-3" /> 업그레이드
          </Link>
        </div>
      )}

      {/* 자산 진단 현황 & ISMS-P */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* 자산별 진단 현황 */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-white text-sm">자산 진단 현황</h3>
            <Link href="/assets" className="text-[11px] text-cyan-400 hover:text-cyan-300">전체 보기</Link>
          </div>
          {stats.recentReports.length === 0 ? (
            <div className="py-8 text-center">
              <Server className="h-8 w-8 text-slate-600 mx-auto mb-3" />
              <p className="text-xs text-slate-500">진단 기록이 없습니다</p>
            </div>
          ) : (
            <div className="space-y-1">
              {stats.recentReports.slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center gap-3 py-2.5 border-t border-slate-800/50">
                  <Server className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-white truncate">{r.title}</div>
                    <div className="text-[10px] text-slate-500">{new Date(r.createdAt).toLocaleDateString('ko-KR')}</div>
                  </div>
                  {r.score > 0 && (
                    <div className="text-sm font-bold shrink-0" style={{ color: scoreColor(r.score) }}>{r.score}</div>
                  )}
                  <div className="flex gap-1">
                    {r.highCount > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0" style={{ background: SEV.HIGH.light, color: SEV.HIGH.dark }}>H:{r.highCount}</span>
                    )}
                    {stats.criticalVulnerabilities > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0" style={{ background: SEV.CRITICAL.light, color: SEV.CRITICAL.dark }}>C:{stats.criticalVulnerabilities}</span>
                    )}
                  </div>
                  <Link href="/report" className="text-[10px] text-cyan-400 hover:text-cyan-300 shrink-0">보고서</Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ISMS-P 통제항목 이행률 */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-white text-sm">ISMS-P 통제항목 현황</h3>
            <Link href="/gap-analysis" className="text-[11px] text-cyan-400 hover:text-cyan-300">갭분석</Link>
          </div>
          <div className="flex items-center gap-4 mb-4">
            <div className="relative w-16 h-16">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="26" fill="none" stroke="#1e293b" strokeWidth="6" />
                <circle cx="32" cy="32" r="26" fill="none" stroke="#22d3ee" strokeWidth="6"
                  strokeDasharray={`${(stats.controlStats?.rate || 0) * 1.633} ${(100 - (stats.controlStats?.rate || 0)) * 1.633}`}
                  strokeLinecap="round" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white">{stats.controlStats?.rate || 0}%</span>
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="flex justify-between text-xs"><span className="text-slate-500">통제 항목</span><span className="text-white">{stats.controlStats?.total || 0}개</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-500">이행 완료</span><span className="text-green-400">{stats.controlStats?.implemented || 0}개</span></div>
              <div className="flex justify-between text-xs"><span className="text-slate-500">전체 이행률</span><span className="text-cyan-400 font-medium">{stats.controlStats?.rate || 0}%</span></div>
            </div>
          </div>
          {stats.controlStats?.statusCounts && Object.entries(stats.controlStats.statusCounts).map(([status, count]) => (
            <div key={status} className="flex items-center gap-2 py-1.5 border-t border-slate-800/50">
              <span className="text-xs text-slate-500 w-14">{status}</span>
              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-cyan-600" style={{ width: `${(count / (stats.controlStats?.total || 1)) * 100}%` }} />
              </div>
              <span className="text-xs text-slate-400 w-8 text-right">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 빠른 액션 + 최근 진단 */}
      <div className="grid gap-5 md:grid-cols-3">
        <Link href="/assets" className="group rounded-xl border border-slate-800 bg-slate-900/50 p-4 hover:border-cyan-700 transition-colors flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-900/30 text-cyan-400"><Plus className="h-4 w-4" /></div>
          <div><div className="text-sm font-medium text-white">새 자산 등록</div><div className="text-[10px] text-slate-500">서버, 네트워크 장비 추가</div></div>
        </Link>
        <Link href="/diagnose" className="group rounded-xl border border-slate-800 bg-slate-900/50 p-4 hover:border-cyan-700 transition-colors flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-900/30 text-cyan-400"><Activity className="h-4 w-4" /></div>
          <div><div className="text-sm font-medium text-white">서버 진단 시작</div><div className="text-[10px] text-slate-500">스크립트 다운로드 → 업로드</div></div>
        </Link>
        <Link href="/report" className="group rounded-xl border border-slate-800 bg-slate-900/50 p-4 hover:border-cyan-700 transition-colors flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-900/30 text-cyan-400"><FileText className="h-4 w-4" /></div>
          <div><div className="text-sm font-medium text-white">보고서 보기</div><div className="text-[10px] text-slate-500">진단 결과 PDF 다운로드</div></div>
        </Link>
      </div>
    </div>
  );
}
