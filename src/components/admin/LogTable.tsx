'use client';

export interface LogEntry {
  id: string;
  createdAt: string;
  type: string;
  action: string | null;
  target: string | null;
  ip: string | null;
  user?: {
    name: string | null;
    email: string | null;
    role: string;
  } | null;
}

export interface LogTableProps {
  logs: LogEntry[];
  isLoading?: boolean;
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

const LOG_TYPE_BADGE: Record<string, string> = {
  LOGIN: 'bg-slate-600',
  LOGOUT: 'bg-slate-600',
  ASSET_CREATE: 'bg-emerald-600',
  ASSET_UPDATE: 'bg-amber-600',
  ASSET_DELETE: 'bg-red-600',
  SCAN_UPLOAD: 'bg-blue-600',
  SCAN_ANALYZE: 'bg-blue-600',
  REPORT_VIEW: 'bg-slate-600',
  GAP_UPDATE: 'bg-slate-600',
  MANUAL_UPDATE: 'bg-slate-600',
  INQUIRY_CREATE: 'bg-amber-600',
  ADMIN_ACTION: 'bg-red-600',
};

export function LogTable({ logs, isLoading }: LogTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500 text-sm">로그가 없습니다.</div>
    );
  }

  return (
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
          {logs.map((log) => (
            <tr key={log.id} className="border-b border-slate-700/50 hover:bg-slate-800/30 text-white">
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
                <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium text-white ${LOG_TYPE_BADGE[log.type] || 'bg-slate-600'}`}>
                  {LOG_TYPE_LABELS[log.type] || log.type}
                </span>
              </td>
              <td className="px-3 py-2 text-slate-400 max-w-[200px] truncate" title={log.action || ''}>
                {log.action || '-'}
              </td>
              <td className="px-3 py-2 text-slate-500 max-w-[120px] truncate">
                {log.target || '-'}
              </td>
              <td className="px-3 py-2 text-slate-600 text-[10px] font-mono">
                {log.ip || '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
