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
  LOGIN: 'border-white/15 text-white/50',
  LOGOUT: 'border-white/15 text-white/50',
  ASSET_CREATE: 'border-emerald-500/30 text-emerald-400',
  ASSET_UPDATE: 'border-amber-500/30 text-amber-400',
  ASSET_DELETE: 'border-[#e5484d]/40 text-[#f87171]',
  SCAN_UPLOAD: 'border-white/20 text-white/60',
  SCAN_ANALYZE: 'border-white/20 text-white/60',
  REPORT_VIEW: 'border-white/15 text-white/50',
  GAP_UPDATE: 'border-white/15 text-white/50',
  MANUAL_UPDATE: 'border-white/15 text-white/50',
  INQUIRY_CREATE: 'border-amber-500/30 text-amber-400',
  ADMIN_ACTION: 'border-[#e5484d]/40 text-[#f87171]',
};

export function LogTable({ logs, isLoading }: LogTableProps) {
  if (isLoading) {
    return (
      <div className="flex h-32 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border border-white/30 border-t-transparent" />
      </div>
    );
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="py-8 text-center text-[12px] text-white/30">로그가 없습니다.</div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-xs">
        <thead className="border-b border-white/[0.08] font-mono text-[10px] uppercase tracking-[0.12em] text-white/35">
          <tr>
            <th className="px-3 py-2 font-normal">일시</th>
            <th className="px-3 py-2 font-normal">사용자</th>
            <th className="px-3 py-2 font-normal">유형</th>
            <th className="px-3 py-2 font-normal">행동</th>
            <th className="px-3 py-2 font-normal">대상</th>
            <th className="px-3 py-2 font-normal">IP</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id} className="border-b border-white/[0.06] text-white/70 transition-colors duration-300 hover:bg-white/[0.02]">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-white/30">
                {new Date(log.createdAt).toLocaleString('ko-KR')}
              </td>
              <td className="px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${log.user?.role === 'ADMIN' ? 'bg-[#e5484d]' : 'bg-white/30'}`} />
                  <span className="text-white/60">{log.user?.name || log.user?.email || '-'}</span>
                </div>
              </td>
              <td className="px-3 py-2">
                <span className={`inline-block whitespace-nowrap border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] ${LOG_TYPE_BADGE[log.type] || 'border-white/15 text-white/50'}`}>
                  {LOG_TYPE_LABELS[log.type] || log.type}
                </span>
              </td>
              <td className="max-w-[200px] truncate px-3 py-2 text-white/50" title={log.action || ''}>
                {log.action || '-'}
              </td>
              <td className="max-w-[120px] truncate px-3 py-2 text-white/35">
                {log.target || '-'}
              </td>
              <td className="px-3 py-2 font-mono text-[10px] text-white/30">
                {log.ip || '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
