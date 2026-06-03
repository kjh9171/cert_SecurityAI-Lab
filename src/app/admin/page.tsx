'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import KPIDashboard from '@/components/admin/KPIDashboard';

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
  totalNotices: number; recentActivity: any[]; recentNotifications: any[];
  adminActivities: any[];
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

interface SystemLog {
  id: string;
  level: string;
  source: string;
  message: string;
  createdAt: string;
}

// ============================================================
// Constants
// ============================================================
const LOG_TYPE_LABELS: Record<string, string> = {
  LOGIN: '로그인',
  LOGOUT: '로그아웃',
  ASSET_CREATE: '자산등록',
  ASSET_UPDATE: '자산수정',
  ASSET_DELETE: '자산삭제',
  SCAN_UPLOAD: '진단업로드',
  SCAN_ANALYZE: 'AI분석',
  REPORT_VIEW: '보고서조회',
  GAP_UPDATE: '갭분석',
  MANUAL_UPDATE: '운영명세서',
  INQUIRY_CREATE: '문의생성',
  ADMIN_ACTION: '관리자행위',
};

const LOG_TYPE_BADGE: Record<string, 'low' | 'medium' | 'high' | 'critical' | 'neutral'> = {
  LOGIN: 'low',
  LOGOUT: 'low',
  ASSET_CREATE: 'low',
  ASSET_UPDATE: 'medium',
  ASSET_DELETE: 'high',
  SCAN_UPLOAD: 'neutral',
  SCAN_ANALYZE: 'neutral',
  REPORT_VIEW: 'neutral',
  GAP_UPDATE: 'neutral',
  MANUAL_UPDATE: 'neutral',
  INQUIRY_CREATE: 'medium',
  ADMIN_ACTION: 'high',
};

