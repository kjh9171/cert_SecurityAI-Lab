'use client';

import { useEffect, useState } from 'react';
import { Search, Download, Trash2, AlertTriangle, Info, AlertCircle, Clock, Filter } from 'lucide-react';

interface LogEntry {
  id: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  category: 'AUTH' | 'PAYMENT' | 'DIAGNOSE' | 'SYSTEM' | 'ADMIN';
  message: string;
  userId: string | null;
  userName: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  metadata: Record<string, string> | null;
}

export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/admin/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      } else {
        setLogs(mockLogs);
      }
    } catch (err) {
      console.error('Failed to fetch logs:', err);
      setLogs(mockLogs);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.userName && log.userName.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLevel = levelFilter === 'all' || log.level === levelFilter;
    const matchesCategory = categoryFilter === 'all' || log.category === categoryFilter;
    return matchesSearch && matchesLevel && matchesCategory;
  });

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
      default: return category;
    }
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
          <p className="mt-1 text-slate-400">시스템 로그를 확인하고 관리합니다</p>
        </div>
        <button
          onClick={downloadLogs}
          className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white"
        >
          <Download className="h-4 w-4" />
          로그 내보내기
        </button>
      </div>

      {/* Stats */}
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

      {/* Filters */}
      <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="로그 내용 또는 사용자 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">전체 레벨</option>
          <option value="ERROR">Error</option>
          <option value="WARN">Warning</option>
          <option value="INFO">Info</option>
          <option value="DEBUG">Debug</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">전체 카테고리</option>
          <option value="AUTH">인증</option>
          <option value="PAYMENT">결제</option>
          <option value="DIAGNOSE">진단</option>
          <option value="SYSTEM">시스템</option>
          <option value="ADMIN">관리자</option>
        </select>
      </div>

      {/* Logs List */}
      <div className="space-y-2">
        {filteredLogs.map((log) => (
          <div
            key={log.id}
            onClick={() => setSelectedLog(log)}
            className={`cursor-pointer rounded-lg border p-4 transition-all hover:bg-slate-800/30 ${getLevelColor(log.level)}`}
          >
            <div className="flex items-start gap-4">
              <div className="mt-0.5">
                {getLevelIcon(log.level)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-800/50 text-slate-300">
                    {getCategoryLabel(log.category)}
                  </span>
                  <span className="text-xs text-slate-500">
                    {log.userName || '시스템'}
                  </span>
                  <span className="text-xs text-slate-600">•</span>
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(log.createdAt).toLocaleString('ko-KR')}
                  </span>
                </div>
                <p className="text-sm text-slate-300 line-clamp-2">{log.message}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredLogs.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-500">
          검색 결과가 없습니다
        </div>
      )}

      {/* Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">로그 상세</h2>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500">레벨</label>
                  <p className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium ${getLevelColor(selectedLog.level)}`}>
                    {selectedLog.level}
                  </p>
                </div>
                <div>
                  <label className="text-xs text-slate-500">카테고리</label>
                  <p className="mt-1 text-sm text-white">{getCategoryLabel(selectedLog.category)}</p>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-500">메시지</label>
                <p className="mt-1 text-sm text-white whitespace-pre-wrap">{selectedLog.message}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500">사용자</label>
                  <p className="mt-1 text-sm text-white">{selectedLog.userName || '-'}</p>
                </div>
                <div>
                  <label className="text-xs text-slate-500">IP 주소</label>
                  <p className="mt-1 text-sm text-white">{selectedLog.ipAddress || '-'}</p>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-500">시간</label>
                <p className="mt-1 text-sm text-white">{new Date(selectedLog.createdAt).toLocaleString('ko-KR')}</p>
              </div>

              {selectedLog.metadata && (
                <div>
                  <label className="text-xs text-slate-500">메타데이터</label>
                  <pre className="mt-1 rounded-lg bg-slate-800 p-3 text-xs text-slate-300 overflow-x-auto">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const mockLogs: LogEntry[] = [
  {
    id: '1',
    level: 'INFO',
    category: 'AUTH',
    message: '사용자 김대표님이 로그인했습니다.',
    userId: '1',
    userName: '김대표',
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    createdAt: '2026-05-13T10:30:00Z',
    metadata: null,
  },
  {
    id: '2',
    level: 'WARN',
    category: 'DIAGNOSE',
    message: '파일 업로드 크기 제한 초과: 25MB',
    userId: '2',
    userName: '이관리',
    ipAddress: '192.168.1.101',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    createdAt: '2026-05-13T10:25:00Z',
    metadata: { fileSize: '25MB', maxSize: '20MB' },
  },
  {
    id: '3',
    level: 'ERROR',
    category: 'PAYMENT',
    message: 'PayPal 결제 실패: Insufficient funds',
    userId: '3',
    userName: '박사용',
    ipAddress: '192.168.1.102',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)',
    createdAt: '2026-05-13T10:20:00Z',
    metadata: { transactionId: 'PAY-123456', amount: '99000' },
  },
  {
    id: '4',
    level: 'INFO',
    category: 'DIAGNOSE',
    message: '서버 진단 완료: Linux 서버 (192.168.1.50)',
    userId: '1',
    userName: '김대표',
    ipAddress: '192.168.1.100',
    userAgent: null,
    createdAt: '2026-05-13T10:15:00Z',
    metadata: { reportId: 'RPT-001', osType: 'Linux', vulnCount: '5' },
  },
  {
    id: '5',
    level: 'INFO',
    category: 'ADMIN',
    message: '스크립트 업데이트: Linux 사용자 계정 검사',
    userId: '1',
    userName: '김대표',
    ipAddress: '192.168.1.100',
    userAgent: null,
    createdAt: '2026-05-13T09:00:00Z',
    metadata: { scriptId: '1', action: 'update' },
  },
  {
    id: '6',
    level: 'ERROR',
    category: 'SYSTEM',
    message: '데이터베이스 연결 실패: Connection timeout',
    userId: null,
    userName: null,
    ipAddress: null,
    userAgent: null,
    createdAt: '2026-05-13T08:45:00Z',
    metadata: { host: 'db.certlab.ai', port: '5432', timeout: '30s' },
  },
  {
    id: '7',
    level: 'INFO',
    category: 'PAYMENT',
    message: '계좌이체 결제 승인: 김대표님 (₩99,000)',
    userId: '1',
    userName: '김대표',
    ipAddress: '192.168.1.100',
    userAgent: null,
    createdAt: '2026-05-12T15:30:00Z',
    metadata: { paymentId: 'PAY-123457', plan: 'PREMIUM' },
  },
];