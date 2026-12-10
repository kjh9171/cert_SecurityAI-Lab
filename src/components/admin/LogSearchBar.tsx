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

const FIELD_CLASS =
  'h-10 border border-[#d9dde3] bg-transparent px-3 text-xs text-[#3a3a3a] placeholder:text-[#929292] outline-none transition-colors duration-300 focus:border-[#03c75a] [color-scheme:dark]';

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
    <div className="flex flex-wrap items-center gap-3">
      <input
        value={searchValue}
        onChange={(e) => onChange('search', e.target.value)}
        placeholder="검색어..."
        className={`${FIELD_CLASS} w-40`}
      />
      <select
        value={typeValue}
        onChange={(e) => onChange('type', e.target.value)}
        className={FIELD_CLASS}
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
        className={FIELD_CLASS}
      />
      <span className="font-mono text-[10px] text-[#929292]">~</span>
      <input
        type="date"
        value={dateTo}
        onChange={(e) => onChange('dateTo', e.target.value)}
        className={FIELD_CLASS}
      />
      <button
        onClick={onSearch}
        className="h-10 border border-[#03c75a] bg-[#03c75a] px-4 text-xs font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#03c75a]"
      >
        검색
      </button>
      <button
        onClick={onReset}
        className="h-10 border border-[#d1d5db] px-4 text-xs font-medium text-[#555555] transition-colors duration-300 hover:border-[#03c75a] hover:text-[#03c75a]"
      >
        초기화
      </button>
    </div>
  );
}
