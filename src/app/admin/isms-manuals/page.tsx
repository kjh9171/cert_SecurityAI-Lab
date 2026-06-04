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
    '관리체계 수립': 'border-l-blue-500 bg-blue-500/10',
    '보호대책': 'border-l-emerald-500 bg-emerald-500/10',
    '개인정보보호': 'border-l-purple-500 bg-purple-500/10',
  };

  const getDomainColor = (domain: string) => {
    return DOMAIN_COLORS[domain] || 'border-l-slate-500 bg-slate-500/10';
  };

  // ============================================================
  // 렌더링
  // ============================================================
  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-cyan-400">ISMS 통제항목 관리</h1>
          <p className="text-sm text-slate-400 mt-1">
            ISMS-P 인증 기준 통제항목을 관리합니다. (추가/수정/삭제) 
            {pageData && <span className="ml-2 text-slate-500">총 {pageData.total}개 항목</span>}
          </p>
        </div>
        <button
          onClick={() => {
            setForm({ ...INITIAL_FORM });
            setError(null);
            setShowAddModal(true);
          }}
          className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs rounded-lg transition flex items-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          새 통제항목 추가
        </button>
      </div>

      {/* 알림 메시지 */}
      {error && (
        <div className="bg-red-500/15 border border-red-500/25 rounded-xl p-3 text-red-300 text-xs flex justify-between items-center">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300 ml-2">&times;</button>
        </div>
      )}
      {success && (
        <div className="bg-emerald-500/15 border border-emerald-500/25 rounded-xl p-3 text-emerald-300 text-xs flex justify-between items-center">
          <span>{success}</span>
          <button onClick={() => setSuccess(null)} className="text-emerald-400 hover:text-emerald-300 ml-2">&times;</button>
        </div>
      )}

      {/* 도메인별 통계 */}
      {pageData?.domains && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {pageData.domains.map(d => (
            <div
              key={d.domain}
              className={`rounded-xl p-4 border-l-4 cursor-pointer transition ${getDomainColor(d.domain)} ${domainFilter === d.domain ? 'ring-2 ring-cyan-400/50' : 'hover:brightness-110'}`}
              onClick={() => setDomainFilter(domainFilter === d.domain ? '' : d.domain)}
            >
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{d.domain}</div>
              <div className="text-2xl font-extrabold text-white mt-1">{d.count}</div>
              <div className="text-[10px] text-slate-500">개 통제항목</div>
            </div>
          ))}
        </div>
      )}

      {/* 필터 영역 */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          {/* 검색 */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">검색 (코드/제목/설명)</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="통제항목 코드 또는 제목 입력..."
                className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500"
              />
              <button onClick={handleSearch} className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-xs font-bold transition">
                검색
              </button>
            </div>
          </div>

          {/* 도메인 선택 */}
          <div className="w-44">
            <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">도메인</label>
            <select
              value={domainFilter}
              onChange={e => { setDomainFilter(e.target.value); setAreaFilter(''); setPage(1); }}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-cyan-500"
            >
              <option value="">전체 도메인</option>
              {pageData?.domains.map(d => (
                <option key={d.domain} value={d.domain}>{d.domain} ({d.count})</option>
              ))}
            </select>
          </div>

          {/* 영역 선택 */}
          <div className="w-44">
            <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">영역</label>
            <select
              value={areaFilter}
              onChange={e => { setAreaFilter(e.target.value); setPage(1); }}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-cyan-500"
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
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
        {loading ? (
          <div className="text-center py-16 text-slate-400 text-sm">로딩 중...</div>
        ) : !pageData || pageData.controls.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-sm">
            <div className="text-4xl mb-3">📋</div>
            <p>등록된 통제항목이 없습니다.</p>
            <button
              onClick={() => { setForm({ ...INITIAL_FORM }); setShowAddModal(true); }}
              className="mt-3 text-cyan-400 hover:text-cyan-300 text-xs font-bold underline"
            >
              첫 번째 통제항목 추가하기
            </button>
          </div>
        ) : (
          <div>
            {/* 테이블 헤더 */}
            <div className="hidden md:grid grid-cols-12 gap-2 px-5 py-3 bg-slate-900/80 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700/50">
              <div className="col-span-1">코드</div>
              <div className="col-span-1">도메인</div>
              <div className="col-span-2">영역</div>
              <div className="col-span-4">통제항목명</div>
              <div className="col-span-1 text-center">순서</div>
              <div className="col-span-1 text-center">참조</div>
              <div className="col-span-2 text-right">관리</div>
            </div>

            {/* 항목 리스트 */}
            <div className="divide-y divide-slate-700/50">
              {pageData.controls.map((control) => {
                const isExpanded = expandedId === control.id;
                const dc = getDomainColor(control.domain);

                return (
                  <div key={control.id}>
                    {/* 요약 행 */}
                    <div
                      onClick={() => setExpandedId(isExpanded ? null : control.id)}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2 px-5 py-3 text-xs cursor-pointer hover:bg-slate-700/20 transition items-center"
                    >
                      {/* 모바일: 한 줄 표시 */}
                      <div className="md:hidden flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dc.split(' ')[0].replace('border-l-', 'bg-') || 'bg-slate-500'}`} />
                        <span className="font-mono font-bold text-cyan-400">{control.code}</span>
                        <span className="text-slate-300 font-medium truncate flex-1">{control.title}</span>
                        <span className="text-slate-500 text-[10px]">{control.domain.substring(0, 6)}</span>
                      </div>

                      {/* 데스크탑: 그리드 */}
                      <div className="hidden md:flex md:contents items-center">
                        <div className="col-span-1 flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${dc.includes('blue') ? 'bg-blue-400' : dc.includes('emerald') ? 'bg-emerald-400' : 'bg-purple-400'}`} />
                          <span className="font-mono font-bold text-cyan-400">{control.code}</span>
                        </div>
                        <div className="col-span-1 text-slate-400">{control.domain}</div>
                        <div className="col-span-2 text-slate-400 truncate">{control.area}</div>
                        <div className="col-span-4 text-white font-medium truncate">{control.title}</div>
                        <div className="col-span-1 text-center text-slate-500">{control.order}</div>
                        <div className="col-span-1 text-center">
                          <span className="text-[10px] text-slate-500">{control._count.gapAnalyses + control._count.ismsspecs + control._count.evaluations}</span>
                        </div>
                      </div>

                      {/* 관리 버튼 */}
                      <div className="col-span-2 flex justify-end gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEdit(control); }}
                          className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded text-[10px] font-medium transition"
                          title="수정"
                        >
                          ✏️ 수정
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setDeleteTarget(control); setShowDeleteModal(true); }}
                          className="px-2 py-1 bg-red-900/30 hover:bg-red-800/50 text-red-300 rounded text-[10px] font-medium transition"
                          title="삭제"
                        >
                          🗑️ 삭제
                        </button>
                        <button className="px-2 py-1 text-slate-500 hover:text-slate-300 transition">
                          <svg className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* 상세 패널 */}
                    {isExpanded && (
                      <div className="px-5 pb-4 pt-2 bg-slate-900/40 border-t border-slate-700/30 space-y-3 text-xs">
                        {control.description && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-500 block mb-0.5">설명</span>
                            <div className="p-2 bg-slate-900/60 border border-slate-700 rounded text-slate-300 whitespace-pre-wrap leading-relaxed">{control.description}</div>
                          </div>
                        )}
                        {control.requirement && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-500 block mb-0.5">요구사항</span>
                            <div className="p-2 bg-slate-900/60 border border-slate-700 rounded text-slate-300 whitespace-pre-wrap leading-relaxed">{control.requirement}</div>
                          </div>
                        )}
                        {control.objective && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-500 block mb-0.5">목적</span>
                            <div className="text-slate-400">{control.objective}</div>
                          </div>
                        )}
                        {control.keyChecks && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-500 block mb-0.5">주요 확인사항</span>
                            <div className="p-2 bg-cyan-900/20 border border-cyan-700/30 rounded text-cyan-300 whitespace-pre-wrap">{control.keyChecks}</div>
                          </div>
                        )}
                        {!control.description && !control.requirement && !control.objective && !control.keyChecks && (
                          <p className="text-slate-500 text-center py-2">상세 정보가 등록되지 않았습니다. ✏️ 수정하여 정보를 입력하세요.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 페이지네이션 */}
            {pageData.totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-slate-700/50 bg-slate-900/50">
                <span className="text-[10px] text-slate-500">
                  {pageData.total}개 중 {(page - 1) * pageData.limit + 1}-{Math.min(page * pageData.limit, pageData.total)} 표시
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 text-slate-300 rounded text-[10px] font-bold transition"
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
                        className={`px-2.5 py-1 rounded text-[10px] font-bold transition ${page === p ? 'bg-cyan-500 text-black' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                      >
                        {p}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setPage(p => Math.min(pageData.totalPages, p + 1))}
                    disabled={page >= pageData.totalPages}
                    className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 text-slate-300 rounded text-[10px] font-bold transition"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowAddModal(false)}>
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">새 통제항목 추가</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white text-xl">&times;</button>
            </div>

            <FormFields
              form={form}
              setForm={setForm}
              onDomainChange={handleDomainChange}
              insertTemplate5W1H={insertTemplate5W1H}
              isEdit={false}
            />

            <div className="flex gap-3 mt-6 pt-4 border-t border-slate-700">
              <button onClick={() => setShowAddModal(false)} className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-xs font-bold transition">
                취소
              </button>
              <button onClick={handleAdd} disabled={saving} className="flex-1 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black rounded-lg text-xs font-bold transition disabled:opacity-50">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowEditModal(false)}>
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-white">통제항목 수정</h2>
                <p className="text-xs text-slate-400 mt-0.5">{editTarget.code} - {editTarget.title}</p>
              </div>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-white text-xl">&times;</button>
            </div>

            <FormFields
              form={form}
              setForm={setForm}
              onDomainChange={handleDomainChange}
              insertTemplate5W1H={insertTemplate5W1H}
              isEdit={true}
            />

            <div className="flex gap-3 mt-6 pt-4 border-t border-slate-700">
              <button onClick={() => setShowEditModal(false)} className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-xs font-bold transition">
                취소
              </button>
              <button onClick={handleSaveEdit} disabled={saving} className="flex-1 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black rounded-lg text-xs font-bold transition disabled:opacity-50">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowDeleteModal(false)}>
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">통제항목 삭제</h3>
              <p className="text-sm text-slate-400">
                <strong className="text-white">{deleteTarget.code}</strong> - {deleteTarget.title}
              </p>
              <p className="text-xs text-red-400 mt-2">이 작업은 되돌릴 수 없습니다.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteModal(false)} className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-xs font-bold transition">
                취소
              </button>
              <button onClick={handleDeleteConfirm} disabled={saving} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold transition disabled:opacity-50">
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
          <label className="block text-[10px] font-bold text-slate-400 mb-1">통제항목 코드 *</label>
          <input
            type="text"
            value={form.code}
            onChange={e => updateField('code', e.target.value)}
            placeholder="예: 1.1.1, 2.3.4"
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500"
            readOnly={isEdit}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-1">정렬 순서</label>
          <input
            type="number"
            value={form.order}
            onChange={e => updateField('order', parseInt(e.target.value) || 0)}
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* 도메인 */}
      <div>
        <label className="block text-[10px] font-bold text-slate-400 mb-1">도메인 *</label>
        <div className="flex gap-1.5 flex-wrap">
          {DOMAIN_PRESETS.map(d => (
            <button
              key={d}
              type="button"
              onClick={() => onDomainChange(d)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition ${
                form.domain === d
                  ? 'bg-cyan-500 text-black'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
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
            className="flex-1 min-w-[100px] bg-slate-900 border border-slate-600 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* 영역 */}
      <div>
        <label className="block text-[10px] font-bold text-slate-400 mb-1">영역 *</label>
        {form.domain && AREA_PRESETS[form.domain] ? (
          <div className="flex gap-1.5 flex-wrap">
            {AREA_PRESETS[form.domain].map(a => (
              <button
                key={a}
                type="button"
                onClick={() => updateField('area', a)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-medium transition ${
                  form.area === a
                    ? 'bg-cyan-500 text-black'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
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
              className="flex-1 min-w-[100px] bg-slate-900 border border-slate-600 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500"
            />
          </div>
        ) : (
          <input
            type="text"
            value={form.area}
            onChange={e => updateField('area', e.target.value)}
            placeholder="먼저 도메인을 선택하거나 직접 입력"
            className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500"
          />
        )}
      </div>

      {/* 제목 */}
      <div>
        <label className="block text-[10px] font-bold text-slate-400 mb-1">통제항목명 *</label>
        <input
          type="text"
          value={form.title}
          onChange={e => updateField('title', e.target.value)}
          placeholder="통제항목의 이름을 입력하세요"
          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500"
        />
      </div>

      {/* 목적 */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label className="text-[10px] font-bold text-slate-400">목적</label>
        </div>
        <textarea
          value={form.objective}
          onChange={e => updateField('objective', e.target.value)}
          rows={2}
          placeholder="해당 통제항목의 목적을 입력하세요"
          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500 resize-y"
        />
      </div>

      {/* 설명 */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label className="text-[10px] font-bold text-slate-400">설명</label>
          <button
            type="button"
            onClick={() => insertTemplate5W1H('description')}
            className="text-[10px] text-cyan-400 hover:text-cyan-300 underline"
          >
            📋 5W1H 템플릿 삽입
          </button>
        </div>
        <textarea
          value={form.description}
          onChange={e => updateField('description', e.target.value)}
          rows={3}
          placeholder="통제항목에 대한 상세 설명 (5W1H 템플릿 활용 가능)"
          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500 resize-y"
        />
        <p className="text-[10px] text-slate-500 text-right mt-0.5">{form.description.length}자</p>
      </div>

      {/* 요구사항 */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label className="text-[10px] font-bold text-slate-400">인증기준 요구사항</label>
          <button
            type="button"
            onClick={() => insertTemplate5W1H('requirement')}
            className="text-[10px] text-cyan-400 hover:text-cyan-300 underline"
          >
            📋 5W1H 템플릿 삽입
          </button>
        </div>
        <textarea
          value={form.requirement}
          onChange={e => updateField('requirement', e.target.value)}
          rows={3}
          placeholder="KISA ISMS-P 인증 기준 상세 요구사항"
          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500 resize-y"
        />
      </div>

      {/* 주요 확인사항 */}
      <div>
        <label className="block text-[10px] font-bold text-slate-400 mb-1">주요 확인사항 (keyChecks)</label>
        <textarea
          value={form.keyChecks}
          onChange={e => updateField('keyChecks', e.target.value)}
          rows={2}
          placeholder="진단 시 확인해야 할 주요 사항 (줄바꿈으로 구분)"
          className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500 resize-y"
        />
      </div>
    </div>
  );
}
