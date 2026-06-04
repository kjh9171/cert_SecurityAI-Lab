'use client';

export interface LogFilterType {
  type: string;
  count: number;
}

export interface LogSearchBarProps {
  searchValue: string;
  typeValue: string;
  dateFrom: string;
  dateTo: string;
  availableFilters?: { types: LogFilterType[] };
  onSearch: () => void;
  onReset: () => void;
  onChange: (field: string, value: string) => void;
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

export function LogSearchBar({
  searchValue,
  typeValue,
  dateFrom,
  dateTo,
  availableFilters,
  onSearch,
  onReset,
  onChange,
}: LogSearchBarProps) {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <input
        value={searchValue}
        onChange={(e) => onChange('search', e.target.value)}
        placeholder="검색어..."
        className="h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 outline-none w-40"
      />
      <select
        value={typeValue}
        onChange={(e) => onChange('type', e.target.value)}
        className="h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-xs text-white focus:border-cyan-500 outline-none"
      >
        <option value="">전체 유형</option>
        {availableFilters?.types?.map((t) => (
          <option key={t.type} value={t.type}>
            {LOG_TYPE_LABELS[t.type] || t.type} ({t.count})
          </option>
        ))}
      </select>
      <input
        type="date"
        value={dateFrom}
        onChange={(e) => onChange('dateFrom', e.target.value)}
        className="h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-xs text-white focus:border-cyan-500 outline-none"
      />
      <span className="text-slate-600 text-xs">~</span>
      <input
        type="date"
        value={dateTo}
        onChange={(e) => onChange('dateTo', e.target.value)}
        className="h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-xs text-white focus:border-cyan-500 outline-none"
      />
      <button
        onClick={onSearch}
        className="h-10 px-4 bg-cyan-500/10 text-cyan-400 text-xs font-bold rounded-lg border border-cyan-500/20 hover:bg-cyan-500/20 transition-colors"
      >
        검색
      </button>
      <button
        onClick={onReset}
        className="h-10 px-4 bg-slate-800 text-slate-300 text-xs font-bold rounded-lg border border-slate-600 hover:bg-slate-700 transition-colors"
      >
        초기화
      </button>
    </div>
  );
}
