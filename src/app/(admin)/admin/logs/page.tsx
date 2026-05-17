'use client';

import { useEffect, useState, useRef } from 'react';
import {
  Search, Download, AlertTriangle, Info, AlertCircle, Clock, Filter,
  Send, RefreshCw, Bell, User, Activity, Shield, CheckCircle2,
} from 'lucide-react';

interface LogEntry {
  id: string;
  level: string;
  category: string;
  message: string;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  method: string | null;
  targetResource: string | null;
  targetId: string | null;
  createdAt: string;
  metadata: Record<string, unknown> | null;
  logType: 'SYSTEM' | 'ACTIVITY';
}

export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);
  const [notifying, setNotifying] = useState<string | null>(null);
  const [clickTracking, setClickTracking] = useState<Record<string, { status: 'pending' | 'success' | 'error'; timestamp: string }>>({});
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetchLogs();
    pollingRef.current = setInterval(fetchLogs, 30000);
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setClickTracking(prev => {
        const newTracking = { ...prev };
        Object.keys(newTracking).forEach(key => {
          if (newTracking[key].status === 'pending') {
            newTracking[key] = { status: 'success', timestamp: new Date().toISOString() };
          }
        });
        return newTracking;
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [notifying]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      } else if (!res.ok) {
        console.error('Failed to fetch logs:', res.status, res.statusText);
      }
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.userName && log.userName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (log.userEmail && log.userEmail.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (log.targetResource && log.targetResource.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLevel = levelFilter === 'all' || log.level === levelFilter;
    const matchesCategory = categoryFilter === 'all' || log.category === categoryFilter;
    const matchesType = typeFilter === 'all' || log.logType === typeFilter;

    let matchesDate = true;
    const logDate = new Date(log.createdAt);
    const now = new Date();
    if (dateFilter === 'today') {
      matchesDate = logDate.toDateString() === now.toDateString();
    } else if (dateFilter === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      matchesDate = logDate >= weekAgo;
    } else if (dateFilter === 'month') {
      const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      matchesDate = logDate >= monthAgo;
    }

    return matchesSearch && matchesLevel && matchesCategory && matchesType && matchesDate;
  });

  const handleTelegramAlert = async (log: LogEntry) => {
    setNotifying(log.id);
    try {
      setClickTracking(prev => ({
        ...prev,
        [log.id]: { status: 'pending', timestamp: new Date().toISOString() },
      }));
      const res = await fetch('/api/admin/logs/alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level: log.level,
          category: log.category,
          message: log.message,
          userName: log.userName,
          ipAddress: log.ipAddress,
        }),
      });
      if (!res.ok) alert('텔레그램 알림 전송 실패');
    } catch {
      alert('텔레그램 알림 전송 오류');
    } finally {
      setNotifying(null);
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'ERROR': return <AlertCircle className="h-4 w-4 text-red-400" />;
      case 'WARN': return <AlertTriangle className="h-4 w-4 text-yellow-400" />;
      case 'INFO': return <Info className="h-4 w-4 text-blue-400" />;
      case 'DEBUG': return <AlertCircle className="h-4 w-4 text-slate-400" />;
      default: return <Info className="h-4 w-4 text-slate-400" />;
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'ERROR': return 'bg-red-900/30 text-red-400 border-red-900/50';
      case 'WARN': return 'bg-yellow-900/30 text-yellow-400 border-yellow-900/50';
      case 'INFO': return 'bg-blue-900/30 text-blue-400 border-blue-900/50';
      case 'DEBUG': return 'bg-slate-700 text-slate-400 border-slate-600';
      default: return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'AUTH': return '인증';
      case 'PAYMENT': return '결제';
      case 'DIAGNOSE': return '진단';
      case 'SYSTEM': return '시스템';
      case 'ADMIN': return '관리자';
      case 'USER_ACTION': return '사용자 활동';
      default: return category;
    }
  };

  const getLogTypeIcon = (type: string) => {
    if (type === 'ACTIVITY') {
      return <Activity className="h-4 w-4 text-cyan-400" />;
    }
    return <Shield className="h-4 w-4 text-purple-400" />;
  };

  const getLogTypeLabel = (type: string) => {
    return type === 'ACTIVITY' ? '활동 로그' : '시스템 로그';
  };

  const errorCount = logs.filter(l => l.level === 'ERROR').length;
  const warnCount = logs.filter(l => l.level === 'WARN').length;

  const downloadLogs = () => {
    const content = filteredLogs.map(log =>
      `[${log.createdAt}] [${log.level}] [${log.category}] ${log.message}`
    ).join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs_${new Date().toISOString().split('T')[0]}.log`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
<div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">로그 모니터링</h1>
          <p className="mt-1 text-slate-400">시스템 로그를 확인하고 이상 징후를 모니터링합니다 (30 초 자동 갱신)</p>
        </div>
<div className="flex items-center gap-2">
            <button onClick={async () => {
                try {
                  setClickTracking(prev => ({
                    ...prev,
                    CLICK_REFRESH: { status: 'pending', timestamp: new Date().toISOString() },
                  }));
                  await fetch('/api/admin/logs/click', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'REFRESH' }),
                  });
                } catch (e) {}
                setTimeout(() => setClickTracking(prev => ({ ...prev, CLICK_REFRESH: { status: 'success', timestamp: new Date().toISOString() } })), 100);
                fetchLogs();
              }}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white">
              <RefreshCw className={`h-4 w-4 ${clickTracking.CLICK_REFRESH?.status === 'pending' ? 'animate-spin' : ''}`} /> 새로고침
            </button>
            <button onClick={async () => {
                try {
                  setClickTracking(prev => ({
                    ...prev,
                    CLICK_DOWNLOAD: { status: 'pending', timestamp: new Date().toISOString() },
                  }));
                  await fetch('/api/admin/logs/click', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'DOWNLOAD' }),
                  });
                } catch (e) {}
                setTimeout(() => setClickTracking(prev => ({ ...prev, CLICK_DOWNLOAD: { status: 'success', timestamp: new Date().toISOString() } })), 100);
                downloadLogs();
              }}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white">
              <Download className="h-4 w-4" /> 로그 내보내기
            </button>
          </div>
       </div>

<div className="flex items-center gap-4 rounded-xl border border-cyan-900/30 bg-cyan-900/10 p-3">
  <CheckCircle2 className="h-5 w-5 text-cyan-400" />
  <div className="flex-1">
    <p className="text-sm font-medium text-cyan-300">클릭 행위 추적 활성화됨</p>
    <p className="text-xs text-cyan-400/70 mt-0.5">모든 로그 클릭, 새로고침, 다운로드 행위가 기록됩니다</p>
  </div>
</div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">전체 로그</span>
            <span className="text-2xl font-bold text-white">{logs.length}</span>
          </div>
        </div>
        <div className="rounded-xl border border-red-900/30 bg-red-900/10 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-red-400">Error</span>
            <span className="text-2xl font-bold text-red-400">{errorCount}</span>
          </div>
        </div>
        <div className="rounded-xl border border-yellow-900/30 bg-yellow-900/10 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-yellow-400">Warning</span>
            <span className="text-2xl font-bold text-yellow-400">{warnCount}</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Info</span>
            <span className="text-2xl font-bold text-white">{logs.filter(l => l.level === 'INFO').length}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input type="text" placeholder="로그 내용, 사용자, 이메일, 행위 검색..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none" />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
          <option value="all">전체 유형</option>
          <option value="ACTIVITY">사용자 활동</option>
          <option value="SYSTEM">시스템 로그</option>
        </select>
        <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
          <option value="all">전체 레벨</option>
          <option value="ERROR">Error</option>
          <option value="WARN">Warning</option>
          <option value="INFO">Info</option>
          <option value="DEBUG">Debug</option>
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
          <option value="all">전체 카테고리</option>
          <option value="AUTH">인증</option>
          <option value="PAYMENT">결제</option>
          <option value="DIAGNOSE">진단</option>
          <option value="SYSTEM">시스템</option>
          <option value="ADMIN">관리자</option>
          <option value="USER_ACTION">사용자 활동</option>
        </select>
        <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
          <option value="all">전체 기간</option>
          <option value="today">오늘</option>
          <option value="week">최근 7일</option>
          <option value="month">최근 1개월</option>
        </select>
      </div>

      <div className="space-y-2">
        {filteredLogs.map((log) => (
          <div key={log.id}
            className={`rounded-lg border p-4 transition-all hover:bg-slate-800/30 ${getLevelColor(log.level)} relative`}>
            {clickTracking[log.id] && (
              <div className="absolute right-2 top-2">
                {clickTracking[log.id].status === 'pending' && (
                  <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-yellow-900/30 text-yellow-400">
                    <RefreshCw className="mr-1 h-3 w-3 animate-spin" /> 기록 중...
                  </span>
                )}
                {clickTracking[log.id].status === 'success' && (
                  <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-green-900/30 text-green-400">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> 기록됨
                  </span>
                )}
              </div>
            )}
<div className="flex items-start gap-4">
              <div className="mt-0.5 flex flex-col items-center gap-1">
                {getLevelIcon(log.level)}
                {getLogTypeIcon(log.logType)}
              </div>
<div className="flex-1 min-w-0 cursor-pointer" onClick={async () => {
                  try {
                    setClickTracking(prev => ({
                      ...prev,
                      [log.id]: { status: 'pending', timestamp: new Date().toISOString() },
                    }));
                    await fetch('/api/admin/logs/click', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        logId: log.id,
                        logType: log.logType,
                        action: 'VIEW',
                      }),
                    });
                  } catch (e) {
                    console.error('Failed to record log click:', e);
                  }
                  setTimeout(() => setClickTracking(prev => ({ ...prev, [log.id]: { status: 'success', timestamp: new Date().toISOString() } })), 100);
                  setSelectedLog(log);
                }}>
                 <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-800/50 text-slate-300">{getCategoryLabel(log.category)}</span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-cyan-900/30 text-cyan-400">{getLogTypeLabel(log.logType)}</span>
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {log.userName || log.userEmail || '시스템'}
                  </span>
                  {log.logType === 'ACTIVITY' && log.targetResource && (
                    <span className="text-xs text-purple-400">
                      → {log.targetResource}
                    </span>
                  )}
                  {log.logType === 'ACTIVITY' && log.method && (
                    <span className="text-xs text-cyan-400 font-mono">{log.method}</span>
                  )}
                  <span className="text-xs text-slate-600">•</span>
                  <span className="text-xs text-slate-500 flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(log.createdAt).toLocaleString('ko-KR')}</span>
                </div>
                <p className="text-sm text-slate-300 line-clamp-2">{log.message}</p>
                {log.ipAddress && (
                  <p className="text-xs text-slate-500 mt-1">IP: {log.ipAddress}</p>
                )}
              </div>
              {(log.level === 'ERROR' || log.level === 'WARN') && (
                <button onClick={async () => {
                    try {
                      setClickTracking(prev => ({
                        ...prev,
                        [log.id]: { status: 'pending', timestamp: new Date().toISOString() },
                      }));
                      await fetch('/api/admin/logs/click', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          logId: log.id,
                          logType: log.logType,
                          action: 'TELEGRAM_ALERT',
                        }),
                      });
                    } catch (e) {}
                    setTimeout(() => setClickTracking(prev => ({ ...prev, [log.id]: { status: 'success', timestamp: new Date().toISOString() } })), 100);
                    handleTelegramAlert(log);
                  }} disabled={notifying === log.id}
                  className="shrink-0 rounded-lg p-2 text-slate-500 hover:text-red-400 hover:bg-slate-800 transition"
                  title="텔레그램 알림 발송">
                  {notifying === log.id ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredLogs.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-500">검색 결과가 없습니다</div>
      )}

      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">로그 상세</h2>
              <button onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500">로그 유형</label>
                  <p className="mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium bg-cyan-900/30 text-cyan-400">
                    {getLogTypeLabel(selectedLog.logType)}
                  </p>
                </div>
                <div>
                  <label className="text-xs text-slate-500">레벨</label>
                  <p className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium ${getLevelColor(selectedLog.level)}`}>{selectedLog.level}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500">사용자 이름</label>
                  <p className="mt-1 text-sm text-white">{selectedLog.userName || '-'}</p>
                </div>
                <div>
                  <label className="text-xs text-slate-500">이메일</label>
                  <p className="mt-1 text-sm text-white">{selectedLog.userEmail || '-'}</p>
                </div>
              </div>

              {selectedLog.logType === 'ACTIVITY' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-slate-500">행위 유형</label>
                    <p className="mt-1 text-sm text-white">{selectedLog.message.split(' - ')[0]}</p>
                  </div>
                  <div>
                    <label className="text-xs text-slate-500">대상 리소스</label>
                    <p className="mt-1 text-sm text-purple-400">{selectedLog.targetResource || '-'}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500">IP 주소</label>
                  <p className="mt-1 text-sm text-white">{selectedLog.ipAddress || '-'}</p>
                </div>
                {selectedLog.logType === 'ACTIVITY' && selectedLog.method && (
                  <div>
                    <label className="text-xs text-slate-500">HTTP 메서드</label>
                    <p className="mt-1 text-sm text-cyan-400 font-mono">{selectedLog.method}</p>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs text-slate-500">메시지</label>
                <p className="mt-1 text-sm text-white whitespace-pre-wrap">{selectedLog.message}</p>
              </div>

              <div>
                <label className="text-xs text-slate-500">시간</label>
                <p className="mt-1 text-sm text-white">{new Date(selectedLog.createdAt).toLocaleString('ko-KR')}</p>
              </div>

              {selectedLog.metadata && (
                <div>
                  <label className="text-xs text-slate-500">메타데이터</label>
                  <pre className="mt-1 rounded-lg bg-slate-800 p-3 text-xs text-slate-300 overflow-x-auto">{JSON.stringify(selectedLog.metadata, null, 2)}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {filteredLogs.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-500">검색 결과가 없습니다</div>
      )}

      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">로그 상세</h2>
              <button onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500">로그 유형</label>
                  <p className="mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium bg-cyan-900/30 text-cyan-400">
                    {getLogTypeLabel(selectedLog.logType)}
                  </p>
                </div>
                <div>
                  <label className="text-xs text-slate-500">레벨</label>
                  <p className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium ${getLevelColor(selectedLog.level)}`}>{selectedLog.level}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500">사용자 이름</label>
                  <p className="mt-1 text-sm text-white">{selectedLog.userName || '-'}</p>
                </div>
                <div>
                  <label className="text-xs text-slate-500">이메일</label>
                  <p className="mt-1 text-sm text-white">{selectedLog.userEmail || '-'}</p>
                </div>
              </div>

              {selectedLog.logType === 'ACTIVITY' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-slate-500">행위 유형</label>
                    <p className="mt-1 text-sm text-white">{selectedLog.message.split(' - ')[0]}</p>
                  </div>
                  <div>
                    <label className="text-xs text-slate-500">대상 리소스</label>
                    <p className="mt-1 text-sm text-purple-400">{selectedLog.targetResource || '-'}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500">IP 주소</label>
                  <p className="mt-1 text-sm text-white">{selectedLog.ipAddress || '-'}</p>
                </div>
                {selectedLog.logType === 'ACTIVITY' && selectedLog.method && (
                  <div>
                    <label className="text-xs text-slate-500">HTTP 메서드</label>
                    <p className="mt-1 text-sm text-cyan-400 font-mono">{selectedLog.method}</p>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs text-slate-500">메시지</label>
                <p className="mt-1 text-sm text-white whitespace-pre-wrap">{selectedLog.message}</p>
              </div>

              <div>
                <label className="text-xs text-slate-500">시간</label>
                <p className="mt-1 text-sm text-white">{new Date(selectedLog.createdAt).toLocaleString('ko-KR')}</p>
              </div>

              {selectedLog.metadata && (
                <div>
                  <label className="text-xs text-slate-500">메타데이터</label>
                  <pre className="mt-1 rounded-lg bg-slate-800 p-3 text-xs text-slate-300 overflow-x-auto">{JSON.stringify(selectedLog.metadata, null, 2)}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
