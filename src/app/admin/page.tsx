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
  const [activeTab, setActiveTab] = useState<'dashboard' | 'logs'>('dashboard');
  const [scanStats, setScanStats] = useState<{ avgScore: number; critical: number; high: number; medium: number; low: number } | null>(null);
  
  // Logs state
  const [auditLogs, setAuditLogs] = useState<ActivityLog[]>([]);
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);
  const [adminLogs, setAdminLogs] = useState<ActivityLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');
  const pageSize = 20;

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogs();
    }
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

  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      const [auditRes, systemRes, adminRes] = await Promise.all([
        fetch('/api/admin?tab=overview'),
        fetch('/api/admin/stats'),
        fetch('/api/admin?tab=overview'),
      ]);
      
      if (auditRes.ok) {
        const data = await auditRes.json();
        setAuditLogs(data.overview?.recentActivity || []);
      }
      if (systemRes.ok) {
        const data = await systemRes.json();
        setSystemLogs(data.systemLogs || []);
      }
      if (adminRes.ok) {
        const data = await adminRes.json();
        setAdminLogs(data.overview?.adminActivities || []);
      }
    } catch {}
    setLogsLoading(false);
  };

  const filterLogs = <T extends { action?: string; message?: string; type?: string }>(logs: T[]): T[] => {
    if (!filter) return logs;
    const f = filter.toLowerCase();
    return logs.filter(
      (l) =>
        (l.action && l.action.toLowerCase().includes(f)) ||
        (l.message && l.message.toLowerCase().includes(f)) ||
        (l.type && l.type.toLowerCase().includes(f))
    );
  };

  const paginate = <T,>(arr: T[]): T[] => {
    const start = (page - 1) * pageSize;
    return arr.slice(start, start + pageSize);
  };

  // Combine all activity logs into unified view
  const unifiedActivityLogs = [
    ...auditLogs.map(log => ({
      id: log.id,
      date: log.createdAt,
      user: log.user?.name || log.user?.email || '-',
      userRole: log.user?.role || 'USER',
      activity: LOG_TYPE_LABELS[log.type] || log.type,
      details: log.action || '-',
      ip: log.ip || '-',
      type: 'activity' as const,
    })),
    ...adminLogs.map(log => ({
      id: `admin-${log.id}`,
      date: log.createdAt,
      user: log.user?.name || log.user?.email || '-',
      userRole: 'ADMIN',
      activity: LOG_TYPE_LABELS[log.type] || log.type,
      details: log.action || '-',
      ip: log.ip || '-',
      type: 'admin' as const,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filteredLogs = filterLogs(unifiedActivityLogs);
  const totalPages = Math.ceil(filteredLogs.length / pageSize);
  const paginatedLogs = paginate(filteredLogs);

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
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
              activeTab === 'dashboard'
                ? 'bg-cyan-500 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            대시보드
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
              activeTab === 'logs'
                ? 'bg-cyan-500 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            로그 관리
          </button>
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
          {/* Filter */}
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={filter}
              onChange={(e) => { setFilter(e.target.value); setPage(1); }}
              placeholder="행동, 메시지, 유형으로 검색..."
              className="flex-1 max-w-sm h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 outline-none"
            />
            <Button variant="outline" className="text-xs" onClick={loadLogs}>
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              새로고침
            </Button>
          </div>

          {/* Unified Log Table */}
          <Card>
            {logsLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-slate-400 text-sm">로딩 중...</p>
                </div>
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
                    {paginatedLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-slate-500">로그가 없습니다.</td>
                      </tr>
                    ) : (
                      paginatedLogs.map((log) => (
                        <tr key={log.id} className="border-b border-slate-700/50 hover:bg-slate-800/30 text-white">
                          <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                            {new Date(log.date).toLocaleString('ko-KR')}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${log.userRole === 'ADMIN' ? 'bg-red-500' : 'bg-cyan-500'}`} />
                              <span className="text-slate-300">{log.user}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <Badge level={LOG_TYPE_BADGE[log.activity] || 'neutral'}>
                              {log.activity}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-slate-400 max-w-[200px] truncate" title={log.details}>
                            {log.details}
                          </td>
                          <td className="px-3 py-2 text-slate-500 max-w-[120px] truncate">-</td>
                          <td className="px-3 py-2 text-slate-600 text-[10px] font-mono">{log.ip}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-700">
                <span className="text-xs text-slate-500">
                  {page} / {totalPages} 페이지 (총 {filteredLogs.length}건)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    이전
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1 text-xs bg-slate-700 text-slate-300 rounded hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    다음
                  </button>
                </div>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
