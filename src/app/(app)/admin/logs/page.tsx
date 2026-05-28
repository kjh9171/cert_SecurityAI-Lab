'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Badge } from '@/app/(app)/ui/Badge';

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

export default function AdminLogsPage() {
  const [activeTab, setActiveTab] = useState<'audit' | 'system' | 'admin'>('audit');
  const [auditLogs, setAuditLogs] = useState<ActivityLog[]>([]);
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);
  const [adminLogs, setAdminLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');
  const pageSize = 50;

  useEffect(() => {
    loadLogs();
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadLogs = async () => {
    setLoading(true);
    try {
      if (activeTab === 'audit') {
        const res = await fetch('/api/admin?tab=overview');
        if (res.ok) {
          const data = await res.json();
          setAuditLogs(data.overview?.recentActivity || []);
        }
      } else if (activeTab === 'admin') {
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
    setLoading(false);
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

  const tabs = [
    { id: 'audit' as const, label: '감사 로그', count: auditLogs.length },
    { id: 'system' as const, label: '시스템 로그', count: systemLogs.length },
    { id: 'admin' as const, label: '관리자 행위', count: adminLogs.length },
  ];

  const currentLogs = activeTab === 'audit' ? auditLogs : activeTab === 'admin' ? adminLogs : [];
  const totalPages = Math.ceil((activeTab === 'system' ? systemLogs.length : currentLogs.length) / pageSize);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cyan-400">로그 관리</h1>

      {/* 탭 */}
      <div className="flex gap-2 border-b border-slate-700 pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); setPage(1); }}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
              activeTab === tab.id
                ? 'bg-cyan-500 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* 필터 */}
      <div className="flex items-center gap-3">
        <input
          type="text"
          value={filter}
          onChange={(e) => { setFilter(e.target.value); setPage(1); }}
          placeholder="행동, 메시지, 유형으로 검색..."
          className="flex-1 max-w-sm h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 outline-none"
        />
      </div>

      {/* 로그 테이블 */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <p className="text-slate-400">로딩 중...</p>
          </div>
        ) : activeTab === 'system' ? (
          renderSystemLogs()
        ) : (
          renderAuditLogs(currentLogs)
        )}

        {/* 페이지네이션 */}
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
    </div>
  );
}
