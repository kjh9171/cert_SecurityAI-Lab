'use client';
import { useState, useEffect, useMemo, useCallback, Fragment } from 'react';
import Link from '@/lib/router-link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { BadgeProps } from '@/components/ui/Badge';
import KPIDashboard from '@/components/admin/KPIDashboard';
import { LogSearchBar } from '@/components/admin/LogSearchBar';
import { LogTable } from '@/components/admin/LogTable';
import { LogPagination } from '@/components/admin/LogPagination';
import { useLogs } from '@/components/admin/hooks/useLogs';
import { SeveritySummary } from '@/components/admin/SeveritySummary';
import { AnomalyCard } from '@/components/admin/AnomalyCard';
import { useAnomalies } from '@/components/admin/hooks/useAnomalies';

// ============================================================
// Types
// ============================================================
interface Stats {
  totalUsers: number; freeUsers: number; proUsers: number; enterpriseUsers: number;
  totalScans: number; totalChecklists: number; totalGapAnalyses: number;
  totalInquiries: number; pendingInquiries: number; totalNotices: number;
  totalManuals: number; totalReports: number; mrr: number;
}

interface OverviewData {
  totalUsers: number; freeUsers: number; proUsers: number; enterpriseUsers: number;
  totalAssets: number; totalDiagnostics: number; totalScans: number;
  mrr: number; totalGapAnalyses: number; totalManuals: number;
  totalReports: number; totalInquiries: number; pendingInquiries: number;
  totalNotices: number; recentActivity: ActivityLog[]; recentNotifications: unknown[];
  adminActivities: unknown[];
  subscriptionAnalytics?: {
    statusDistribution: { pending: number; completed: number; cancelled: number; refunded: number; rejected: number; total: number };
    monthlyTrend: { month: string; count: number; revenue: number }[];
    churnRate: number;
    cancelledLast30d: number;
  };
}

interface ActivityLog {
  id: string;
  userId: string;
  type: string;
  action: string;
  target: string | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  user: { name: string | null; email: string | null; role: string } | null;
}

interface Asset {
  id: string;
  name: string;
  type: string;
  address: string;
  status: string;
  createdAt: string;
  user: { name: string | null; email: string | null };
}

interface Scan {
  id: string;
  fileName: string;
  originalName: string;
  status: string;
  score: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  createdAt: string;
  user: { name: string | null; email: string | null };
  asset: { name: string | null; type: string | null };
}

interface Report {
  id: string;
  title: string;
  type: string;
  status: string;
  version?: string;
  createdAt: string;
  user: { name: string | null; email: string | null };
  asset: { name: string | null; type: string | null };
}

interface Pagination {
  page: number;
  totalPages: number;
  totalCount?: number;
}

interface HealthData {
  status: string;
  responseTimeMs: number;
  environment: string;
  version: string;
  database: { connected: boolean; latency: number };
  users: { total: number; active24h: number };
  pending: { inquiries: number; unreadNotifications: number };
  activity: {
    scans24h: number;
    totalScans: number;
    totalAssets: number;
    totalReports: number;
    totalDiagnostics: number;
    totalGapAnalyses: number;
  };
  errors: {
    recent24h: number;
    logs: { id: string; time: string; action: string; user: string }[];
  };
}

interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  enabled: boolean;
  plans: string[] | string;
}

interface AiUsageModelStat {
  model: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number | string;
}

interface AiUsageLog {
  id: string;
  createdAt: string;
  model: string;
  operation: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd?: number | string | null;
  status: string;
  user?: { name: string | null; email: string | null } | null;
}

interface AiUsageData {
  summary: {
    today: { requests: number; costUsd: number | string };
    thisMonth: { requests: number; costUsd: number | string };
    byModel: AiUsageModelStat[];
  };
  logs: AiUsageLog[];
  pagination: { page: number; totalPages: number; totalCount: number };
}

// ============================================================
// Constants
// ============================================================


// ============================================================
// Main Component
// ============================================================
const LOG_TYPE_BADGE: Record<string, BadgeProps['variant']> = {
  LOGIN: 'neutral',
  LOGOUT: 'neutral',
  ADMIN_ACTION: 'high',
  SCAN_UPLOAD: 'medium',
  ASSET_DELETE: 'critical',
};

