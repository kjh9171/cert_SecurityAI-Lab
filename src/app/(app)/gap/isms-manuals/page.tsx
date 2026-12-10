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

const AREA_PRESETS: Record<string, string[]> = {
  '관리체계 수립': ['1.1 정보보호정책', '1.2 정보보호조직', '1.3 정보자산관리', '1.4 인적보안', '1.5 침해사고관리'],
  '보호대책': ['2.1 정보보호시스템', '2.2 네트워크보안', '2.3 접근제어', '2.4 암호화', '2.5 로그관리', '2.6 백업'],
  '개인정보보호': ['3.1 개인정보수집', '3.2 개인정보이용제공', '3.3 개인정보파기', '3.4 정보주체권리'],
};

const FIELD_CLASS =
  'w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[11px] text-[#333333] outline-none transition-colors placeholder:text-[#9c9c9c] focus:border-[#10b981]';

// ============================================================
// 메인 컴포넌트
// ============================================================
export default function GapIsmsManuals() {
  const [pageData, setPageData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);

  const [domainFilter, setDomainFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editTarget, setEditTarget] = useState<ISMSControl | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ISMSControl | null>(null);
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);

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

      const res = await fetch(`/api/isms-manuals?${params}`);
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

  // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when filters/page change; loadData is recreated each render
  useEffect(() => { loadData(); }, [domainFilter, areaFilter, page]);

  const handleSearch = () => {
    setPage(1);
    loadData();
  };

  const availableAreas = useMemo(() => {
    if (!pageData?.areas) return [];
    if (domainFilter) return pageData.areas[domainFilter] || [];
    return Object.values(pageData.areas).flat();
  }, [pageData, domainFilter]);

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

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
      const res = await fetch('/api/isms-manuals', {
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
      const res = await fetch('/api/isms-manuals', {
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

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/isms-manuals?id=${deleteTarget.id}`, { method: 'DELETE' });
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

  const insertTemplate5W1H = (field: 'description' | 'requirement') => {
    setForm(prev => ({
      ...prev,
      [field]: prev[field] ? prev[field] + '\n\n' + TEMPLATE_5W1H : TEMPLATE_5W1H,
    }));
  };

  const handleDomainChange = (value: string) => {
    setForm(prev => ({
      ...prev,
      domain: value,
      area: '',
    }));
  };

  const DOMAIN_COLORS: Record<string, string> = {
    '관리체계 수립': 'border-l-[#b0b0b0] bg-[#f7f7f7]',
    '보호대책': 'border-l-emerald-500/50 bg-emerald-500/[0.04]',
    '개인정보보호': 'border-l-amber-500/50 bg-amber-500/[0.04]',
  };

  const DOMAIN_DOTS: Record<string, string> = {
    '관리체계 수립': 'bg-[#acacac]',
    '보호대책': 'bg-emerald-400/80',
    '개인정보보호': 'bg-amber-400/80',
  };

  const getDomainColor = (domain: string) => {
    return DOMAIN_COLORS[domain] || 'border-l-[#d9dde3] bg-[#fafafa]';
  };

  const getDomainDot = (domain: string) => {
    return DOMAIN_DOTS[domain] || 'bg-[#cccccc]';
  };

  return (
    <div className="space-y-6 break-keep">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#737373]">
            <span aria-hidden className="inline-block h-[3px] w-[3px] bg-[#acacac]" />
            ISMS-P CONTROLS
          </p>
          <h1 className="text-[1.35rem] font-semibold leading-tight tracking-[-0.02em] text-[#333333]">ISMS 통제항목 관리</h1>
          <p className="mt-1 text-[11px] text-[#7d7d7d]">
            ISMS-P 인증 기준 통제항목을 관리합니다. (추가/수정/삭제) 
            {pageData && <span className="ml-2 font-mono text-[#929292]">총 {pageData.total}개 항목</span>}
          </p>
        </div>
        <button
          onClick={() => {
            setForm({ ...INITIAL_FORM });
            setError(null);
            setShowAddModal(true);
          }}
          className="flex items-center gap-1.5 border border-[#10b981] bg-[#10b981] px-4 py-2 text-[11px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#10b981]"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          새 통제항목 추가
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between border border-red-500/25 bg-red-500/[0.06] p-3 text-[11px] text-red-600">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-2 text-red-600 transition-colors hover:text-red-600">&times;</button>
        </div>
      )}
      {success && (
        <div className="flex items-center justify-between border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-[11px] text-emerald-600">
          <span>{success}</span>
          <button onClick={() => setSuccess(null)} className="ml-2 text-emerald-600 transition-colors hover:text-emerald-600">&times;</button>
        </div>
      )}

      {pageData?.domains && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {pageData.domains.map(d => (
            <div
              key={d.domain}
              className={`cursor-pointer border border-[#e2e8f0] border-l-2 p-4 transition-colors duration-300 ${getDomainColor(d.domain)} ${domainFilter === d.domain ? 'border-[#a3a3a3]' : 'hover:border-[#10b981]/50'}`}
              onClick={() => setDomainFilter(domainFilter === d.domain ? '' : d.domain)}
            >
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">
                <span className={`h-1.5 w-1.5 rounded-full ${getDomainDot(d.domain)}`} />
                {d.domain}
              </div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-[#333333]">{d.count}</div>
              <div className="font-mono text-[10px] text-[#929292]">개 통제항목</div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-3 border border-[#e2e8f0] bg-white p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">검색 (코드/제목/설명)</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="통제항목 코드 또는 제목 입력..."
                className={`${FIELD_CLASS} flex-1`}
              />
              <button onClick={handleSearch} className="border border-[#e2e8f0] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[#555555] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]">
                검색
              </button>
            </div>
          </div>

          <div className="w-44">
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">도메인</label>
            <select
              value={domainFilter}
              onChange={e => { setDomainFilter(e.target.value); setAreaFilter(''); setPage(1); }}
              className={`${FIELD_CLASS} [&>option]:bg-white`}
            >
              <option value="">전체 도메인</option>
              {pageData?.domains.map(d => (
                <option key={d.domain} value={d.domain}>{d.domain} ({d.count})</option>
              ))}
            </select>
          </div>

          <div className="w-44">
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">영역</label>
            <select
              value={areaFilter}
              onChange={e => { setAreaFilter(e.target.value); setPage(1); }}
              className={`${FIELD_CLASS} [&>option]:bg-white`}
            >
              <option value="">전체 영역</option>
              {availableAreas.map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-hidden border border-[#e2e8f0] bg-white">
        {loading ? (
          <div className="py-16 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</div>
        ) : !pageData || pageData.controls.length === 0 ? (
          <div className="py-16 text-center text-[11px] text-[#888888]">
            <div className="mx-auto mb-3 h-8 w-8 border border-[#d9dde3]" />
            <p>등록된 통제항목이 없습니다.</p>
            <button
              onClick={() => { setForm({ ...INITIAL_FORM }); setShowAddModal(true); }}
              className="mt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-[#666666] underline underline-offset-4 transition-colors hover:text-[#10b981]"
            >
              첫 번째 통제항목 추가하기
            </button>
          </div>
        ) : (
          <div>
            <div className="hidden grid-cols-12 gap-2 border-b border-[#e2e8f0] px-5 py-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d] md:grid">
              <div className="col-span-1">코드</div>
              <div className="col-span-1">도메인</div>
              <div className="col-span-2">영역</div>
              <div className="col-span-4">통제항목명</div>
              <div className="col-span-1 text-center">순서</div>
              <div className="col-span-1 text-center">참조</div>
              <div className="col-span-2 text-right">관리</div>
            </div>

            <div className="divide-y divide-[#e2e8f0]">
              {pageData.controls.map((control) => {
                const isExpanded = expandedId === control.id;

                return (
                  <div key={control.id}>
                    <div
                      onClick={() => setExpandedId(isExpanded ? null : control.id)}
                      className="grid cursor-pointer grid-cols-1 items-center gap-2 px-5 py-3 text-[11px] transition-colors hover:bg-[#fafafa] md:grid-cols-12"
                    >
                      <div className="flex items-center gap-2 md:hidden">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${getDomainDot(control.domain)}`} />
                        <span className="font-mono font-semibold text-[#333333]">{control.code}</span>
                        <span className="flex-1 truncate font-medium text-[#555555]">{control.title}</span>
                        <span className="font-mono text-[10px] text-[#929292]">{control.domain.substring(0, 6)}</span>
                      </div>

                      <div className="hidden items-center md:contents">
                        <div className="col-span-1 flex items-center gap-1.5">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${getDomainDot(control.domain)}`} />
                          <span className="font-mono font-semibold text-[#333333]">{control.code}</span>
                        </div>
                        <div className="col-span-1 text-[#6b6b6b]">{control.domain}</div>
                        <div className="col-span-2 truncate text-[#7d7d7d]">{control.area}</div>
                        <div className="col-span-4 truncate font-medium text-[#4a4a4a]">{control.title}</div>
                        <div className="col-span-1 text-center font-mono text-[#929292]">{control.order}</div>
                        <div className="col-span-1 text-center">
                          <span className="font-mono text-[10px] text-[#929292]">{control._count.gapAnalyses + control._count.ismsspecs + control._count.evaluations}</span>
                        </div>
                      </div>

                      <div className="col-span-2 flex justify-end gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEdit(control); }}
                          className="border border-[#e2e8f0] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#666666] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]"
                          title="수정"
                        >
                          수정
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setDeleteTarget(control); setShowDeleteModal(true); }}
                          className="border border-red-500/25 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-red-600/80 transition-colors duration-300 hover:border-red-500/50 hover:text-red-600"
                          title="삭제"
                        >
                          삭제
                        </button>
                        <button className="px-2 py-1 text-[#929292] transition-colors hover:text-[#10b981]/60">
                          <svg className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="space-y-3 border-t border-[#e2e8f0] bg-[#fafafa] px-5 pb-4 pt-3 text-[11px]">
                        {control.description && (
                          <div>
                            <span className="mb-0.5 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#929292]">설명</span>
                            <div className="whitespace-pre-wrap border border-[#e2e8f0] bg-[#fafafa] p-2 leading-relaxed text-[#666666]">{control.description}</div>
                          </div>
                        )}
                        {control.requirement && (
                          <div>
                            <span className="mb-0.5 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#929292]">요구사항</span>
                            <div className="whitespace-pre-wrap border border-[#e2e8f0] bg-[#fafafa] p-2 leading-relaxed text-[#666666]">{control.requirement}</div>
                          </div>
                        )}
                        {control.objective && (
                          <div>
                            <span className="mb-0.5 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#929292]">목적</span>
                            <div className="text-[#6b6b6b]">{control.objective}</div>
                          </div>
                        )}
                        {control.keyChecks && (
                          <div>
                            <span className="mb-0.5 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#929292]">주요 확인사항</span>
                            <div className="whitespace-pre-wrap border border-[#e2e8f0] bg-[#fafafa] p-2 text-[#666666]">{control.keyChecks}</div>
                          </div>
                        )}
                        {!control.description && !control.requirement && !control.objective && !control.keyChecks && (
                          <p className="py-2 text-center text-[#929292]">상세 정보가 등록되지 않았습니다. 수정하여 정보를 입력하세요.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {pageData.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#e2e8f0] px-5 py-3">
                <span className="font-mono text-[10px] text-[#929292]">
                  {pageData.total}개 중 {(page - 1) * pageData.limit + 1}-{Math.min(page * pageData.limit, pageData.total)} 표시
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="border border-[#e2e8f0] px-2.5 py-1 font-mono text-[10px] text-[#666666] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-30"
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
                        className={`px-2.5 py-1 font-mono text-[10px] transition-colors duration-300 ${page === p ? 'bg-[#10b981] text-white' : 'border border-[#e2e8f0] text-[#666666] hover:border-[#10b981]/60 hover:text-[#10b981]'}`}
                      >
                        {p}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setPage(p => Math.min(pageData.totalPages, p + 1))}
                    disabled={page >= pageData.totalPages}
                    className="border border-[#e2e8f0] px-2.5 py-1 font-mono text-[10px] text-[#666666] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    다음 ▶
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setShowAddModal(false)}>
          <div className="mx-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#e2e8f0] bg-white p-6" onClick={e => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-tight text-[#333333]">새 통제항목 추가</h2>
              <button onClick={() => setShowAddModal(false)} className="text-xl text-[#7d7d7d] transition-colors hover:text-[#10b981]">&times;</button>
            </div>

            <FormFields
              form={form}
              setForm={setForm}
              onDomainChange={handleDomainChange}
              insertTemplate5W1H={insertTemplate5W1H}
              isEdit={false}
            />

            <div className="mt-6 flex gap-3 border-t border-[#e2e8f0] pt-4">
              <button onClick={() => setShowAddModal(false)} className="flex-1 border border-[#e2e8f0] px-4 py-2 text-[11px] font-medium text-[#666666] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]">
                취소
              </button>
              <button onClick={handleAdd} disabled={saving} className="flex-1 border border-[#10b981] bg-[#10b981] px-4 py-2 text-[11px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-40">
                {saving ? '저장 중...' : '추가하기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setShowEditModal(false)}>
          <div className="mx-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#e2e8f0] bg-white p-6" onClick={e => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-[#333333]">통제항목 수정</h2>
                <p className="mt-0.5 font-mono text-[10px] text-[#929292]">{editTarget.code} - {editTarget.title}</p>
              </div>
              <button onClick={() => setShowEditModal(false)} className="text-xl text-[#7d7d7d] transition-colors hover:text-[#10b981]">&times;</button>
            </div>

            <FormFields
              form={form}
              setForm={setForm}
              onDomainChange={handleDomainChange}
              insertTemplate5W1H={insertTemplate5W1H}
              isEdit={true}
            />

            <div className="mt-6 flex gap-3 border-t border-[#e2e8f0] pt-4">
              <button onClick={() => setShowEditModal(false)} className="flex-1 border border-[#e2e8f0] px-4 py-2 text-[11px] font-medium text-[#666666] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]">
                취소
              </button>
              <button onClick={handleSaveEdit} disabled={saving} className="flex-1 border border-[#10b981] bg-[#10b981] px-4 py-2 text-[11px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-40">
                {saving ? '저장 중...' : '수정 완료'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setShowDeleteModal(false)}>
          <div className="mx-4 w-full max-w-md border border-[#e2e8f0] bg-white p-6" onClick={e => e.stopPropagation()}>
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-red-500/30">
                <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
              </div>
              <h3 className="mb-2 text-lg font-semibold text-[#333333]">통제항목 삭제</h3>
              <p className="text-[11px] text-[#6b6b6b]">
                <strong className="text-[#4a4a4a]">{deleteTarget.code}</strong> - {deleteTarget.title}
              </p>
              <p className="mt-2 text-[11px] text-red-600">이 작업은 되돌릴 수 없습니다.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteModal(false)} className="flex-1 border border-[#e2e8f0] px-4 py-2 text-[11px] font-medium text-[#666666] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]">
                취소
              </button>
              <button onClick={handleDeleteConfirm} disabled={saving} className="flex-1 border border-red-500/40 bg-red-500/10 px-4 py-2 text-[11px] font-medium text-red-600 transition-colors duration-300 hover:border-red-500 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40">
                {saving ? '처리 중...' : '삭제 확인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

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
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">통제항목 코드 *</label>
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
          <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">정렬 순서</label>
          <input
            type="number"
            value={form.order}
            onChange={e => updateField('order', parseInt(e.target.value) || 0)}
            className={FIELD_CLASS}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">도메인 *</label>
        <div className="flex flex-wrap gap-1.5">
          {DOMAIN_PRESETS.map(d => (
            <button
              key={d}
              type="button"
              onClick={() => onDomainChange(d)}
              className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors duration-300 ${
                form.domain === d
                  ? 'border-[#10b981] bg-[#10b981] text-white'
                  : 'border-[#e2e8f0] text-[#6b6b6b] hover:border-[#10b981]/60 hover:text-[#10b981]'
              }`}
            >
              {d}
            </button>
          ))}
          <input
            type="text"
            value={!DOMAIN_PRESETS.includes(form.domain) ? form.domain : ''}
            onChange={e => updateField('domain', e.target.value)}
            placeholder="직접 입력"
            className={`${FIELD_CLASS} min-w-[100px] flex-1`}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">영역 *</label>
        {form.domain && AREA_PRESETS[form.domain] ? (
          <div className="flex flex-wrap gap-1.5">
            {AREA_PRESETS[form.domain].map(a => (
              <button
                key={a}
                type="button"
                onClick={() => updateField('area', a)}
                className={`border px-3 py-1.5 text-[10px] font-medium transition-colors duration-300 ${
                  form.area === a
                    ? 'border-[#10b981] bg-[#10b981] text-white'
                    : 'border-[#e2e8f0] text-[#6b6b6b] hover:border-[#10b981]/60 hover:text-[#10b981]'
                }`}
              >
                {a}
              </button>
            ))}
            <input
              type="text"
              value={form.area && !(AREA_PRESETS[form.domain] || []).includes(form.area) ? form.area : ''}
              onChange={e => updateField('area', e.target.value)}
              placeholder="직접 입력"
              className={`${FIELD_CLASS} min-w-[100px] flex-1`}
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

      <div>
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">통제항목명 *</label>
        <input
          type="text"
          value={form.title}
          onChange={e => updateField('title', e.target.value)}
          placeholder="통제항목의 이름을 입력하세요"
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">목적</label>
        </div>
        <textarea
          value={form.objective}
          onChange={e => updateField('objective', e.target.value)}
          rows={2}
          placeholder="해당 통제항목의 목적을 입력하세요"
          className={`${FIELD_CLASS} resize-y`}
        />
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">설명</label>
          <button
            type="button"
            onClick={() => insertTemplate5W1H('description')}
            className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#737373] underline underline-offset-4 transition-colors hover:text-[#10b981]"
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
        <p className="mt-0.5 text-right font-mono text-[10px] text-[#9c9c9c]">{form.description.length}자</p>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">인증기준 요구사항</label>
          <button
            type="button"
            onClick={() => insertTemplate5W1H('requirement')}
            className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#737373] underline underline-offset-4 transition-colors hover:text-[#10b981]"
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

      <div>
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">주요 확인사항 (keyChecks)</label>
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
