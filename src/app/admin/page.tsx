'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import KPIDashboard from '@/components/admin/KPIDashboard';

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

const LOG_LEVEL_CONFIG: Record<string, { label: string; level: 'critical' | 'high' | 'medium' | 'low' | 'neutral' }> = {
  info: { label: 'INFO', level: 'neutral' },
  warn: { label: 'WARN', level: 'medium' },
  error: { label: 'ERROR', level: 'high' },
  critical: { label: 'CRITICAL', level: 'critical' },
};

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'logs'>('dashboard');
  const [activitySubTab, setActivitySubTab] = useState('all');

  // Logs state
  const [logsActiveTab, setLogsActiveTab] = useState<'audit' | 'system' | 'admin'>('audit');
  const [auditLogs, setAuditLogs] = useState<ActivityLog[]>([]);
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);
  const [adminLogs, setAdminLogs] = useState<ActivityLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');
  const pageSize = 50;

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogs();
    }
  }, [activeTab, logsActiveTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, overviewRes] = await Promise.all([
        fetch('/api/admin?tab=overview'),
        fetch('/api/admin?tab=overview'),
      ]);
      if (statsRes.ok) { const d = await statsRes.json(); setStats(d.stats); }
      if (overviewRes.ok) { const d = await overviewRes.json(); setOverviewData(d.overview); }
    } catch {}
    setLoading(false);
  };

  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      if (logsActiveTab === 'audit') {
        const res = await fetch('/api/admin?tab=overview');
        if (res.ok) {
          const data = await res.json();
          setAuditLogs(data.overview?.recentActivity || []);
        }
      } else if (logsActiveTab === 'admin') {
        const res = await fetch('/api/admin?tab=overview');
        if (res.ok) {
          const data = await res.json();
          setAdminLogs(data.overview?.adminActivities || []);
        }
      } else {
        const res = await fetch('/api/admin/stats');
        if (res.ok) {
          const data = await res.json();
          setSystemLogs(data.systemLogs || []);
        }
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

  const renderAuditLogs = (logs: ActivityLog[]) => {
    const filtered = paginate(filterLogs(logs));
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full text-xs text-left">
          <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
            <tr>
              <th className="px-3 py-2">사용자</th>
              <th className="px-3 py-2">유형</th>
              <th className="px-3 py-2">행동</th>
              <th className="px-3 py-2">대상</th>
              <th className="px-3 py-2">IP</th>
              <th className="px-3 py-2">일시</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-slate-500">로그가 없습니다.</td>
              </tr>
            ) : (
              filtered.map((log) => (
                <tr key={log.id} className="border-b border-slate-700/50 hover:bg-slate-800/30 text-white">
                  <td className="px-3 py-2 text-slate-300 whitespace-nowrap">
                    {log.user?.name || log.user?.email || '-'}
                  </td>
                  <td className="px-3 py-2">
                    <Badge level={log.type === 'ADMIN_ACTION' ? 'high' : log.type === 'LOGIN' ? 'low' : 'neutral'}>
                      {LOG_TYPE_LABELS[log.type] || log.type}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-slate-400 max-w-[200px] truncate" title={log.action}>
                    {log.action || '-'}
                  </td>
                  <td className="px-3 py-2 text-slate-500 max-w-[120px] truncate" title={log.target || ''}>
                    {log.target || '-'}
                  </td>
                  <td className="px-3 py-2 text-slate-600 text-[10px] font-mono">{log.ip || '-'}</td>
                  <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString('ko-KR')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  };

  const renderSystemLogs = () => {
    const filtered = paginate(filterLogs(systemLogs));
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full text-xs text-left">
          <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
            <tr>
              <th className="px-3 py-2">레벨</th>
              <th className="px-3 py-2">소스</th>
              <th className="px-3 py-2">메시지</th>
              <th className="px-3 py-2">일시</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-8 text-slate-500">시스템 로그가 없습니다.</td>
              </tr>
            ) : (
              filtered.map((log, idx) => {
                const levelInfo = LOG_LEVEL_CONFIG[log.level] || LOG_LEVEL_CONFIG.info;
                return (
                  <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30 text-white">
                    <td className="px-3 py-2">
                      <Badge level={levelInfo.level}>{levelInfo.label}</Badge>
                    </td>
                    <td className="px-3 py-2 text-slate-400">{log.source}</td>
                    <td className="px-3 py-2 text-slate-300 max-w-[400px] truncate" title={log.message}>
                      {log.message}
                    </td>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('ko-KR')}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    );
  };

  const logsTabs = [
    { id: 'audit' as const, label: '감사 로그', count: auditLogs.length },
    { id: 'system' as const, label: '시스템 로그', count: systemLogs.length },
    { id: 'admin' as const, label: '관리자 행위', count: adminLogs.length },
  ];

  const currentLogs = logsActiveTab === 'audit' ? auditLogs : logsActiveTab === 'admin' ? adminLogs : [];
  const totalPages = Math.ceil((logsActiveTab === 'system' ? systemLogs.length : currentLogs.length) / pageSize);

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      {/* Main Tabs */}
      <div className="flex items-center justify-between">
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
          <h1 className="text-2xl font-bold text-cyan-400">관리자 대시보드</h1>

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
            }} />
          )}

          {/* Recent Activity */}
          <Card>
            <h3 className="text-sm font-bold mb-3 text-slate-300">최근 활동 내역</h3>
            <div className="flex gap-1 mb-4 border-b border-slate-700 pb-2">
              {[
                { id: 'all', label: '전체 활동', count: (overviewData?.recentActivity || []).length },
                { id: 'notifications', label: '알림 내역', count: (overviewData?.recentNotifications || []).length },
                { id: 'admin', label: '관리자 활동', count: (overviewData?.adminActivities || []).length },
              ].map((sub) => (
                <button key={sub.id} onClick={() => setActivitySubTab(sub.id)}
                  className={`px-3 py-1.5 rounded text-[11px] font-bold transition ${activitySubTab === sub.id ? 'bg-cyan-500/20 text-cyan-300 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}>
                  {sub.label} ({sub.count})
                </button>
              ))}
            </div>
            {activitySubTab === 'all' && (
              overviewData?.recentActivity && overviewData.recentActivity.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs text-left">
                    <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                      <tr>
                        <th className="px-3 py-2">사용자</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">내용</th>
                        <th className="px-3 py-2">일시</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overviewData.recentActivity.slice(0, 20).map((log: any, idx: number) => (
                        <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                          <td className="px-3 py-2 text-slate-300">{log.user?.name || log.user?.email || '-'}</td>
                          <td className="px-3 py-2"><Badge level={log.type === 'LOGIN' ? 'low' : log.type === 'ADMIN_ACTION' ? 'high' : 'medium'}>{log.type}</Badge></td>
                          <td className="px-3 py-2 text-slate-400 max-w-[200px] truncate">{log.action || '-'}</td>
                          <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString('ko-KR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="text-sm text-slate-500 text-center py-4">최근 활동이 없습니다.</p>
            )}
            {activitySubTab === 'notifications' && (
              overviewData?.recentNotifications && overviewData.recentNotifications.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs text-left">
                    <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                      <tr><th className="px-3 py-2">수신자</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">제목</th><th className="px-3 py-2">일시</th></tr>
                    </thead>
                    <tbody>
                      {overviewData.recentNotifications.slice(0, 20).map((n: any, idx: number) => (
                        <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                          <td className="px-3 py-2 text-slate-300">{n.user?.name || n.user?.email || '-'}</td>
                          <td className="px-3 py-2"><Badge level="neutral">{n.type}</Badge></td>
                          <td className="px-3 py-2 text-slate-200 max-w-[150px] truncate">{n.title || '-'}</td>
                          <td className="px-3 py-2 text-slate-500">{new Date(n.createdAt).toLocaleString('ko-KR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="text-sm text-slate-500 text-center py-4">알림 내역이 없습니다.</p>
            )}
            {activitySubTab === 'admin' && (
              overviewData?.adminActivities && overviewData.adminActivities.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs text-left">
                    <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                      <tr><th className="px-3 py-2">관리자</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">내용</th><th className="px-3 py-2">일시</th></tr>
                    </thead>
                    <tbody>
                      {overviewData.adminActivities.slice(0, 20).map((log: any, idx: number) => (
                        <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                          <td className="px-3 py-2 text-red-300 font-medium">{log.user?.name || log.user?.email || '-'}</td>
                          <td className="px-3 py-2"><Badge level={log.type === 'ADMIN_ACTION' ? 'high' : 'neutral'}>{log.type}</Badge></td>
                          <td className="px-3 py-2 text-slate-200 max-w-[200px] truncate">{log.action || '-'}</td>
                          <td className="px-3 py-2 text-slate-500">{new Date(log.createdAt).toLocaleString('ko-KR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="text-sm text-slate-500 text-center py-4">관리자 활동 내역이 없습니다.</p>
            )}
          </Card>

          {/* Quick Links */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <a href="/admin/users" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
              <p className="text-sm font-bold text-white">회원 관리</p>
              <p className="text-[10px] text-slate-400 mt-1">{stats?.totalUsers || 0}명</p>
            </a>
            <a href="/admin/scans" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
              <p className="text-sm font-bold text-white">서버진단</p>
              <p className="text-[10px] text-slate-400 mt-1">{stats?.totalScans || 0}건</p>
            </a>
            <a href="/admin/inquiries" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
              <p className="text-sm font-bold text-white">문의사항</p>
              <p className="text-[10px] text-slate-400 mt-1">{stats?.pendingInquiries || 0}건 대기</p>
            </a>
            <a href="/admin/notices" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
              <p className="text-sm font-bold text-white">공지사항</p>
              <p className="text-[10px] text-slate-400 mt-1">{stats?.totalNotices || 0}건</p>
            </a>
          </div>
        </>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <>
          <h1 className="text-2xl font-bold text-cyan-400">로그 관리</h1>

          {/* Log Type Tabs */}
          <div className="flex gap-2 border-b border-slate-700 pb-2">
            {logsTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setLogsActiveTab(tab.id); setPage(1); setFilter(''); }}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
                  logsActiveTab === tab.id
                    ? 'bg-cyan-500 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {/* Filter */}
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={filter}
              onChange={(e) => { setFilter(e.target.value); setPage(1); }}
              placeholder="행동, 메시지, 유형으로 검색..."
              className="flex-1 max-w-sm h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 outline-none"
            />
          </div>

          {/* Log Table */}
          <Card>
            {logsLoading ? (
              <div className="flex items-center justify-center h-32">
                <p className="text-slate-400">로딩 중...</p>
              </div>
            ) : logsActiveTab === 'system' ? (
              renderSystemLogs()
            ) : (
              renderAuditLogs(currentLogs)
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-700">
                <span className="text-xs text-slate-500">
                  {page} / {totalPages} 페이지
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