// ============================================================
// Main Component
// ============================================================
export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'logs' | 'anomalies' | 'health'>('dashboard');
  const [scanStats, setScanStats] = useState<{ avgScore: number; critical: number; high: number; medium: number; low: number } | null>(null);

  // Logs state (new API)
  const [logsData, setLogsData] = useState<any>(null);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logPage, setLogPage] = useState(1);
  const [logSearch, setLogSearch] = useState('');
  const [logType, setLogType] = useState('');
  const [logDateFrom, setLogDateFrom] = useState('');
  const [logDateTo, setLogDateTo] = useState('');
  const pageSize = 30;

  // Anomalies state
  const [anomaliesData, setAnomaliesData] = useState<any>(null);
  const [anomaliesLoading, setAnomaliesLoading] = useState(false);

  // Health state
  const [healthData, setHealthData] = useState<any>(null);
  const [healthLoading, setHealthLoading] = useState(false);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (activeTab === 'logs') loadLogs();
    if (activeTab === 'anomalies') loadAnomalies();
    if (activeTab === 'health') loadHealth();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [overviewRes, statsRes] = await Promise.all([
        fetch('/api/admin?tab=overview'),
        fetch('/api/admin/stats'),
      ]);
      
      if (overviewRes.ok) {
        const d = await overviewRes.json();
        setOverviewData(d.overview);
      }
      
      if (statsRes.ok) {
        const d = await statsRes.json();
        const s = d.stats;
        setStats({
          totalUsers: s.totalUsers,
          freeUsers: s.planDistribution.FREE,
          proUsers: s.planDistribution.PRO,
          enterpriseUsers: s.planDistribution.ENTERPRISE,
          totalScans: s.totalScans,
          totalChecklists: 0,
          totalGapAnalyses: 0,
          totalInquiries: s.totalInquiries,
          pendingInquiries: s.pendingInquiries,
          totalNotices: s.totalNotices,
          totalManuals: 0,
          totalReports: 0,
          mrr: s.planDistribution.PRO * 95220 + s.planDistribution.ENTERPRISE * 688620,
        });
        setScanStats({
          avgScore: s.avgScore,
          critical: s.critical,
          high: s.high,
          medium: s.medium,
          low: s.low,
        });
      }
    } catch {}
    setLoading(false);
  };

  const loadLogs = async (resetPage = false) => {
    setLogsLoading(true);
    if (resetPage) setLogPage(1);
    const p = resetPage ? 1 : logPage;
    try {
      const params = new URLSearchParams({ page: String(p), pageSize: String(pageSize) });
      if (logSearch) params.set('search', logSearch);
      if (logType) params.set('type', logType);
      if (logDateFrom) params.set('dateFrom', logDateFrom);
      if (logDateTo) params.set('dateTo', logDateTo);
      const res = await fetch(`/api/admin/logs?${params}`);
      if (res.ok) setLogsData(await res.json());
    } catch {}
    setLogsLoading(false);
  };

  const loadAnomalies = async () => {
    setAnomaliesLoading(true);
    try {
      const res = await fetch('/api/admin/anomalies');
      if (res.ok) setAnomaliesData(await res.json());
    } catch {}
    setAnomaliesLoading(false);
  };

  const loadHealth = async () => {
    setHealthLoading(true);
    try {
      const res = await fetch('/api/admin/health');
      if (res.ok) setHealthData(await res.json());
    } catch {}
    setHealthLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">관리자 대시보드</h1>
        <div className="flex gap-2 border-b border-slate-700 pb-2">
          <button onClick={() => setActiveTab('dashboard')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'dashboard' ? 'bg-cyan-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>대시보드</button>
          <button onClick={() => setActiveTab('logs')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'logs' ? 'bg-cyan-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>로그 모니터링</button>
          <button onClick={() => setActiveTab('anomalies')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'anomalies' ? 'bg-cyan-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>이상행위 탐지</button>
          <button onClick={() => setActiveTab('health')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'health' ? 'bg-cyan-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>시스템 상태</button>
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <a href="/admin/users" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">회원 관리</p>
                  <p className="text-2xl font-bold text-cyan-400 mt-1">{stats?.totalUsers || 0}명</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                  <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                  </svg>
                </div>
              </div>
            </a>
            <a href="/admin/scans" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">서버진단</p>
                  <p className="text-2xl font-bold text-cyan-400 mt-1">{stats?.totalScans || 0}건</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                  <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                  </svg>
                </div>
              </div>
            </a>
            <a href="/admin/inquiries" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">문의사항</p>
                  <p className="text-2xl font-bold text-cyan-400 mt-1">{stats?.pendingInquiries || 0}건 대기</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                  <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
                  </svg>
                </div>
              </div>
            </a>
            <a href="/admin/notices" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">공지사항</p>
                  <p className="text-2xl font-bold text-cyan-400 mt-1">{stats?.totalNotices || 0}건</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                  <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                </div>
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
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-300">구독 분석</h3>
                  <a href="/admin/payments" className="text-[11px] text-cyan-400 hover:underline">전체 결제 내역 →</a>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
                  <div className="text-center p-3 bg-slate-900/50 border border-slate-700/50 rounded-lg">
                    <p className="text-xl font-bold text-white">{sa.statusDistribution.total}</p>
                    <p className="text-[10px] text-slate-400">전체 구독</p>
                  </div>
                  <div className="text-center p-3 bg-emerald-900/20 border border-emerald-700/30 rounded-lg">
                    <p className="text-xl font-bold text-emerald-400">{sa.statusDistribution.completed}</p>
                    <p className="text-[10px] text-emerald-400">활성</p>
                  </div>
                  <div className="text-center p-3 bg-amber-900/20 border border-amber-700/30 rounded-lg">
                    <p className="text-xl font-bold text-amber-400">{sa.statusDistribution.pending}</p>
                    <p className="text-[10px] text-amber-400">대기</p>
                  </div>
                  <div className="text-center p-3 bg-red-900/20 border border-red-700/30 rounded-lg">
                    <p className="text-xl font-bold text-red-400">{sa.churnRate}%</p>
                    <p className="text-[10px] text-red-400">전체 해지율</p>
                  </div>
                  <div className="text-center p-3 bg-purple-900/20 border border-purple-700/30 rounded-lg">
                    <p className="text-xl font-bold text-purple-400">₩{(overviewData?.mrr || 0).toLocaleString()}</p>
                    <p className="text-[10px] text-purple-400">월간 매출</p>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 font-medium mb-2">월별 신규 구독 (최근 12개월)</p>
                  <div className="flex items-end gap-1.5 h-20">
                    {recent.map((m) => {
                      const height = Math.max(8, (m.count / maxCount) * 72);
                      return (
                        <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-[9px] text-slate-500">{m.count}</span>
                          <div
                            className="w-full bg-gradient-to-t from-cyan-500 to-blue-500 rounded-t"
                            style={{ height: `${height}px` }}
                          />
                          <span className="text-[8px] text-slate-500">{m.month.slice(5)}</span>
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
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-300">최근 활동 내역</h3>
              <Button variant="outline" className="text-xs" onClick={loadData}>
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                새로고침
              </Button>
            </div>
            
            {overviewData?.recentActivity && overviewData.recentActivity.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                    <tr>
                      <th className="px-3 py-2">일시</th>
                      <th className="px-3 py-2">사용자</th>
                      <th className="px-3 py-2">활동내역</th>
                      <th className="px-3 py-2">상세</th>
                      <th className="px-3 py-2">비고</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overviewData.recentActivity.slice(0, 10).map((log: any, idx: number) => (
                      <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                        <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString('ko-KR')}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${log.user?.role === 'ADMIN' ? 'bg-red-500' : 'bg-cyan-500'}`} />
                            <span className="text-slate-300">{log.user?.name || log.user?.email || '-'}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <Badge level={LOG_TYPE_BADGE[log.type] || 'neutral'}>
                            {LOG_TYPE_LABELS[log.type] || log.type}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 text-slate-400 max-w-[200px] truncate" title={log.action || ''}>
                          {log.action || '-'}
                        </td>
                        <td className="px-3 py-2 text-slate-600 text-[10px] font-mono">{log.ip || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">최근 활동이 없습니다.</p>
            )}
          </Card>
        </>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <>
          <div className="flex items-center gap-3 flex-wrap">
            <input value={logSearch} onChange={(e) => setLogSearch(e.target.value)} placeholder="검색어..." className="h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 outline-none w-40" />
            <select value={logType} onChange={(e) => setLogType(e.target.value)} className="h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-xs text-white focus:border-cyan-500 outline-none">
              <option value="">전체 유형</option>
              {logsData?.filters?.types?.map((t: any) => (
                <option key={t.type} value={t.type}>{LOG_TYPE_LABELS[t.type] || t.type} ({t.count})</option>
              ))}
            </select>
            <input type="date" value={logDateFrom} onChange={(e) => setLogDateFrom(e.target.value)} className="h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-xs text-white focus:border-cyan-500 outline-none" />
            <span className="text-slate-600 text-xs">~</span>
            <input type="date" value={logDateTo} onChange={(e) => setLogDateTo(e.target.value)} className="h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-xs text-white focus:border-cyan-500 outline-none" />
            <Button variant="outline" className="text-xs h-10" onClick={() => loadLogs(true)}>검색</Button>
            <Button variant="outline" className="text-xs h-10" onClick={() => { setLogSearch(''); setLogType(''); setLogDateFrom(''); setLogDateTo(''); loadLogs(true); }}>초기화</Button>
          </div>

          <Card>
            {logsLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs text-left">
                  <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                    <tr>
                      <th className="px-3 py-2">일시</th>
                      <th className="px-3 py-2">사용자</th>
                      <th className="px-3 py-2">유형</th>
                      <th className="px-3 py-2">행동</th>
                      <th className="px-3 py-2">대상</th>
                      <th className="px-3 py-2">IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(!logsData?.logs || logsData.logs.length === 0) ? (
                      <tr><td colSpan={6} className="text-center py-8 text-slate-500">로그가 없습니다.</td></tr>
                    ) : (
                      logsData.logs.map((log: any) => (
                        <tr key={log.id} className="border-b border-slate-700/50 hover:bg-slate-800/30 text-white">
                          <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString('ko-KR')}</td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${log.user?.role === 'ADMIN' ? 'bg-red-500' : 'bg-cyan-500'}`} />
                              <span className="text-slate-300">{log.user?.name || log.user?.email || '-'}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <Badge level={LOG_TYPE_BADGE[log.type] || 'neutral'}>{LOG_TYPE_LABELS[log.type] || log.type}</Badge>
                          </td>
                          <td className="px-3 py-2 text-slate-400 max-w-[200px] truncate" title={log.action}>{log.action || '-'}</td>
                          <td className="px-3 py-2 text-slate-500 max-w-[120px] truncate">{log.target || '-'}</td>
                          <td className="px-3 py-2 text-slate-600 text-[10px] font-mono">{log.ip || '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {logsData?.pagination?.totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-700">
                <span className="text-xs text-slate-500">{logPage} / {logsData.pagination.totalPages} 페이지 (총 {logsData.pagination.total}건)</span>
                <div className="flex gap-2">
                  <button onClick={() => { setLogPage(p => Math.max(1, p - 1)); loadLogs(); }} disabled={logPage === 1} className="px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed">이전</button>
                  <button onClick={() => { setLogPage(p => p + 1); loadLogs(); }} disabled={logPage >= (logsData?.pagination?.totalPages || 1)} className="px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed">다음</button>
                </div>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Anomalies Tab */}
      {activeTab === 'anomalies' && (
        <>
          {anomaliesData?.summary && (
            <div className="grid grid-cols-5 gap-3">
              <div className="text-center p-3 bg-slate-800 border border-slate-700 rounded-xl">
                <p className="text-2xl font-bold text-white">{anomaliesData.summary.total}</p>
                <p className="text-[10px] text-slate-400">전체</p>
              </div>
              <div className="text-center p-3 bg-red-900/20 border border-red-700/30 rounded-xl">
                <p className="text-2xl font-bold text-red-400">{anomaliesData.summary.critical}</p>
                <p className="text-[10px] text-red-400">치명</p>
              </div>
              <div className="text-center p-3 bg-orange-900/20 border border-orange-700/30 rounded-xl">
                <p className="text-2xl font-bold text-orange-400">{anomaliesData.summary.high}</p>
                <p className="text-[10px] text-orange-400">높음</p>
              </div>
              <div className="text-center p-3 bg-yellow-900/20 border border-yellow-700/30 rounded-xl">
                <p className="text-2xl font-bold text-yellow-400">{anomaliesData.summary.medium}</p>
                <p className="text-[10px] text-yellow-400">보통</p>
              </div>
              <div className="text-center p-3 bg-green-900/20 border border-green-700/30 rounded-xl">
                <p className="text-2xl font-bold text-green-400">{anomaliesData.summary.low}</p>
                <p className="text-[10px] text-green-400">낮음</p>
              </div>
            </div>
          )}
          <Card>
            <h3 className="text-sm font-bold text-slate-300 mb-4">이상행위 목록</h3>
            {anomaliesLoading ? (
              <div className="flex items-center justify-center h-32"><div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>
            ) : (
              <div className="space-y-3">
                {(!anomaliesData?.anomalies || anomaliesData.anomalies.length === 0) ? (
                  <p className="text-sm text-slate-500 text-center py-8">탐지된 이상행위가 없습니다.</p>
                ) : (
                  anomaliesData.anomalies.map((a: any, i: number) => {
                    const sevStyle = a.severity === 'critical' ? 'border-red-700/40 bg-red-900/10' : a.severity === 'high' ? 'border-orange-700/40 bg-orange-900/10' : a.severity === 'medium' ? 'border-yellow-700/40 bg-yellow-900/10' : 'border-green-700/40 bg-green-900/10';
                    const sevBadge = a.severity === 'critical' ? 'bg-red-600/20 text-red-300' : a.severity === 'high' ? 'bg-orange-600/20 text-orange-300' : a.severity === 'medium' ? 'bg-yellow-600/20 text-yellow-300' : 'bg-green-600/20 text-green-300';
                    const typeLabel: Record<string, string> = { BRUTE_FORCE: '무차별 대입', ADMIN_OVERACTIVE: '과도한 관리활동', BULK_UPLOAD: '대량 업로드', ASSET_DELETION: '자산 삭제', DORMANT_USER: '장기 미사용' };
                    return (
                      <div key={i} className={`border rounded-xl p-4 ${sevStyle}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${sevBadge}`}>{a.severity === 'critical' ? '치명' : a.severity === 'high' ? '높음' : a.severity === 'medium' ? '보통' : '낮음'}</span>
                              <span className="text-[10px] text-slate-500 bg-slate-700/50 px-2 py-0.5 rounded">{typeLabel[a.type] || a.type}</span>
                              {a.count && <span className="text-[10px] text-slate-500">{a.count}회</span>}
                            </div>
                            <p className="text-sm font-bold text-white">{a.title}</p>
                            <p className="text-xs text-slate-400 mt-1">{a.description}</p>
                            {a.samples && a.samples.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {a.samples.map((s: string, si: number) => <span key={si} className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">{s}</span>)}
                              </div>
                            )}
                          </div>
                          {a.lastAt && <span className="text-[10px] text-slate-500 shrink-0">{new Date(a.lastAt).toLocaleString('ko-KR')}</span>}
                        </div>
                      </div>
                    );
                  })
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
            <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>
          ) : (
            <>
              <div className={`p-4 rounded-xl border ${healthData?.status === 'healthy' ? 'bg-green-900/20 border-green-700/30 text-green-300' : healthData?.status === 'degraded' ? 'bg-yellow-900/20 border-yellow-700/30 text-yellow-300' : 'bg-red-900/20 border-red-700/30 text-red-300'}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full ${healthData?.status === 'healthy' ? 'bg-green-400' : healthData?.status === 'degraded' ? 'bg-yellow-400' : 'bg-red-400'}`} />
                  <div>
                    <p className="text-sm font-bold">시스템 상태: {healthData?.status === 'healthy' ? '정상' : healthData?.status === 'degraded' ? '저하됨' : '오류'}</p>
                    <p className="text-xs opacity-80">응답 시간: {healthData?.responseTimeMs}ms | 환경: {healthData?.environment} | 버전: {healthData?.version}</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card><h4 className="text-xs font-bold text-slate-400 uppercase mb-3">데이터베이스</h4><div className="flex items-center gap-2 mb-2"><div className={`w-3 h-3 rounded-full ${healthData?.database?.connected ? 'bg-green-400' : 'bg-red-400'}`} /><span className="text-sm text-white">{healthData?.database?.connected ? '연결됨' : '연결 끊김'}</span></div><p className="text-xs text-slate-500">지연시간: {healthData?.database?.latency}ms</p></Card>
                <Card><h4 className="text-xs font-bold text-slate-400 uppercase mb-3">사용자</h4><p className="text-2xl font-bold text-cyan-400">{healthData?.users?.total}</p><p className="text-xs text-slate-400">전체 회원</p><p className="text-xs text-slate-500 mt-1">최근 24시간 활동: <span className="text-white font-bold">{healthData?.users?.active24h}</span>명</p></Card>
                <Card><h4 className="text-xs font-bold text-slate-400 uppercase mb-3">대기 항목</h4><div className="space-y-2"><div className="flex justify-between text-xs"><span className="text-slate-400">미답변 문의</span><span className={`font-bold ${(healthData?.pending?.inquiries || 0) > 0 ? 'text-yellow-400' : 'text-green-400'}`}>{healthData?.pending?.inquiries}건</span></div><div className="flex justify-between text-xs"><span className="text-slate-400">미확인 알림</span><span className={`font-bold ${(healthData?.pending?.unreadNotifications || 0) > 0 ? 'text-yellow-400' : 'text-green-400'}`}>{healthData?.pending?.unreadNotifications}건</span></div></div></Card>
              </div>
              <Card><h4 className="text-xs font-bold text-slate-400 uppercase mb-3">서비스 활동 현황</h4><div className="grid grid-cols-2 md:grid-cols-4 gap-4"><div><p className="text-lg font-bold text-white">{healthData?.activity?.totalScans}</p><p className="text-[10px] text-slate-400">전체 진단</p></div><div><p className="text-lg font-bold text-white">{healthData?.activity?.totalAssets}</p><p className="text-[10px] text-slate-400">등록 자산</p></div><div><p className="text-lg font-bold text-white">{healthData?.activity?.totalReports}</p><p className="text-[10px] text-slate-400">생성 보고서</p></div><div><p className="text-lg font-bold text-white">{healthData?.activity?.totalDiagnostics}</p><p className="text-[10px] text-slate-400">진단 실행</p></div><div><p className="text-lg font-bold text-white">{healthData?.activity?.scans24h}</p><p className="text-[10px] text-slate-400">최근 24h 진단</p></div><div><p className="text-lg font-bold text-white">{healthData?.activity?.totalGapAnalyses}</p><p className="text-[10px] text-slate-400">갭 분석</p></div></div></Card>
              {healthData?.errors?.recent24h > 0 && (
                <Card><div className="flex items-center justify-between mb-3"><h4 className="text-xs font-bold text-slate-400 uppercase">최근 오류 로그 (24시간)</h4><span className="text-[10px] text-red-400 bg-red-900/20 px-2 py-0.5 rounded">{healthData.errors.recent24h}건</span></div><div className="space-y-2">{healthData.errors.logs.map((e: any, i: number) => (<div key={i} className="flex items-start gap-2 text-xs p-2 bg-slate-900/50 rounded border border-slate-800"><span className="text-red-400 shrink-0">&#9888;</span><span className="text-slate-400 w-24 shrink-0">{new Date(e.time).toLocaleString('ko-KR')}</span><span className="text-slate-300 flex-1 truncate">{e.action}</span><span className="text-slate-500 shrink-0">{e.user}</span></div>))}</div></Card>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
