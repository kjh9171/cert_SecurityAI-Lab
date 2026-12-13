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
  LOGIN: 'border-[#d9dde3] text-[#666666]',
  LOGOUT: 'border-[#d9dde3] text-[#666666]',
  ASSET_CREATE: 'border-emerald-500/30 text-emerald-600',
  ASSET_UPDATE: 'border-amber-500/30 text-amber-600',
  ASSET_DELETE: 'border-[#dc2626]/40 text-[#dc2626]',
  SCAN_UPLOAD: 'border-[#d1d5db] text-[#555555]',
  SCAN_ANALYZE: 'border-[#d1d5db] text-[#555555]',
  REPORT_VIEW: 'border-[#d9dde3] text-[#666666]',
  GAP_UPDATE: 'border-[#d9dde3] text-[#666666]',
  MANUAL_UPDATE: 'border-[#d9dde3] text-[#666666]',
  INQUIRY_CREATE: 'border-amber-500/30 text-amber-600',
  ADMIN_ACTION: 'border-[#dc2626]/40 text-[#dc2626]',
};

export function LogTable({ logs, isLoading }: LogTableProps) {
  if (isLoading) {
    return (
      <div className="flex h-32 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border border-[#c0c0c0] border-t-transparent" />
      </div>
    );
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="py-8 text-center text-[12px] text-[#888888]">로그가 없습니다.</div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-xs">
        <thead className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.12em] text-[#7d7d7d]">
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
            <tr key={log.id} className="border-b border-[#f0f0f0] text-[#4a4a4a] transition-colors duration-300 hover:bg-[#fafafa]">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-[12px] text-[#888888]">
                {new Date(log.createdAt).toLocaleString('ko-KR')}
              </td>
              <td className="px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${log.user?.role === 'ADMIN' ? 'bg-[#dc2626]' : 'bg-[#cccccc]'}`} />
                  <span className="text-[#555555]">{log.user?.name || log.user?.email || '-'}</span>
                </div>
              </td>
              <td className="px-3 py-2">
                <span className={`inline-block whitespace-nowrap border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.06em] ${LOG_TYPE_BADGE[log.type] || 'border-[#d9dde3] text-[#666666]'}`}>
                  {LOG_TYPE_LABELS[log.type] || log.type}
                </span>
              </td>
              <td className="max-w-[200px] truncate px-3 py-2 text-[#666666]" title={log.action || ''}>
                {log.action || '-'}
              </td>
              <td className="max-w-[120px] truncate px-3 py-2 text-[#7d7d7d]">
                {log.target || '-'}
              </td>
              <td className="px-3 py-2 font-mono text-[12px] text-[#888888]">
                {log.ip || '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
