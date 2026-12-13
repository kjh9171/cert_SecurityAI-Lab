'use client';
import { useState, useEffect, useMemo } from 'react';

// ============================================================
// 타입 정의
// ============================================================
interface ISMSControl {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  description: string | null;
  requirement: string | null;
  objective: string | null;
  keyChecks: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
  _count: {
    gapAnalyses: number;
    ismsspecs: number;
    evaluations: number;
  };
}

interface DomainInfo {
  domain: string;
  count: number;
}

interface PageData {
  controls: ISMSControl[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  domains: DomainInfo[];
  areas: Record<string, string[]>;
}

// ============================================================
// 상수
// ============================================================
const TEMPLATE_5W1H = `[누가 — 담당 직무 기재]
정보보호담당자는

[언제 — 주기 기재]
매월 초(또는 연 1회)에

[어디서 — 환경 기재]
사내 인프라 관리 영역에서

[무엇을 — 관리 대상]
관련 시스템을 점검하고

[어떻게 — 프로세스 기술]
점검 체크리스트에 의거하여 승인 이력을 도출하고 경영진 승인 절차를 완료하고 있음.`;

const INITIAL_FORM = {
  code: '',
  domain: '',
  area: '',
  title: '',
  description: '',
  requirement: '',
  objective: '',
  keyChecks: '',
  order: 0,
};

const DOMAIN_PRESETS = ['관리체계 수립', '보호대책', '개인정보보호'];

// 도메인별 영역 프리셋
const AREA_PRESETS: Record<string, string[]> = {
  '관리체계 수립': ['1.1 정보보호정책', '1.2 정보보호조직', '1.3 정보자산관리', '1.4 인적보안', '1.5 침해사고관리'],
  '보호대책': ['2.1 정보보호시스템', '2.2 네트워크보안', '2.3 접근제어', '2.4 암호화', '2.5 로그관리', '2.6 백업'],
  '개인정보보호': ['3.1 개인정보수집', '3.2 개인정보이용제공', '3.3 개인정보파기', '3.4 정보주체권리'],
};

const FIELD_CLASS = 'w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none';
const LABEL_CLASS = 'mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]';
const PRIMARY_BTN = 'border border-[#10b981] bg-[#10b981] px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-transparent hover:text-[#10b981] disabled:opacity-40';
const SECONDARY_BTN = 'border border-[#d1d5db] bg-transparent px-4 py-2 text-[12px] font-medium text-[#4a4a4a] transition-colors hover:border-[#10b981] hover:text-[#10b981]';
const DANGER_BTN = 'border border-[#dc2626]/40 bg-transparent px-4 py-2 text-[12px] font-medium text-[#dc2626] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626]/10 disabled:opacity-40';
const PRESET_BTN = (active: boolean) =>
  `border px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors ${
    active
      ? 'border-[#10b981] bg-[#10b981] text-white'
      : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'
  }`;

// ============================================================
// 메인 컴포넌트
// ============================================================
export default function AdminIsmsManuals() {
  // 데이터 상태
  const [pageData, setPageData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);

  // 필터 상태
  const [domainFilter, setDomainFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  // 모달 상태
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editTarget, setEditTarget] = useState<ISMSControl | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ISMSControl | null>(null);
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // 확장된 항목
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // ============================================================
  // 데이터 로딩
  // ============================================================
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (domainFilter) params.set('domain', domainFilter);
      if (areaFilter) params.set('area', areaFilter);
      if (searchQuery) params.set('search', searchQuery);
      params.set('page', String(page));
      params.set('limit', '50');

      const res = await fetch(`/api/admin/isms-manuals?${params}`);
      if (res.ok) {
        const data = await res.json();
        setPageData(data);
      } else {
        setError('데이터를 불러오는데 실패했습니다.');
      }
    } catch {
      setError('서버 연결에 실패했습니다.');
    }
    setLoading(false);
  };

  // loadData is re-created each render and also reads searchQuery, which is applied manually via handleSearch.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadData(); }, [domainFilter, areaFilter, page]);

  // 검색 시 페이지 초기화
  const handleSearch = () => {
    setPage(1);
    loadData();
  };

  // ============================================================
  // 영역 목록 (선택된 도메인 기준)
  // ============================================================
  const availableAreas = useMemo(() => {
    if (!pageData?.areas) return [];
    if (domainFilter) return pageData.areas[domainFilter] || [];
    return Object.values(pageData.areas).flat();
  }, [pageData, domainFilter]);

  // 검색 시 엔터 키 처리
  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  // ============================================================
  // 통제항목 추가
  // ============================================================
  const handleAdd = async () => {
    const missing: string[] = [];
    if (!form.code) missing.push('코드');
    if (!form.domain) missing.push('도메인');
    if (!form.area) missing.push('영역');
    if (!form.title) missing.push('제목');
    if (missing.length > 0) {
      setError(`필수 항목: ${missing.join(', ')}`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/isms-manuals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          description: form.description || null,
          requirement: form.requirement || null,
          objective: form.objective || null,
          keyChecks: form.keyChecks || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(`통제항목 "${form.code} - ${form.title}" 생성 완료`);
        setShowAddModal(false);
        setForm({ ...INITIAL_FORM });
        loadData();
      } else {
        setError(data.message || '생성 실패');
      }
    } catch {
      setError('서버 오류');
    }
    setSaving(false);
  };

  // ============================================================
  // 통제항목 수정
  // ============================================================
  const handleEdit = (control: ISMSControl) => {
    setEditTarget(control);
    setForm({
      code: control.code,
      domain: control.domain,
      area: control.area,
      title: control.title,
      description: control.description || '',
      requirement: control.requirement || '',
      objective: control.objective || '',
      keyChecks: control.keyChecks || '',
      order: control.order,
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    const missing: string[] = [];
    if (!form.code) missing.push('코드');
    if (!form.domain) missing.push('도메인');
    if (!form.area) missing.push('영역');
    if (!form.title) missing.push('제목');
    if (missing.length > 0) {
      setError(`필수 항목: ${missing.join(', ')}`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/isms-manuals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editTarget.id,
          ...form,
          description: form.description || null,
          requirement: form.requirement || null,
          objective: form.objective || null,
          keyChecks: form.keyChecks || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(`통제항목 "${form.code}" 수정 완료`);
        setShowEditModal(false);
        setEditTarget(null);
        loadData();
      } else {
        setError(data.message || '수정 실패');
      }
    } catch {
      setError('서버 오류');
    }
    setSaving(false);
  };

  // ============================================================
  // 통제항목 삭제
  // ============================================================
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/isms-manuals?id=${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setSuccess(`통제항목 "${deleteTarget.code}" 삭제 완료`);
        setShowDeleteModal(false);
        setDeleteTarget(null);
        loadData();
      } else {
        setError(data.message || '삭제 실패');
        if (data.related) {
          setError(`참조 데이터 ${data.related.total}건이 있습니다. 먼저 관련 데이터를 정리하세요.`);
        }
      }
    } catch {
      setError('서버 오류');
    }
    setSaving(false);
  };

  // ============================================================
  // 템플릿 삽입
  // ============================================================
  const insertTemplate5W1H = (field: 'description' | 'requirement') => {
    setForm(prev => ({
      ...prev,
      [field]: prev[field] ? prev[field] + '\n\n' + TEMPLATE_5W1H : TEMPLATE_5W1H,
    }));
  };

  // 도메인이 변경될 때 영역 초기화
  const handleDomainChange = (value: string) => {
    setForm(prev => ({
      ...prev,
      domain: value,
      area: '', // Reset area when domain changes
    }));
  };

  // ============================================================
  // 스타일 유틸리티
  // ============================================================
  const DOMAIN_COLORS: Record<string, string> = {
    '관리체계 수립': 'bg-[#f7f7f7]',
    '보호대책': 'bg-[#fafafa]',
    '개인정보보호': 'bg-[#fafafa]',
  };

  const getDomainColor = (domain: string) => {
    return DOMAIN_COLORS[domain] || 'bg-[#fafafa]';
  };

  // ============================================================
  // 렌더링
  // ============================================================
  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex flex-col justify-between items-start gap-4 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / ISMS Controls</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">ISMS 통제항목 관리</h1>
          <p className="mt-1 break-keep text-[12px] text-[#888888]">
            ISMS-P 인증 기준 통제항목을 관리합니다. (추가/수정/삭제) 
            {pageData && <span className="ml-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#9c9c9c]">총 {pageData.total}개 항목</span>}
          </p>
        </div>
        <button
          onClick={() => {
            setForm({ ...INITIAL_FORM });
            setError(null);
            setShowAddModal(true);
          }}
          className={`${PRIMARY_BTN} flex items-center gap-1.5`}
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          새 통제항목 추가
        </button>
      </div>

      {/* 알림 메시지 */}
      {error && (
        <div className="flex items-center justify-between border border-[#dc2626]/30 bg-[#dc2626]/[0.04] p-3 text-[12px] text-[#dc2626]">
          <span className="break-keep">{error}</span>
          <button onClick={() => setError(null)} className="ml-2 text-[#dc2626]/60 transition-colors hover:text-[#dc2626]">&times;</button>
        </div>
      )}
      {success && (
        <div className="flex items-center justify-between border border-emerald-500/30 bg-emerald-500/[0.06] p-3 text-[12px] text-emerald-600">
          <span className="break-keep">{success}</span>
          <button onClick={() => setSuccess(null)} className="ml-2 text-emerald-600/60 transition-colors hover:text-emerald-600">&times;</button>
        </div>
      )}

      {/* 도메인별 통계 */}
      {pageData?.domains && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {pageData.domains.map(d => (
            <div
              key={d.domain}
              className={`cursor-pointer border p-4 transition-colors ${domainFilter === d.domain ? 'border-[#b0b0b0]' : 'border-[#e2e8f0] hover:border-[#10b981]/40'} ${getDomainColor(d.domain)}`}
              onClick={() => setDomainFilter(domainFilter === d.domain ? '' : d.domain)}
            >
              <div className="break-keep font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">{d.domain}</div>
              <div className="mt-2 text-[1.75rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{d.count}</div>
              <div className="mt-1 text-[12px] text-[#9c9c9c]">개 통제항목</div>
            </div>
          ))}
        </div>
      )}

      {/* 필터 영역 */}
      <div className="space-y-3 border border-[#e2e8f0] bg-white p-4">
        <div className="flex flex-wrap items-end gap-3">
          {/* 검색 */}
          <div className="min-w-[200px] flex-1">
            <label className={LABEL_CLASS}>검색 (코드/제목/설명)</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="통제항목 코드 또는 제목 입력..."
                className={`${FIELD_CLASS} flex-1`}
              />
              <button onClick={handleSearch} className={SECONDARY_BTN}>
                검색
              </button>
            </div>
          </div>

          {/* 도메인 선택 */}
          <div className="w-44">
            <label className={LABEL_CLASS}>도메인</label>
            <select
              value={domainFilter}
              onChange={e => { setDomainFilter(e.target.value); setAreaFilter(''); setPage(1); }}
              className={`${FIELD_CLASS} [&>option]:bg-white [&>option]:text-[#1a1a1a]`}
            >
              <option value="">전체 도메인</option>
              {pageData?.domains.map(d => (
                <option key={d.domain} value={d.domain}>{d.domain} ({d.count})</option>
              ))}
            </select>
          </div>

          {/* 영역 선택 */}
          <div className="w-44">
            <label className={LABEL_CLASS}>영역</label>
            <select
              value={areaFilter}
              onChange={e => { setAreaFilter(e.target.value); setPage(1); }}
              className={`${FIELD_CLASS} [&>option]:bg-white [&>option]:text-[#1a1a1a]`}
            >
              <option value="">전체 영역</option>
              {availableAreas.map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 통제항목 목록 */}
      <div className="overflow-hidden border border-[#e2e8f0] bg-white">
        {loading ? (
          <div className="py-16 text-center font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</div>
        ) : !pageData || pageData.controls.length === 0 ? (
          <div className="py-16 text-center text-[12px] text-[#888888]">
            <div className="mb-3 text-2xl text-[#9c9c9c]">📋</div>
            <p>등록된 통제항목이 없습니다.</p>
            <button
              onClick={() => { setForm({ ...INITIAL_FORM }); setShowAddModal(true); }}
              className="mt-3 text-[12px] font-medium text-[#555555] underline underline-offset-2 transition-colors hover:text-[#10b981]"
            >
              첫 번째 통제항목 추가하기
            </button>
          </div>
        ) : (
          <div>
            {/* 테이블 헤더 */}
            <div className="hidden border-b border-[#e2e8f0] px-5 py-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d] md:grid md:grid-cols-12 md:gap-2">
              <div className="col-span-1">코드</div>
              <div className="col-span-1">도메인</div>
              <div className="col-span-2">영역</div>
              <div className="col-span-4">통제항목명</div>
              <div className="col-span-1 text-center">순서</div>
              <div className="col-span-1 text-center">참조</div>
              <div className="col-span-2 text-right">관리</div>
            </div>

            {/* 항목 리스트 */}
            <div className="divide-y divide-[#e2e8f0]">
              {pageData.controls.map((control) => {
                const isExpanded = expandedId === control.id;

                return (
                  <div key={control.id}>
                    {/* 요약 행 */}
                    <div
                      onClick={() => setExpandedId(isExpanded ? null : control.id)}
                      className="grid cursor-pointer grid-cols-1 items-center gap-2 px-5 py-3 text-[12px] transition-colors hover:bg-[#fafafa] md:grid-cols-12"
                    >
                      {/* 모바일: 한 줄 표시 */}
                      <div className="flex items-center gap-2 md:hidden">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#cccccc]" />
                        <span className="font-mono font-medium text-[#555555]">{control.code}</span>
                        <span className="flex-1 truncate font-medium text-[#4a4a4a]">{control.title}</span>
                        <span className="text-[12px] text-[#9c9c9c]">{control.domain.substring(0, 6)}</span>
                      </div>

                      {/* 데스크탑: 그리드 */}
                      <div className="hidden items-center md:contents">
                        <div className="col-span-1 flex items-center gap-1.5">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#cccccc]" />
                          <span className="font-mono font-medium text-[#555555]">{control.code}</span>
                        </div>
                        <div className="col-span-1 truncate text-[#737373]">{control.domain}</div>
                        <div className="col-span-2 truncate text-[#737373]">{control.area}</div>
                        <div className="col-span-4 truncate font-medium text-[#1a1a1a]">{control.title}</div>
                        <div className="col-span-1 text-center font-mono text-[12px] text-[#9c9c9c]">{control.order}</div>
                        <div className="col-span-1 text-center">
                          <span className="font-mono text-[12px] text-[#888888]">{control._count.gapAnalyses + control._count.ismsspecs + control._count.evaluations}</span>
                        </div>
                      </div>

                      {/* 관리 버튼 */}
                      <div className="col-span-2 flex justify-end gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEdit(control); }}
                          className="border border-[#d1d5db] px-2 py-1 text-[12px] font-medium text-[#666666] transition-colors hover:border-[#10b981]/70 hover:text-[#10b981]"
                          title="수정"
                        >
                          수정
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setDeleteTarget(control); setShowDeleteModal(true); }}
                          className="border border-[#dc2626]/30 px-2 py-1 text-[12px] font-medium text-[#dc2626] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626]/10"
                          title="삭제"
                        >
                          삭제
                        </button>
                        <button className="px-2 py-1 text-[#9c9c9c] transition-colors hover:text-[#10b981]/60">
                          <svg className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* 상세 패널 */}
                    {isExpanded && (
                      <div className="space-y-3 border-t border-[#e2e8f0] bg-[#fafafa] px-5 pb-4 pt-2 text-[12px]">
                        {control.description && (
                          <div>
                            <span className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">설명</span>
                            <div className="whitespace-pre-wrap border border-[#f0f0f0] bg-[#fafafa] p-2 leading-relaxed text-[#666666]">{control.description}</div>
                          </div>
                        )}
                        {control.requirement && (
                          <div>
                            <span className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">요구사항</span>
                            <div className="whitespace-pre-wrap border border-[#f0f0f0] bg-[#fafafa] p-2 leading-relaxed text-[#666666]">{control.requirement}</div>
                          </div>
                        )}
                        {control.objective && (
                          <div>
                            <span className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">목적</span>
                            <div className="break-keep text-[#737373]">{control.objective}</div>
                          </div>
                        )}
                        {control.keyChecks && (
                          <div>
                            <span className="mb-0.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">주요 확인사항</span>
                            <div className="whitespace-pre-wrap border border-[#e2e8f0] bg-[#f7f7f7] p-2 text-[#666666]">{control.keyChecks}</div>
                          </div>
                        )}
                        {!control.description && !control.requirement && !control.objective && !control.keyChecks && (
                          <p className="py-2 text-center text-[#9c9c9c]">상세 정보가 등록되지 않았습니다. 수정하여 정보를 입력하세요.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 페이지네이션 */}
            {pageData.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#fafafa] px-5 py-3">
                <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#9c9c9c]">
                  {pageData.total}개 중 {(page - 1) * pageData.limit + 1}-{Math.min(page * pageData.limit, pageData.total)} 표시
                </span>
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="border border-[#d9dde3] px-2.5 py-1 font-mono text-[12px] text-[#737373] transition-colors hover:border-[#10b981]/70 hover:text-[#10b981] disabled:opacity-30"
                  >
                    ◀ 이전
                  </button>
                  {Array.from({ length: Math.min(pageData.totalPages, 5) }, (_, i) => {
                    const start = Math.max(1, page - 2);
                    const p = start + i;
                    if (p > pageData.totalPages) return null;
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`border px-2.5 py-1 font-mono text-[12px] transition-colors ${page === p ? 'border-[#10b981] bg-[#10b981] text-white' : 'border-[#d9dde3] text-[#737373] hover:border-[#10b981]/70 hover:text-[#10b981]'}`}
                      >
                        {p}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setPage(p => Math.min(pageData.totalPages, p + 1))}
                    disabled={page >= pageData.totalPages}
                    className="border border-[#d9dde3] px-2.5 py-1 font-mono text-[12px] text-[#737373] transition-colors hover:border-[#10b981]/70 hover:text-[#10b981] disabled:opacity-30"
                  >
                    다음 ▶
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          모달: 통제항목 추가
          ═══════════════════════════════════════════════════════════════ */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setShowAddModal(false)}>
          <div className="mx-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#d1d5db] bg-white p-6" onClick={e => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#1a1a1a]">새 통제항목 추가</h2>
              <button onClick={() => setShowAddModal(false)} className="text-xl text-[#888888] transition-colors hover:text-[#10b981]">&times;</button>
            </div>

            <FormFields
              form={form}
              setForm={setForm}
              onDomainChange={handleDomainChange}
              insertTemplate5W1H={insertTemplate5W1H}
              isEdit={false}
            />

            <div className="mt-6 flex gap-3 border-t border-[#e2e8f0] pt-4">
              <button onClick={() => setShowAddModal(false)} className={`${SECONDARY_BTN} flex-1`}>
                취소
              </button>
              <button onClick={handleAdd} disabled={saving} className={`${PRIMARY_BTN} flex-1`}>
                {saving ? '저장 중...' : '추가하기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          모달: 통제항목 수정
          ═══════════════════════════════════════════════════════════════ */}
      {showEditModal && editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setShowEditModal(false)}>
          <div className="mx-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#d1d5db] bg-white p-6" onClick={e => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#1a1a1a]">통제항목 수정</h2>
                <p className="mt-0.5 text-[12px] text-[#888888]">{editTarget.code} - {editTarget.title}</p>
              </div>
              <button onClick={() => setShowEditModal(false)} className="text-xl text-[#888888] transition-colors hover:text-[#10b981]">&times;</button>
            </div>

            <FormFields
              form={form}
              setForm={setForm}
              onDomainChange={handleDomainChange}
              insertTemplate5W1H={insertTemplate5W1H}
              isEdit={true}
            />

            <div className="mt-6 flex gap-3 border-t border-[#e2e8f0] pt-4">
              <button onClick={() => setShowEditModal(false)} className={`${SECONDARY_BTN} flex-1`}>
                취소
              </button>
              <button onClick={handleSaveEdit} disabled={saving} className={`${PRIMARY_BTN} flex-1`}>
                {saving ? '저장 중...' : '수정 완료'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          모달: 삭제 확인
          ═══════════════════════════════════════════════════════════════ */}
      {showDeleteModal && deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={() => setShowDeleteModal(false)}>
          <div className="mx-4 w-full max-w-md border border-[#d1d5db] bg-white p-6" onClick={e => e.stopPropagation()}>
            <div className="mb-6 text-center">
              <svg className="mx-auto mb-4 h-6 w-6 text-[#dc2626]/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              <h3 className="mb-2 text-[15px] font-semibold tracking-[-0.02em] text-[#1a1a1a]">통제항목 삭제</h3>
              <p className="break-keep text-[12px] text-[#737373]">
                <strong className="text-[#4a4a4a]">{deleteTarget.code}</strong> - {deleteTarget.title}
              </p>
              <p className="mt-2 text-[12px] text-[#dc2626]">이 작업은 되돌릴 수 없습니다.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteModal(false)} className={`${SECONDARY_BTN} flex-1`}>
                취소
              </button>
              <button onClick={handleDeleteConfirm} disabled={saving} className={`${DANGER_BTN} flex-1`}>
                {saving ? '처리 중...' : '삭제 확인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// FormFields 서브컴포넌트 (추가/수정 공통)
// ============================================================
function FormFields({
  form,
  setForm,
  onDomainChange,
  insertTemplate5W1H,
  isEdit,
}: {
  form: typeof INITIAL_FORM;
  setForm: React.Dispatch<React.SetStateAction<typeof INITIAL_FORM>>;
  onDomainChange: (value: string) => void;
  insertTemplate5W1H: (field: 'description' | 'requirement') => void;
  isEdit: boolean;
}) {
  const updateField = <K extends keyof typeof INITIAL_FORM>(key: K, value: (typeof INITIAL_FORM)[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-3">
      {/* 코드 + 순서 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label className={LABEL_CLASS}>통제항목 코드 *</label>
          <input
            type="text"
            value={form.code}
            onChange={e => updateField('code', e.target.value)}
            placeholder="예: 1.1.1, 2.3.4"
            className={FIELD_CLASS}
            readOnly={isEdit}
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>정렬 순서</label>
          <input
            type="number"
            value={form.order}
            onChange={e => updateField('order', parseInt(e.target.value) || 0)}
            className={FIELD_CLASS}
          />
        </div>
      </div>

      {/* 도메인 */}
      <div>
        <label className={LABEL_CLASS}>도메인 *</label>
        <div className="flex flex-wrap gap-1.5">
          {DOMAIN_PRESETS.map(d => (
            <button
              key={d}
              type="button"
              onClick={() => onDomainChange(d)}
              className={PRESET_BTN(form.domain === d)}
            >
              {d}
            </button>
          ))}
          <input
            type="text"
            value={!DOMAIN_PRESETS.includes(form.domain) ? form.domain : ''}
            onChange={e => updateField('domain', e.target.value)}
            placeholder="직접 입력"
            className={`${FIELD_CLASS} min-w-[100px] flex-1 py-1.5`}
          />
        </div>
      </div>

      {/* 영역 */}
      <div>
        <label className={LABEL_CLASS}>영역 *</label>
        {form.domain && AREA_PRESETS[form.domain] ? (
          <div className="flex flex-wrap gap-1.5">
            {AREA_PRESETS[form.domain].map(a => (
              <button
                key={a}
                type="button"
                onClick={() => updateField('area', a)}
                className={PRESET_BTN(form.area === a)}
              >
                {a}
              </button>
            ))}
            <input
              type="text"
              value={form.area && !(AREA_PRESETS[form.domain] || []).includes(form.area) ? form.area : ''}
              onChange={e => updateField('area', e.target.value)}
              placeholder="직접 입력"
              className={`${FIELD_CLASS} min-w-[100px] flex-1 py-1.5`}
            />
          </div>
        ) : (
          <input
            type="text"
            value={form.area}
            onChange={e => updateField('area', e.target.value)}
            placeholder="먼저 도메인을 선택하거나 직접 입력"
            className={FIELD_CLASS}
          />
        )}
      </div>

      {/* 제목 */}
      <div>
        <label className={LABEL_CLASS}>통제항목명 *</label>
        <input
          type="text"
          value={form.title}
          onChange={e => updateField('title', e.target.value)}
          placeholder="통제항목의 이름을 입력하세요"
          className={FIELD_CLASS}
        />
      </div>

      {/* 목적 */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">목적</label>
        </div>
        <textarea
          value={form.objective}
          onChange={e => updateField('objective', e.target.value)}
          rows={2}
          placeholder="해당 통제항목의 목적을 입력하세요"
          className={`${FIELD_CLASS} resize-y`}
        />
      </div>

      {/* 설명 */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">설명</label>
          <button
            type="button"
            onClick={() => insertTemplate5W1H('description')}
            className="text-[12px] text-[#737373] underline underline-offset-2 transition-colors hover:text-[#10b981]"
          >
            5W1H 템플릿 삽입
          </button>
        </div>
        <textarea
          value={form.description}
          onChange={e => updateField('description', e.target.value)}
          rows={3}
          placeholder="통제항목에 대한 상세 설명 (5W1H 템플릿 활용 가능)"
          className={`${FIELD_CLASS} resize-y`}
        />
        <p className="mt-0.5 text-right font-mono text-[12px] text-[#9c9c9c]">{form.description.length}자</p>
      </div>

      {/* 요구사항 */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">인증기준 요구사항</label>
          <button
            type="button"
            onClick={() => insertTemplate5W1H('requirement')}
            className="text-[12px] text-[#737373] underline underline-offset-2 transition-colors hover:text-[#10b981]"
          >
            5W1H 템플릿 삽입
          </button>
        </div>
        <textarea
          value={form.requirement}
          onChange={e => updateField('requirement', e.target.value)}
          rows={3}
          placeholder="KISA ISMS-P 인증 기준 상세 요구사항"
          className={`${FIELD_CLASS} resize-y`}
        />
      </div>

      {/* 주요 확인사항 */}
      <div>
        <label className={LABEL_CLASS}>주요 확인사항 (keyChecks)</label>
        <textarea
          value={form.keyChecks}
          onChange={e => updateField('keyChecks', e.target.value)}
          rows={2}
          placeholder="진단 시 확인해야 할 주요 사항 (줄바꿈으로 구분)"
          className={`${FIELD_CLASS} resize-y`}
        />
      </div>
    </div>
  );
}