const LOG_TYPE_LABELS: Record<string, string> = {
  LOGIN: '로그인',
  LOGOUT: '로그아웃',
  ADMIN_ACTION: '관리자',
  SCAN_UPLOAD: '업로드',
  ASSET_DELETE: '삭제',
};

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'logs' | 'anomalies' | 'health' | 'features' | 'assets' | 'scans' | 'reports' | 'training-videos'>('dashboard');
  const [scanStats, setScanStats] = useState<{ avgScore: number; critical: number; high: number; medium: number; low: number } | null>(null);

  const [, setTrainingVideos] = useState<unknown[]>([]);
  const [, setTrainingVideosLoading] = useState(false);
  const [, setTrainingVideosPagination] = useState<Pagination | null>(null);

  // Logs state (via custom hook)
  const {
    logsData, logsLoading, logPage,
    logSearch, logType, logDateFrom, logDateTo,
    setLogSearch, setLogType, setLogDateFrom, setLogDateTo,
    loadLogs, resetFilters,
  } = useLogs();

  // Anomalies state (via custom hook)
  const { anomaliesData, anomaliesLoading, loadAnomalies } = useAnomalies();

  // Health state
  const [healthData, setHealthData] = useState<HealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);

  // Features tab state
  const [featuresLoading, setFeaturesLoading] = useState(false);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlag[]>([]);
  const [aiUsageData, setAiUsageData] = useState<AiUsageData | null>(null);
  const [aiUsageLoading, setAiUsageLoading] = useState(false);
  const [ffNewKey, setFfNewKey] = useState('');
  const [ffNewName, setFfNewName] = useState('');
  const [ffNewPlans, setFfNewPlans] = useState<string[]>(['FREE', 'PRO', 'ENTERPRISE']);

  // Assets tab state
  const [assets, setAssets] = useState<Asset[]>([]);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [assetsPagination, setAssetsPagination] = useState<Pagination | null>(null);

  // Scans tab state
  const [scans, setScans] = useState<Scan[]>([]);
  const [scansLoading, setScansLoading] = useState(false);
  const [scansPagination, setScansPagination] = useState<Pagination | null>(null);
  const [scansSearch, setScansSearch] = useState('');

  // Reports tab state
  const [reports, setReports] = useState<Report[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsPagination, setReportsPagination] = useState<Pagination | null>(null);
  const [expandedReportGroups, setExpandedReportGroups] = useState<Set<string>>(new Set());

  const groupedReports = useMemo(() => {
    const groupsMap = new Map<string, Report[]>();
    reports.forEach(report => {
      const key = report.title;
      if (!groupsMap.has(key)) groupsMap.set(key, []);
      groupsMap.get(key)!.push(report);
    });
    return Array.from(groupsMap.entries())
      .map(([title, items]) => ({ title, items }))
      .sort((a, b) => {
        const aLatest = Math.max(...a.items.map(r => new Date(r.createdAt).getTime()));
        const bLatest = Math.max(...b.items.map(r => new Date(r.createdAt).getTime()));
        return bLatest - aLatest;
      });
  }, [reports]);

  const toggleReportGroup = useCallback((title: string) => {
    setExpandedReportGroups(prev => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }, []);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (activeTab === 'logs') { setError(null); loadLogs(); }
    if (activeTab === 'anomalies') { setError(null); loadAnomalies(); }
    if (activeTab === 'health') { setError(null); loadHealth(); }
    if (activeTab === 'features') { 
      setError(null); 
      loadFeatures(); 
      loadAiUsage(); 
    }
    if (activeTab === 'assets') { setError(null); loadAssets(); }
    if (activeTab === 'scans') { setError(null); loadScans(); }
    if (activeTab === 'reports') { setError(null); loadReports(); }
    if (activeTab === 'training-videos') { setError(null); loadTrainingVideos(); }
    // Loaders are re-created on every render; this effect intentionally re-runs only when the tab changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    const timeoutId = setTimeout(() => {
      setError('데이터를 불러오는 중 시간이 초과되었습니다. 서버 상태를 확인해주세요.');
      setLoading(false);
    }, 10000);
    try {
      const [overviewRes, statsRes] = await Promise.all([
        fetch('/api/admin?tab=overview'),
        fetch('/api/admin/stats'),
      ]);
      
      clearTimeout(timeoutId);
      
      if (overviewRes.ok) {
        const d = await overviewRes.json();
        if (d && d.overview) {
          setOverviewData(d.overview);
        } else {
          setError('관리자 데이터를 불러올 수 없습니다. 데이터베이스 연결을 확인해주세요.');
        }
      } else {
        setError(`API 오류 (${overviewRes.status}): 관리자 데이터를 불러올 수 없습니다.`);
      }
      
      if (statsRes.ok) {
        const d = await statsRes.json();
        const s = d.stats;
        if (s) {
          setStats({
            totalUsers: s.totalUsers,
            freeUsers: s.planDistribution?.FREE || 0,
            proUsers: s.planDistribution?.PRO || 0,
            enterpriseUsers: s.planDistribution?.ENTERPRISE || 0,
            totalScans: s.totalScans,
            totalChecklists: 0,
            totalGapAnalyses: 0,
            totalInquiries: s.totalInquiries,
            pendingInquiries: s.pendingInquiries,
            totalNotices: s.totalNotices,
            totalManuals: 0,
            totalReports: 0,
            mrr: s.mrr || 0,
          });
          setScanStats({
            avgScore: s.avgScore,
            critical: s.critical,
            high: s.high,
            medium: s.medium,
            low: s.low,
          });
        }
      }
    } catch (err) {
      clearTimeout(timeoutId);
      setError('서버 연결에 실패했습니다. 네트워크 상태를 확인하고 다시 시도해주세요.');
      console.error('Admin load error:', err);
    }
    setLoading(false);
  };

  // loadLogs and loadAnomalies are now managed via useLogs() and useAnomalies() hooks

  const loadHealth = async () => {
    setHealthLoading(true);
    try {
      const res = await fetch('/api/admin/health');
      if (res.ok) setHealthData(await res.json());
    } catch (err) {
      console.error('Health check failed:', err);
    }
    setHealthLoading(false);
  };

  const loadFeatures = async () => {
    setFeaturesLoading(true);
    try {
      const res = await fetch('/api/admin/feature-flags');
      if (res.ok) {
        const data = await res.json();
        setFeatureFlags(data.flags || []);
      }
    } catch (err) {
      console.error('Load features failed:', err);
    }
    setFeaturesLoading(false);
  };

  const loadAiUsage = async () => {
    setAiUsageLoading(true);
    try {
      const res = await fetch('/api/admin/ai-usage');
      if (res.ok) {
        const data = await res.json();
        setAiUsageData(data);
      }
    } catch (err) {
      console.error('Load AI usage failed:', err);
    }
    setAiUsageLoading(false);
  };

  const loadAssets = async () => {
    setAssetsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin?tab=assets');
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
        setAssetsPagination(data.pagination || null);
      } else {
        setError('자산 데이터를 불러오지 못했습니다.');
      }
    } catch (err) {
      console.error('Load assets failed:', err);
      setError('자산 데이터 로드 중 네트워크 오류가 발생했습니다.');
    }
    setAssetsLoading(false);
  };

  const loadScans = async () => {
    setScansLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin?tab=scans');
      if (res.ok) {
        const data = await res.json();
        setScans(data.scans || []);
        setScansPagination(data.pagination || null);
      } else {
        setError('진단 데이터를 불러오지 못했습니다.');
      }
    } catch (err) {
      console.error('Load scans failed:', err);
      setError('진단 데이터 로드 중 네트워크 오류가 발생했습니다.');
    }
    setScansLoading(false);
  };

   const loadReports = async () => {
     setReportsLoading(true);
     setError(null);
     try {
       const res = await fetch('/api/admin?tab=reports');
       if (res.ok) {
         const data = await res.json();
         setReports(data.reports || []);
         setReportsPagination(data.pagination || null);
       } else {
         setError('보고서 데이터를 불러오지 못했습니다.');
       }
     } catch (err) {
       console.error('Load reports failed:', err);
       setError('보고서 데이터 로드 중 네트워크 오류가 발생했습니다.');
     }
     setReportsLoading(false);
   };

   const loadTrainingVideos = async () => {
     setTrainingVideosLoading(true);
     setError(null);
     try {
       const res = await fetch('/api/admin/training-videos');
       if (res.ok) {
         const data = await res.json();
         setTrainingVideos(data.videos || []);
         setTrainingVideosPagination(data.pagination || null);
       } else {
         setError('교육 비디오 데이터를 불러오지 못했습니다.');
       }
     } catch (err) {
       console.error('Load training videos failed:', err);
       setError('교육 비디오 데이터 로드 중 네트워크 오류가 발생했습니다.');
     }
     setTrainingVideosLoading(false);
   };

   // Feature Flag CRUD
  const createFeatureFlag = async () => {
    if (!ffNewKey || !ffNewName) return;
    try {
      const res = await fetch('/api/admin/feature-flags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: ffNewKey, name: ffNewName, plans: ffNewPlans }),
      });
      if (res.ok) {
        setFfNewKey('');
        setFfNewName('');
        loadFeatures();
      }
    } catch (err) {
      console.error('Create feature flag failed:', err);
    }
  };

  const updateFeatureFlag = async (id: string, data: Partial<{ enabled: boolean; plans: string[]; name: string; description: string }>) => {
    try {
      const res = await fetch('/api/admin/feature-flags', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...data }),
      });
      if (res.ok) {
        loadFeatures();
      }
    } catch (err) {
      console.error('Update feature flag failed:', err);
    }
  };

  const deleteFeatureFlag = async (id: string) => {
    if (!confirm('이 기능 플래그를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/feature-flags?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadFeatures();
      }
    } catch (err) {
      console.error('Delete feature flag failed:', err);
    }
  };

  if (loading && !error) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Dashboard</p>
            <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">관리자 대시보드</h1>
          </div>
        </div>
        <div className="border border-[#dc2626]/30 bg-[#dc2626]/[0.04] p-8 text-center">
          <svg className="mx-auto mb-4 h-6 w-6 text-[#dc2626]/80" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.14em] text-[#dc2626]">데이터 로딩 실패</p>
          <p className="mb-4 break-keep text-[12px] text-[#737373]">{error}</p>
          <button
            onClick={() => { setError(null); loadData(); }}
            className="border border-[#d1d5db] bg-transparent px-4 py-2 text-[12px] font-medium text-[#3a3a3a] transition-colors hover:border-[#10b981] hover:text-[#10b981]"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Dashboard</p>
            <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">관리자 대시보드</h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-b border-[#e2e8f0] pb-2">
          <button onClick={() => setActiveTab('dashboard')} className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${activeTab === 'dashboard' ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}>대시보드</button>
          <button onClick={() => setActiveTab('logs')} className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${activeTab === 'logs' ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}>로그 모니터링</button>
          <button onClick={() => setActiveTab('anomalies')} className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${activeTab === 'anomalies' ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}>이상행위 탐지</button>
          <button onClick={() => setActiveTab('health')} className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${activeTab === 'health' ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}>시스템 상태</button>
          <button onClick={() => setActiveTab('features')} className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${activeTab === 'features' ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}>기능 플래그 & AI 사용량</button>
          <button onClick={() => setActiveTab('assets')} className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${activeTab === 'assets' ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}>사용자 자산</button>
          <button onClick={() => setActiveTab('scans')} className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${activeTab === 'scans' ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}>전체 진단</button>
          <button onClick={() => setActiveTab('reports')} className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${activeTab === 'reports' ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}>전체 보고서</button>
          <Link href="/admin/training-videos" className="border border-[#d1d5db] bg-transparent px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#666666] transition-colors hover:border-[#10b981]/70 hover:text-[#10b981]">교육 비디오 관리</Link>
        </div>
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <>
          {/* KPI Widgets */}
          {stats && (
            <KPIDashboard stats={{
              totalUsers: stats.totalUsers,
              freeUsers: stats.freeUsers,
              proUsers: stats.proUsers,
              enterpriseUsers: stats.enterpriseUsers,
              mrr: stats.mrr,
              totalScans: stats.totalScans,
              pendingInquiries: stats.pendingInquiries,
              avgScore: scanStats?.avgScore,
              critical: scanStats?.critical,
              high: scanStats?.high,
              medium: scanStats?.medium,
              low: scanStats?.low,
            }} />
          )}

          {/* Quick Stats - Moved Above Activity Log */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <a href="/admin/users" className="block border border-[#e2e8f0] bg-white p-4 transition-colors hover:border-[#10b981]/50">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">회원 관리</p>
                  <p className="mt-3 text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{stats?.totalUsers || 0}명</p>
                </div>
                <span className="shrink-0 text-[#929292]">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                  </svg>
                </span>
              </div>
            </a>
            <a href="/admin/scans" className="block border border-[#e2e8f0] bg-white p-4 transition-colors hover:border-[#10b981]/50">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">서버진단</p>
                  <p className="mt-3 text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{stats?.totalScans || 0}건</p>
                </div>
                <span className="shrink-0 text-[#929292]">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                  </svg>
                </span>
              </div>
            </a>
            <a href="/admin/inquiries" className="block border border-[#e2e8f0] bg-white p-4 transition-colors hover:border-[#10b981]/50">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">문의사항</p>
                  <p className="mt-3 text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{stats?.pendingInquiries || 0}건 대기</p>
                </div>
                <span className="shrink-0 text-[#929292]">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
                  </svg>
                </span>
              </div>
            </a>
            <a href="/admin/notices" className="block border border-[#e2e8f0] bg-white p-4 transition-colors hover:border-[#10b981]/50">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">공지사항</p>
                  <p className="mt-3 text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{stats?.totalNotices || 0}건</p>
                </div>
                <span className="shrink-0 text-[#929292]">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                </span>
              </div>
            </a>
          </div>

          {/* 구독 분석 */}
          {(() => {
            const sa = overviewData?.subscriptionAnalytics;
            if (!sa) return null;
            const recent = sa.monthlyTrend.slice(-6);
            const maxCount = Math.max(...recent.map(x => x.count), 1);
            return (
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">구독 분석</h3>
                  <a href="/admin/payments" className="text-[12px] text-[#737373] underline-offset-2 transition-colors hover:text-[#10b981] hover:underline">전체 결제 내역 →</a>
                </div>
                <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
                  <div className="border border-[#e2e8f0] p-3 text-center">
                    <p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">{sa.statusDistribution.total}</p>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">전체 구독</p>
                  </div>
                  <div className="border border-emerald-500/30 bg-emerald-500/[0.06] p-3 text-center">
                    <p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-emerald-600">{sa.statusDistribution.completed}</p>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-emerald-600/70">활성</p>
                  </div>
                  <div className="border border-amber-500/30 bg-amber-500/[0.06] p-3 text-center">
                    <p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-amber-600">{sa.statusDistribution.pending}</p>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-amber-600/70">대기</p>
                  </div>
                  <div className="border border-[#dc2626]/30 bg-[#dc2626]/[0.06] p-3 text-center">
                    <p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#dc2626]">{sa.churnRate}%</p>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#dc2626]/70">전체 해지율</p>
                  </div>
                  <div className="border border-[#e2e8f0] p-3 text-center">
                    <p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">${(overviewData?.mrr || 0).toLocaleString()}</p>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">월간 매출 (USD)</p>
                  </div>
                </div>
                <div>
                  <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">월별 신규 구독 (최근 12개월)</p>
                  <div className="flex h-20 items-end gap-1.5">
                    {recent.map((m) => {
                      const height = Math.max(8, (m.count / maxCount) * 72);
                      return (
                        <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                          <span className="font-mono text-[12px] text-[#888888]">{m.count}</span>
                          <div
                            className="w-full bg-[#dcdcdc]"
                            style={{ height: `${height}px` }}
                          />
                          <span className="font-mono text-[12px] text-[#9c9c9c]">{m.month.slice(5)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Card>
            );
          })()}

          {/* Unified Activity Log */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">최근 활동 내역</h3>
              <Button variant="outline" size="sm" onClick={loadData}>
                <svg className="mr-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                새로고침
              </Button>
            </div>
            
            {overviewData?.recentActivity && overviewData.recentActivity.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-[12px]">
                  <thead className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                    <tr>
                      <th className="px-3 py-2.5 font-normal">일시</th>
                      <th className="px-3 py-2.5 font-normal">사용자</th>
                      <th className="px-3 py-2.5 font-normal">활동내역</th>
                      <th className="px-3 py-2.5 font-normal">상세</th>
                      <th className="px-3 py-2.5 font-normal">비고</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overviewData.recentActivity.slice(0, 10).map((log, idx: number) => (
                      <tr key={idx} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[12px] text-[#888888]">
                          {new Date(log.createdAt).toLocaleString('ko-KR')}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className={`h-2 w-2 rounded-full ${log.user?.role === 'ADMIN' ? 'bg-[#dc2626]/80' : 'bg-[#cccccc]'}`} />
                            <span className="text-[#555555]">{log.user?.name || log.user?.email || '-'}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant={LOG_TYPE_BADGE[log.type] || 'neutral'}>
                            {LOG_TYPE_LABELS[log.type] || log.type}
                          </Badge>
                        </td>
                        <td className="max-w-[200px] truncate px-3 py-2.5 text-[#737373]" title={log.action || ''}>
                          {log.action || '-'}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[12px] text-[#9c9c9c]">{log.ip || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-4 text-center text-[12px] text-[#888888]">최근 활동이 없습니다.</p>
            )}
          </Card>
        </>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <>
          <LogSearchBar
            searchValue={logSearch}
            typeValue={logType}
            dateFrom={logDateFrom}
            dateTo={logDateTo}
            availableFilters={logsData?.filters}
            onSearch={() => loadLogs(true)}
            onReset={() => { resetFilters(); loadLogs(true); }}
            onChange={(field, value) => {
              if (field === 'search') setLogSearch(value);
              else if (field === 'type') setLogType(value);
              else if (field === 'dateFrom') setLogDateFrom(value);
              else if (field === 'dateTo') setLogDateTo(value);
            }}
          />

          <Card>
            <LogTable logs={logsData?.logs || []} isLoading={logsLoading} />
            {logsData?.pagination && (
              <LogPagination
                pagination={logsData.pagination}
                currentPage={logPage}
                onPageChange={() => { /* page tracking handled by loadLogs */ }}
              />
            )}
          </Card>
        </>
      )}

      {/* Anomalies Tab */}
      {activeTab === 'anomalies' && (
        <>
          {anomaliesData?.summary && (
            <SeveritySummary
              total={anomaliesData.summary.total}
              critical={anomaliesData.summary.critical}
              high={anomaliesData.summary.high}
              medium={anomaliesData.summary.medium}
              low={anomaliesData.summary.low}
            />
          )}
          <Card>
            <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">이상행위 목록</h3>
            {anomaliesLoading ? (
              <div className="flex h-32 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" /></div>
            ) : (
              <div className="space-y-3">
                {(!anomaliesData?.anomalies || anomaliesData.anomalies.length === 0) ? (
                  <p className="py-8 text-center text-[12px] text-[#888888]">탐지된 이상행위가 없습니다.</p>
                ) : (
                  anomaliesData.anomalies.map((a, i: number) => (
                    <AnomalyCard
                      key={a.id || i}
                      type={a.type}
                      title={a.title}
                      description={a.description}
                      severity={a.severity}
                      count={a.count}
                      samples={a.samples}
                      lastAt={a.lastAt}
                    />
                  ))
                )}
              </div>
            )}
          </Card>
        </>
      )}

      {/* Health Tab */}
      {activeTab === 'health' && (
        <>
          {healthLoading ? (
            <div className="flex h-64 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" /></div>
          ) : (
            <>
              <div className={`border p-4 ${healthData?.status === 'healthy' ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-600' : healthData?.status === 'degraded' ? 'border-amber-500/30 bg-amber-500/[0.06] text-amber-600' : 'border-[#dc2626]/30 bg-[#dc2626]/[0.06] text-[#dc2626]'}`}>
                <div className="flex items-center gap-3">
                  <div className={`h-2 w-2 rounded-full ${healthData?.status === 'healthy' ? 'bg-emerald-400' : healthData?.status === 'degraded' ? 'bg-amber-400' : 'bg-[#dc2626]'}`} />
                  <div>
                    <p className="text-[12px] font-medium">시스템 상태: {healthData?.status === 'healthy' ? '정상' : healthData?.status === 'degraded' ? '저하됨' : '오류'}</p>
                    <p className="mt-0.5 font-mono text-[12px] uppercase tracking-[0.1em] opacity-70">응답 시간: {healthData?.responseTimeMs}ms | 환경: {healthData?.environment} | 버전: {healthData?.version}</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Card><h4 className="mb-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">데이터베이스</h4><div className="mb-2 flex items-center gap-2"><div className={`h-2 w-2 rounded-full ${healthData?.database?.connected ? 'bg-emerald-400' : 'bg-[#dc2626]'}`} /><span className="text-[12px] text-white">{healthData?.database?.connected ? '연결됨' : '연결 끊김'}</span></div><p className="font-mono text-[12px] text-[#888888]">지연시간: {healthData?.database?.latency}ms</p></Card>
                <Card><h4 className="mb-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">사용자</h4><p className="text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{healthData?.users?.total}</p><p className="mt-2 text-[12px] text-[#888888]">전체 회원</p><p className="mt-1 text-[12px] text-[#9c9c9c]">최근 24시간 활동: <span className="font-medium text-[#555555]">{healthData?.users?.active24h}</span>명</p></Card>
                <Card><h4 className="mb-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">대기 항목</h4><div className="space-y-2"><div className="flex justify-between text-[12px]"><span className="text-[#888888]">미답변 문의</span><span className={`font-mono ${(healthData?.pending?.inquiries || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{healthData?.pending?.inquiries}건</span></div><div className="flex justify-between text-[12px]"><span className="text-[#888888]">미확인 알림</span><span className={`font-mono ${(healthData?.pending?.unreadNotifications || 0) > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{healthData?.pending?.unreadNotifications}건</span></div></div></Card>
              </div>
              <Card><h4 className="mb-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">서비스 활동 현황</h4><div className="grid grid-cols-2 gap-4 md:grid-cols-4"><div><p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">{healthData?.activity?.totalScans}</p><p className="mt-1 text-[12px] text-[#888888]">전체 진단</p></div><div><p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">{healthData?.activity?.totalAssets}</p><p className="mt-1 text-[12px] text-[#888888]">등록 자산</p></div><div><p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">{healthData?.activity?.totalReports}</p><p className="mt-1 text-[12px] text-[#888888]">생성 보고서</p></div><div><p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">{healthData?.activity?.totalDiagnostics}</p><p className="mt-1 text-[12px] text-[#888888]">진단 실행</p></div><div><p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">{healthData?.activity?.scans24h}</p><p className="mt-1 text-[12px] text-[#888888]">최근 24h 진단</p></div><div><p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">{healthData?.activity?.totalGapAnalyses}</p><p className="mt-1 text-[12px] text-[#888888]">갭 분석</p></div></div></Card>
              {(healthData?.errors?.recent24h ?? 0) > 0 && (
                <Card><div className="mb-3 flex items-center justify-between"><h4 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">최근 오류 로그 (24시간)</h4><span className="border border-[#dc2626]/30 bg-[#dc2626]/10 px-2 py-0.5 font-mono text-[12px] text-[#dc2626]">{healthData?.errors?.recent24h ?? 0}건</span></div><div className="space-y-2">{healthData?.errors?.logs?.map((e, i: number) => (<div key={i} className="flex items-start gap-2 border border-[#e2e8f0] bg-[#fafafa] p-2 text-[12px]"><span className="shrink-0 text-[#dc2626]">&#9888;</span><span className="w-24 shrink-0 font-mono text-[12px] text-[#888888]">{new Date(e.time).toLocaleString('ko-KR')}</span><span className="flex-1 truncate text-[#666666]">{e.action}</span><span className="shrink-0 text-[#9c9c9c]">{e.user}</span></div>))}</div></Card>
              )}
            </>
          )}
        </>
      )}
      {activeTab === 'features' && (
        <>
          {/* 기능 플래그 관리 */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">기능 플래그 관리</h3>
            </div>
            {featuresLoading ? (
              <div className="py-8 text-center font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</div>
            ) : (
              <>
                {/* 새 플래그 추가 */}
                <div className="mb-4 flex flex-wrap items-center gap-2 border border-[#e2e8f0] bg-[#fafafa] p-3">
                  <input
                    type="text"
                    placeholder="키 (예: new_feature)"
                    value={ffNewKey}
                    onChange={e => setFfNewKey(e.target.value)}
                    className="w-40 border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="이름"
                    value={ffNewName}
                    onChange={e => setFfNewName(e.target.value)}
                    className="w-40 border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none"
                  />
                  <select
                    multiple
                    value={ffNewPlans}
                    onChange={e => setFfNewPlans(Array.from(e.target.selectedOptions, o => o.value))}
                    className="w-32 border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#1a1a1a] focus:border-[#10b981] focus:outline-none [&>option]:bg-white [&>option]:text-[#1a1a1a]"
                  >
                    <option value="FREE">FREE</option>
                    <option value="PRO">PRO</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                  <button
                    onClick={createFeatureFlag}
                    className="border border-[#10b981] bg-[#10b981] px-3 py-1 text-[12px] font-medium text-white transition-colors hover:bg-transparent hover:text-[#10b981]"
                  >추가</button>
                </div>
                {/* 플래그 목록 테이블 */}
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                      <th className="px-2 py-2.5 font-normal">키</th>
                      <th className="px-2 py-2.5 font-normal">이름</th>
                      <th className="px-2 py-2.5 font-normal">설명</th>
                      <th className="px-2 py-2.5 text-center font-normal">활성</th>
                      <th className="px-2 py-2.5 text-center font-normal">플랜</th>
                      <th className="px-2 py-2.5 text-center font-normal">관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {featureFlags.map(flag => (
                      <tr key={flag.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                        <td className="px-2 py-2.5 font-mono text-[12px] text-[#555555]">{flag.key}</td>
                        <td className="px-2 py-2.5 text-[#1a1a1a]">{flag.name}</td>
                        <td className="max-w-[200px] truncate px-2 py-2.5 text-[#737373]">{flag.description || '-'}</td>
                        <td className="px-2 py-2.5 text-center">
                          <button
                            onClick={() => updateFeatureFlag(flag.id, { enabled: !flag.enabled })}
                            className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors ${flag.enabled ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d1d5db] bg-transparent text-[#737373] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}
                          >
                            {flag.enabled ? 'ON' : 'OFF'}
                          </button>
                        </td>
                        <td className="px-2 py-2.5 text-center font-mono text-[12px] text-[#737373]">{Array.isArray(flag.plans) ? flag.plans.join(', ') : flag.plans}</td>
                        <td className="px-2 py-2.5 text-center">
                          <button
                            onClick={() => deleteFeatureFlag(flag.id)}
                            className="text-[12px] text-[#dc2626]/70 transition-colors hover:text-[#dc2626]"
                          >삭제</button>
                        </td>
                      </tr>
                    ))}
                    {featureFlags.length === 0 && (
                      <tr><td colSpan={6} className="py-8 text-center text-[12px] text-[#888888]">등록된 기능 플래그가 없습니다.</td></tr>
                    )}
                  </tbody>
                </table>
              </>
            )}
          </Card>

          {/* AI 사용량 모니터링 */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">AI 사용량 모니터링</h3>
            </div>
            {aiUsageLoading ? (
              <div className="py-8 text-center font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</div>
            ) : aiUsageData ? (
              <>
                {/* 요약 통계 */}
                <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                  <div className="border border-[#e2e8f0] p-3 text-center">
                    <p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">{aiUsageData.summary.today.requests}</p>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">오늘 요청</p>
                  </div>
                  <div className="border border-[#e2e8f0] p-3 text-center">
                    <p className="text-[1.25rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">{aiUsageData.summary.thisMonth.requests}</p>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">이번 달 요청</p>
                  </div>
                  <div className="border border-[#e2e8f0] p-3 text-center">
                    <p className="text-[1.1rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">${Number(aiUsageData.summary.today.costUsd).toFixed(4)}</p>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">오늘 비용</p>
                  </div>
                  <div className="border border-[#e2e8f0] p-3 text-center">
                    <p className="text-[1.1rem] font-medium leading-none tracking-[-0.02em] text-[#1a1a1a]">${Number(aiUsageData.summary.thisMonth.costUsd).toFixed(4)}</p>
                    <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">이번 달 비용</p>
                  </div>
                </div>
                {/* 모델별 통계 */}
                {aiUsageData.summary.byModel.length > 0 && (
                  <div className="mb-4">
                    <h4 className="mb-2 font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">모델별 사용량</h4>
                    <table className="w-full text-left text-[12px]">
                      <thead>
                        <tr className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                          <th className="py-2.5 font-normal">모델</th>
                          <th className="py-2.5 text-right font-normal">요청</th>
                          <th className="py-2.5 text-right font-normal">Input Tokens</th>
                          <th className="py-2.5 text-right font-normal">Output Tokens</th>
                          <th className="py-2.5 text-right font-normal">비용 (USD)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {aiUsageData.summary.byModel.map((m, i: number) => (
                          <tr key={i} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                            <td className="py-1.5 font-mono text-[12px] text-[#555555]">{m.model}</td>
                            <td className="py-1.5 text-right font-mono text-[12px] text-[#737373]">{m.requests}</td>
                            <td className="py-1.5 text-right font-mono text-[12px] text-[#737373]">{m.inputTokens.toLocaleString()}</td>
                            <td className="py-1.5 text-right font-mono text-[12px] text-[#737373]">{m.outputTokens.toLocaleString()}</td>
                            <td className="py-1.5 text-right font-mono text-[12px] text-[#737373]">${Number(m.costUsd).toFixed(4)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {/* 최근 로그 */}
                <div>
                  <h4 className="mb-2 font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">최근 로그</h4>
                  <div className="max-h-64 overflow-y-auto">
                    <table className="w-full text-left text-[12px]">
                      <thead>
                        <tr className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                          <th className="py-2.5 font-normal">시간</th>
                          <th className="py-2.5 font-normal">사용자</th>
                          <th className="py-2.5 font-normal">모델</th>
                          <th className="py-2.5 font-normal">작업</th>
                          <th className="py-2.5 text-right font-normal">토큰</th>
                          <th className="py-2.5 text-right font-normal">비용</th>
                          <th className="py-2.5 text-center font-normal">상태</th>
                        </tr>
                      </thead>
                      <tbody>
                        {aiUsageData.logs.map((log) => (
                          <tr key={log.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                            <td className="whitespace-nowrap py-1.5 font-mono text-[12px] text-[#888888]">{new Date(log.createdAt).toLocaleString('ko-KR')}</td>
                            <td className="py-1.5 text-[#555555]">{log.user?.name || log.user?.email || '-'}</td>
                            <td className="py-1.5 font-mono text-[12px] text-[#737373]">{log.model}</td>
                            <td className="py-1.5 text-[#737373]">{log.operation}</td>
                            <td className="py-1.5 text-right font-mono text-[12px] text-[#737373]">{(log.inputTokens + log.outputTokens).toLocaleString()}</td>
                            <td className="py-1.5 text-right font-mono text-[12px] text-[#737373]">${Number(log.estimatedCostUsd || 0).toFixed(4)}</td>
                            <td className="py-1.5 text-center">
                              <span className={`border px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${log.status === 'SUCCESS' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600' : 'border-[#dc2626]/40 bg-[#dc2626]/10 text-[#dc2626]'}`}>
                                {log.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {aiUsageData.logs.length === 0 && (
                          <tr><td colSpan={7} className="py-8 text-center text-[12px] text-[#888888]">AI 사용 기록이 없습니다.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  {aiUsageData.pagination.totalPages > 1 && (
                    <p className="mt-2 text-center font-mono text-[12px] uppercase tracking-[0.12em] text-[#9c9c9c]">
                      총 {aiUsageData.pagination.totalCount}건 (페이지 {aiUsageData.pagination.page}/{aiUsageData.pagination.totalPages})
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-[12px] text-[#888888]">AI 사용량 데이터를 불러올 수 없습니다.</div>
            )}
          </Card>
        </>
      )}

      {/* Assets Tab */}
      {activeTab === 'assets' && (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">전체 자산 관리</h3>
            <Button variant="outline" size="sm" onClick={loadAssets}>
              <svg className="mr-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              새로고침
            </Button>
          </div>

          {assetsLoading ? (
            <div className="flex h-32 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" /></div>
          ) : assets.length === 0 ? (
            <p className="py-8 text-center text-[12px] text-[#888888]">자산 데이터가 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                    <th className="px-2 py-2.5 font-normal">이름</th>
                    <th className="px-2 py-2.5 font-normal">유형</th>
                    <th className="px-2 py-2.5 font-normal">주소</th>
                    <th className="px-2 py-2.5 text-center font-normal">상태</th>
                    <th className="px-2 py-2.5 font-normal">소유자</th>
                    <th className="px-2 py-2.5 font-normal">등록일</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map(asset => (
                    <tr key={asset.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                      <td className="px-2 py-2.5 font-medium text-[#1a1a1a]">{asset.name}</td>
                      <td className="px-2 py-2.5">
                        <Badge variant={asset.type === 'Server' ? 'high' : asset.type === 'Database' ? 'critical' : asset.type === 'Network' ? 'medium' : 'neutral'}>
                          {asset.type}
                        </Badge>
                      </td>
                      <td className="px-2 py-2.5 font-mono text-[12px] text-[#737373]">{asset.address}</td>
                      <td className="px-2 py-2.5 text-center">
                        <Badge variant={asset.status === 'active' ? 'high' : asset.status === 'inactive' ? 'neutral' : 'medium'}>
                          {asset.status}
                        </Badge>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="text-[#555555]">{asset.user?.name || '-'}</div>
                        <div className="text-[12px] text-[#9c9c9c]">{asset.user?.email || '-'}</div>
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5 text-[#888888]">
                        {new Date(asset.createdAt).toLocaleDateString('ko-KR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {assetsPagination && assetsPagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (assetsPagination.page > 1) {
                    const prevPage = assetsPagination.page - 1;
                    const url = new URL('/api/admin?tab=assets', window.location.origin);
                    url.searchParams.set('page', prevPage.toString());
                    fetch(url.toString()).then(res => res.json()).then(data => {
                      setAssets(data.assets || []);
                      setAssetsPagination(data.pagination || null);
                    });
                  }
                }}
              >
                이전
              </Button>
              <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">
                페이지 {assetsPagination.page} / {assetsPagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (assetsPagination.page < assetsPagination.totalPages) {
                    const nextPage = assetsPagination.page + 1;
                    const url = new URL('/api/admin?tab=assets', window.location.origin);
                    url.searchParams.set('page', nextPage.toString());
                    fetch(url.toString()).then(res => res.json()).then(data => {
                      setAssets(data.assets || []);
                      setAssetsPagination(data.pagination || null);
                    });
                  }
                }}
              >
                다음
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Scans Tab */}
      {activeTab === 'scans' && (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">전체 진단 현황</h3>
            <Button variant="outline" size="sm" onClick={loadScans}>
              <svg className="mr-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              새로고침
            </Button>
          </div>

          <div className="mb-4">
            <input
              type="text"
              placeholder="파일명으로 검색..."
              value={scansSearch}
              onChange={e => setScansSearch(e.target.value)}
              className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none"
            />
          </div>

          {scansLoading ? (
            <div className="flex h-32 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" /></div>
          ) : scans.length === 0 ? (
            <p className="py-8 text-center text-[12px] text-[#888888]">진단 데이터가 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                    <th className="px-2 py-2.5 font-normal">파일명</th>
                    <th className="px-2 py-2.5 text-center font-normal">상태</th>
                    <th className="px-2 py-2.5 text-right font-normal">점수</th>
                    <th className="px-2 py-2.5 text-center font-normal">치명</th>
                    <th className="px-2 py-2.5 text-center font-normal">높음</th>
                    <th className="px-2 py-2.5 text-center font-normal">보통</th>
                    <th className="px-2 py-2.5 text-center font-normal">낮음</th>
                    <th className="px-2 py-2.5 font-normal">사용자</th>
                    <th className="px-2 py-2.5 font-normal">자산</th>
                    <th className="px-2 py-2.5 font-normal">일시</th>
                  </tr>
                </thead>
                <tbody>
                  {scans.map(scan => (
                    <tr key={scan.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                      <td className="px-2 py-2.5 font-medium text-[#1a1a1a]">{scan.fileName}</td>
                      <td className="px-2 py-2.5 text-center">
                        <Badge variant={scan.status === 'completed' ? 'high' : scan.status === 'processing' ? 'medium' : 'neutral'}>
                          {scan.status}
                        </Badge>
                      </td>
                      <td className={`px-2 py-2.5 text-right font-mono ${scan.score < 60 ? 'text-[#dc2626]' : scan.score < 80 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {scan.score}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono text-[12px] text-[#dc2626]/80">{scan.critical}</td>
                      <td className="px-2 py-2.5 text-center font-mono text-[12px] text-amber-600/80">{scan.high}</td>
                      <td className="px-2 py-2.5 text-center font-mono text-[12px] text-yellow-700/80">{scan.medium}</td>
                      <td className="px-2 py-2.5 text-center font-mono text-[12px] text-emerald-600/80">{scan.low}</td>
                      <td className="px-2 py-2.5 text-[#666666]">{scan.user?.name || scan.user?.email || '-'}</td>
                      <td className="px-2 py-2.5 text-[#888888]">{scan.asset?.name || '-'}</td>
                      <td className="whitespace-nowrap px-2 py-2.5 font-mono text-[12px] text-[#888888]">
                        {new Date(scan.createdAt).toLocaleString('ko-KR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {scansPagination && scansPagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (scansPagination.page > 1) {
                    const prevPage = scansPagination.page - 1;
                    const url = new URL('/api/admin?tab=scans', window.location.origin);
                    url.searchParams.set('page', prevPage.toString());
                    fetch(url.toString()).then(res => res.json()).then(data => {
                      setScans(data.scans || []);
                      setScansPagination(data.pagination || null);
                    });
                  }
                }}
              >
                이전
              </Button>
              <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">
                페이지 {scansPagination.page} / {scansPagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (scansPagination.page < scansPagination.totalPages) {
                    const nextPage = scansPagination.page + 1;
                    const url = new URL('/api/admin?tab=scans', window.location.origin);
                    url.searchParams.set('page', nextPage.toString());
                    fetch(url.toString()).then(res => res.json()).then(data => {
                      setScans(data.scans || []);
                      setScansPagination(data.pagination || null);
                    });
                  }
                }}
              >
                다음
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">전체 보고서 관리 ({reports.length}건)</h3>
            <div className="flex items-center gap-2">
              {reports.length > 0 && (
                <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#9c9c9c]">{groupedReports.length}개 보고서 유형</span>
              )}
              <Button variant="outline" size="sm" onClick={loadReports}>
                <svg className="mr-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                새로고침
              </Button>
            </div>
          </div>

          {reportsLoading ? (
            <div className="flex h-32 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" /></div>
          ) : reports.length === 0 ? (
            <p className="py-8 text-center text-[12px] text-[#888888]">보고서 데이터가 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                    <th className="w-6 px-2 py-2.5 font-normal"></th>
                    <th className="px-2 py-2.5 font-normal">보고서</th>
                    <th className="px-2 py-2.5 font-normal">유형</th>
                    <th className="px-2 py-2.5 font-normal">사용자</th>
                    <th className="px-2 py-2.5 font-normal">자산</th>
                    <th className="px-2 py-2.5 text-center font-normal">상태</th>
                    <th className="px-2 py-2.5 font-normal">생성/수정</th>
                    <th className="px-2 py-2.5 text-center font-normal">횟수</th>
                  </tr>
                </thead>
                <tbody>
                  {groupedReports.map((group) => {
                    const isExpanded = expandedReportGroups.has(group.title);
                    const uniq = <T,>(arr: T[]): T[] => arr.filter((v, i, a) => a.indexOf(v) === i);
                    const types = uniq(group.items.map(r => r.type));
                    const users = uniq(group.items.map(r => r.user?.name || r.user?.email || '알 수 없음').filter(Boolean));
                    const assets = uniq(group.items.map(r => r.asset?.name).filter(Boolean));
                    const statuses = uniq(group.items.map(r => r.status));
                    const dates = group.items.map(r => new Date(r.createdAt));
                    const earliestDate = new Date(Math.min(...dates.map(d => d.getTime())));
                    const latestDate = new Date(Math.max(...dates.map(d => d.getTime())));
                    const allSame = statuses.length === 1;

                    return (
                        <Fragment key={group.title}>
                        <tr className="cursor-pointer border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]"
                          onClick={() => toggleReportGroup(group.title)}>
                          <td className="px-2 py-2.5">
                            <svg className={`h-3.5 w-3.5 text-[#9c9c9c] transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                              fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </td>
                          <td className="px-2 py-2.5">
                            <div>
                              <span className="font-medium text-[#1a1a1a]">{group.title}</span>
                              <span className="ml-2 font-mono text-[12px] text-[#9c9c9c]">({group.items.length}회)</span>
                            </div>
                          </td>
                          <td className="px-2 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {types.map(t => <Badge key={t} variant="neutral" className="text-[12px]">{t}</Badge>)}
                            </div>
                          </td>
                          <td className="px-2 py-2.5 text-[12px] text-[#888888]">{users.join(', ') || '-'}</td>
                          <td className="px-2 py-2.5 text-[12px] text-[#888888]">{assets.join(', ') || '-'}</td>
                          <td className="px-2 py-2.5 text-center">
                            <Badge variant={allSame ? (statuses[0] === 'published' || statuses[0] === 'completed' ? 'low' : 'medium') : 'neutral'} className="text-[12px]">
                              {allSame ? (statuses[0] === 'published' ? '발행' : statuses[0] === 'completed' ? '완료' : statuses[0]) : `${statuses.length}종`}
                            </Badge>
                          </td>
                          <td className="whitespace-nowrap px-2 py-2.5 font-mono text-[12px] text-[#888888]">
                            {earliestDate.toLocaleDateString('ko-KR')}
                            {earliestDate.toISOString() !== latestDate.toISOString() && (
                              <span className="text-[#9c9c9c]"> ~ {latestDate.toLocaleDateString('ko-KR')}</span>
                            )}
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono text-[12px] text-[#888888]">{group.items.length}</td>
                        </tr>
                        {isExpanded && group.items
                          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                          .map((report, idx) => (
                          <tr key={report.id} className="border-b border-[#e2e8f0] bg-[#fafafa]">
                            <td className="px-2 py-1.5"></td>
                            <td className="px-4 py-1.5" colSpan={7}>
                              <div className="flex items-center gap-2 py-0.5">
                                <div className={`flex h-5 w-5 shrink-0 items-center justify-center border font-mono text-[12px] ${
                                  report.status === 'published' || report.status === 'completed'
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600'
                                    : 'border-[#d9dde3] bg-[#f7f7f7] text-[#737373]'
                                }`}>
                                  {idx + 1}
                                </div>
                                <div className="flex min-w-0 flex-wrap items-center gap-2">
                                  <span className="whitespace-nowrap font-mono text-[12px] text-[#888888]">
                                    {new Date(report.createdAt).toLocaleString('ko-KR', {
                                      year: 'numeric', month: '2-digit', day: '2-digit',
                                      hour: '2-digit', minute: '2-digit'
                                    })}
                                  </span>
                                  <span className="text-[#9c9c9c]">·</span>
                                  <span className="text-[12px] text-[#737373]">
                                    생성: {report.user?.name || report.user?.email?.split('@')[0] || '-'}
                                  </span>
                                  {report.asset?.name && (
                                    <>
                                      <span className="text-[#9c9c9c]">·</span>
                                      <span className="text-[12px] text-[#888888]">자산: {report.asset.name}</span>
                                    </>
                                  )}
                                  <span className="text-[#9c9c9c]">·</span>
                                  <Badge variant={report.status === 'published' || report.status === 'completed' ? 'low' : 'medium'} className="text-[12px]">
                                    {report.status === 'published' ? '발행' : report.status === 'completed' ? '완료' : '초안'}
                                  </Badge>
                                  {report.version && (
                                    <span className="font-mono text-[12px] text-[#9c9c9c]">v{report.version}</span>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {reportsPagination && reportsPagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (reportsPagination.page > 1) {
                    const prevPage = reportsPagination.page - 1;
                    const url = new URL('/api/admin?tab=reports', window.location.origin);
                    url.searchParams.set('page', prevPage.toString());
                    fetch(url.toString()).then(res => res.json()).then(data => {
                      setReports(data.reports || []);
                      setReportsPagination(data.pagination || null);
                    });
                  }
                }}
              >
                이전
              </Button>
              <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">
                페이지 {reportsPagination.page} / {reportsPagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (reportsPagination.page < reportsPagination.totalPages) {
                    const nextPage = reportsPagination.page + 1;
                    const url = new URL('/api/admin?tab=reports', window.location.origin);
                    url.searchParams.set('page', nextPage.toString());
                    fetch(url.toString()).then(res => res.json()).then(data => {
                      setReports(data.reports || []);
                      setReportsPagination(data.pagination || null);
                    });
                  }
                }}
              >
                다음
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
