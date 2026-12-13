'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

// ============================================================
// Types
// ============================================================
interface ManualRecord {
  id: string; title: string; domain: string | null; area: string | null; status: string;
  version: string; approvedBy: string | null; createdAt: string; updatedAt: string;
  user: { id: string; name: string | null; email: string | null; company: string | null };
  approver?: { id: string; name: string | null; email: string | null } | null;
}

interface GapAnalysisRecord {
  id: string; userId: string; complianceItemId: string; year: number; status: string;
  operationStatus?: string | null; certType?: string | null; operationDetail?: string | null;
  relatedDocs?: string | null; evidenceRecords?: string | null; score: number;
  managerName?: string | null; reviewDate?: string | null;
  createdAt: string; updatedAt: string;
  user: { id: string; name: string | null; email: string | null };
  complianceItem?: { id: string; code: string; domain: string; area: string; title: string } | null;
}

interface FinalizationRecord {
  id: string;
  userId: string;
  year: number;
  status: 'in_progress' | 'completed' | 'approved';
  approvedBy: string | null;
  approvedAt: string | null;
  approverComment: string | null;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    company: string | null;
  };
}

// ============================================================
// Constants
// ============================================================
const STATUS_STYLES: Record<string, { label: string; color: string }> = {
  draft: { label: '작성중', color: 'border-[#d9dde3] bg-[#f7f7f7] text-[#666666]' },
  submitted: { label: '검토대기', color: 'border-amber-500/40 bg-amber-500/10 text-amber-600' },
  published: { label: '승인', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600' },
  archived: { label: '보관', color: 'border-[#d9dde3] bg-[#f7f7f7] text-[#737373]' },
};

const GAP_STATUS_STYLES: Record<string, { label: string; color: string }> = {
  Y: { label: '준수', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600' },
  P: { label: '부분준수', color: 'border-amber-500/40 bg-amber-500/10 text-amber-600' },
  N: { label: '미준수', color: 'border-[#dc2626]/40 bg-[#dc2626]/10 text-[#dc2626]' },
  NA: { label: '해당없음', color: 'border-[#d9dde3] bg-[#f7f7f7] text-[#737373]' },
};

const FINALIZATION_STATUS_STYLES: Record<string, { label: string; color: string }> = {
  in_progress: { label: '진행중', color: 'border-[#d9dde3] bg-[#f7f7f7] text-[#666666]' },
  completed: { label: '완료됨', color: 'border-amber-500/40 bg-amber-500/10 text-amber-600' },
  approved: { label: '승인됨', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600' },
};

const TABLE_HEAD = 'border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]';
const TH = 'px-3 py-2.5 font-normal';
const ROW = 'border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]';
const SMALL_SELECT = 'border border-[#e2e8f0] bg-transparent px-1.5 py-1 text-[12px] text-[#1a1a1a] focus:border-[#10b981] focus:outline-none [&>option]:bg-white';
const SMALL_INPUT = 'border border-[#e2e8f0] bg-transparent px-1.5 py-1 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none';

const filterButtonClass = (active: boolean) =>
  `border px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${
    active
      ? 'border-[#10b981] bg-[#10b981] text-white'
      : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'
  }`;

// ============================================================
// Main Component
// ============================================================
export default function AdminManualsPage() {
  const [activeTab, setActiveTab] = useState<'manuals' | 'gap' | 'finalization'>('manuals');
  const [manuals, setManuals] = useState<ManualRecord[]>([]);
  const [gapAnalyses, setGapAnalyses] = useState<GapAnalysisRecord[]>([]);
  const [finalizations, setFinalizations] = useState<FinalizationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Manual editing state
  const [editingManualId, setEditingManualId] = useState<string | null>(null);
  const [editingManualStatus, setEditingManualStatus] = useState('');
  
  // Gap analysis editing state
  const [editingGapId, setEditingGapId] = useState<string | null>(null);
  const [editingGapStatus, setEditingGapStatus] = useState('');

  // Finalization editing state
  const [editingFinalizationId, setEditingFinalizationId] = useState<string | null>(null);
  const [editingFinalizationForm, setEditingFinalizationForm] = useState({
    status: '',
    approvedBy: '',
    approverComment: '',
  });

  // loadData is re-created each render; this effect intentionally re-runs only when the tab changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadData(); }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'manuals') {
        const res = await fetch('/api/admin/isms-specs');
        if (res.ok) {
          const data = await res.json();
          setManuals(data.manuals || []);
        }
      } else if (activeTab === 'gap') {
        const res = await fetch('/api/admin?tab=overview');
        if (res.ok) {
          const data = await res.json();
          setGapAnalyses(data.overview?.gapAnalyses || []);
        }
      } else if (activeTab === 'finalization') {
        const res = await fetch('/api/admin/finalize');
        if (res.ok) {
          const data = await res.json();
          setFinalizations(data.finalizations || []);
        }
      }
    } catch (error) {
      console.error('[Data Load Error]', error);
    }
    setLoading(false);
  };

  const filteredManuals = manuals.filter((m) => {
    if (statusFilter && m.status !== statusFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        m.title.toLowerCase().includes(query) ||
        m.user?.name?.toLowerCase().includes(query) ||
        m.user?.email?.toLowerCase().includes(query) ||
        m.domain?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const filteredGapAnalyses = gapAnalyses.filter((g) => {
    if (statusFilter && g.status !== statusFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        g.complianceItem?.title?.toLowerCase().includes(query) ||
        g.user?.name?.toLowerCase().includes(query) ||
        g.user?.email?.toLowerCase().includes(query) ||
        g.complianceItem?.code?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const filteredFinalizations = finalizations.filter((f) => {
    if (statusFilter && f.status !== statusFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        f.user?.name?.toLowerCase().includes(query) ||
        f.user?.email?.toLowerCase().includes(query) ||
        f.user?.company?.toLowerCase().includes(query) ||
        f.approvedBy?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Manual handlers
  const handleUpdateManualStatus = async (manualId: string) => {
    try {
      const res = await fetch('/api/admin/isms-specs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: manualId, status: editingManualStatus }),
      });
      if (res.ok) { setEditingManualId(null); loadData(); }
    } catch (error) { console.error('Failed to update manual status', error); }
  };

  const handleDeleteManual = async (manualId: string) => {
    if (!confirm('정말 이 운영명세서를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?manualId=${manualId}`, { method: 'DELETE' });
      if (res.ok) loadData();
    } catch (error) { console.error("[SilentError]", error); }
  };

  // Gap analysis handlers
  const handleUpdateGapStatus = async (gapId: string) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateGapAnalysis', gapId, status: editingGapStatus }),
      });
      if (res.ok) { setEditingGapId(null); loadData(); }
    } catch (error) { console.error('Failed to update gap status', error); }
  };

  const handleDeleteGap = async (gapId: string) => {
    if (!confirm('정말 이 갭분석 내역을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?gapId=${gapId}`, { method: 'DELETE' });
      if (res.ok) loadData();
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleUpdateFinalization = async (finalizationId: string) => {
    try {
      const res = await fetch('/api/admin/finalize', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: finalizationId,
          status: editingFinalizationForm.status,
          approvedBy: editingFinalizationForm.approvedBy || undefined,
          approverComment: editingFinalizationForm.approverComment || undefined,
        }),
      });
      if (res.ok) {
        setEditingFinalizationId(null);
        loadData();
      }
    } catch (error) { console.error('Failed to update finalization', error); }
  };

  const handleDeleteFinalization = async (finalizationId: string) => {
    if (!confirm('정말 이 최종결제 기록을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/finalize?id=${finalizationId}`, { method: 'DELETE' });
      if (res.ok) loadData();
    } catch (error) { console.error("[SilentError]", error); }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Manuals</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">운영명세서&갭분석 관리</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="검색..."
            className="h-9 w-48 border border-[#e2e8f0] bg-transparent px-3 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none"
          />
          <Button variant="outline" size="sm" onClick={loadData}>
            <svg className="mr-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            새로고침
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#e2e8f0] pb-2">
        <button
          onClick={() => { setActiveTab('manuals'); setStatusFilter(''); setSearchQuery(''); }}
          className={filterButtonClass(activeTab === 'manuals')}
        >
          운영명세서 ({manuals.length})
        </button>
        <button
          onClick={() => { setActiveTab('gap'); setStatusFilter(''); setSearchQuery(''); }}
          className={filterButtonClass(activeTab === 'gap')}
        >
          갭분석 ({gapAnalyses.length})
        </button>
        <button
          onClick={() => { setActiveTab('finalization'); setStatusFilter(''); setSearchQuery(''); }}
          className={filterButtonClass(activeTab === 'finalization')}
        >
          최종결제 ({finalizations.length})
        </button>
      </div>

      {/* Status Filters */}
      <div className="flex flex-wrap gap-2">
        {activeTab === 'manuals' && (
          <>
            <button
              onClick={() => setStatusFilter('')}
              className={filterButtonClass(statusFilter === '')}
            >
              전체
            </button>
            {Object.entries(STATUS_STYLES).map(([key, value]) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={filterButtonClass(statusFilter === key)}
              >
                {value.label}
              </button>
            ))}
          </>
        )}
        {activeTab === 'gap' && (
          <>
            <button
              onClick={() => setStatusFilter('')}
              className={filterButtonClass(statusFilter === '')}
            >
              전체
            </button>
            {Object.entries(GAP_STATUS_STYLES).map(([key, value]) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={filterButtonClass(statusFilter === key)}
              >
                {value.label}
              </button>
            ))}
          </>
        )}
        {activeTab === 'finalization' && (
          <>
            <button
              onClick={() => setStatusFilter('')}
              className={filterButtonClass(statusFilter === '')}
            >
              전체
            </button>
            {Object.entries(FINALIZATION_STATUS_STYLES).map(([key, value]) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={filterButtonClass(statusFilter === key)}
              >
                {value.label}
              </button>
            ))}
          </>
        )}
      </div>

      {/* Content */}
      {activeTab === 'manuals' ? (
        <Card>
          <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">
            운영명세서 목록 ({filteredManuals.length}건)
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[12px]">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th className={TH}>이용자</th>
                  <th className={TH}>제목</th>
                  <th className={TH}>도메인</th>
                  <th className={TH}>상태</th>
                  <th className={TH}>버전</th>
                  <th className={TH}>생성일</th>
                  <th className={TH}>관리</th>
                </tr>
              </thead>
              <tbody>
                {filteredManuals.map((manual) => (
                  <tr key={manual.id} className={ROW}>
                    <td className="px-3 py-2.5">
                      <div>
                        <p className="font-medium text-[#1a1a1a]">{manual.user?.name || manual.user?.company || '-'}</p>
                        <p className="text-[12px] text-[#888888]">{manual.user?.email}</p>
                      </div>
                    </td>
                    <td className="break-keep px-3 py-2.5 font-medium text-[#1a1a1a]">{manual.title}</td>
                    <td className="px-3 py-2.5 text-[#737373]">{manual.domain || '-'}</td>
                    <td className="px-3 py-2.5">
                      {editingManualId === manual.id ? (
                        <select
                          value={editingManualStatus}
                          onChange={(e) => setEditingManualStatus(e.target.value)}
                          className={SMALL_SELECT}
                        >
                          <option value="draft">작성중</option>
                          <option value="submitted">검토대기</option>
                          <option value="published">승인</option>
                          <option value="archived">보관</option>
                        </select>
                      ) : (
                        <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${STATUS_STYLES[manual.status]?.color || 'border-[#d9dde3] bg-[#f7f7f7] text-[#737373]'}`}>
                          {STATUS_STYLES[manual.status]?.label || manual.status}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[12px] text-[#737373]">v{manual.version}</td>
                    <td className="px-3 py-2.5 text-[#737373]">
                      {new Date(manual.createdAt).toLocaleDateString('ko-KR')}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-1">
                        {editingManualId === manual.id ? (
                          <>
                            <Button variant="primary" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleUpdateManualStatus(manual.id)}>저장</Button>
                            <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={() => setEditingManualId(null)}>취소</Button>
                          </>
                        ) : (
                          <>
                            <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]"
                              onClick={() => { setEditingManualId(manual.id); setEditingManualStatus(manual.status); }}>수정</Button>
                            <Button variant="danger" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleDeleteManual(manual.id)}>삭제</Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredManuals.length === 0 && (
              <div className="py-8 text-center text-[12px] text-[#888888]">운영명세서가 없습니다.</div>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">
            갭분석 내역 ({filteredGapAnalyses.length}건)
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[12px]">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th className={TH}>이용자</th>
                  <th className={TH}>통제항목</th>
                  <th className={TH}>상태</th>
                  <th className={TH}>점수</th>
                  <th className={TH}>년도</th>
                  <th className={TH}>생성일</th>
                  <th className={TH}>관리</th>
                </tr>
              </thead>
              <tbody>
                {filteredGapAnalyses.map((gap) => (
                  <tr key={gap.id} className={ROW}>
                    <td className="px-3 py-2.5">
                      <div>
                        <p className="font-medium text-[#1a1a1a]">{gap.user?.name || '-'}</p>
                        <p className="text-[12px] text-[#888888]">{gap.user?.email}</p>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div>
                        <p className="break-keep font-medium text-[#1a1a1a]">{gap.complianceItem?.title || '-'}</p>
                        <p className="font-mono text-[12px] text-[#888888]">{gap.complianceItem?.code || '-'}</p>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {editingGapId === gap.id ? (
                        <select
                          value={editingGapStatus}
                          onChange={(e) => setEditingGapStatus(e.target.value)}
                          className={SMALL_SELECT}
                        >
                          <option value="Y">준수</option>
                          <option value="P">부분준수</option>
                          <option value="N">미준수</option>
                          <option value="NA">해당없음</option>
                        </select>
                      ) : (
                        <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${GAP_STATUS_STYLES[gap.status]?.color || 'border-[#d9dde3] bg-[#f7f7f7] text-[#737373]'}`}>
                          {GAP_STATUS_STYLES[gap.status]?.label || gap.status}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[12px] text-[#737373]">{gap.score}</td>
                    <td className="px-3 py-2.5 text-[#737373]">{gap.year}</td>
                    <td className="px-3 py-2.5 text-[#737373]">
                      {new Date(gap.createdAt).toLocaleDateString('ko-KR')}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-1">
                        {editingGapId === gap.id ? (
                          <>
                            <Button variant="primary" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleUpdateGapStatus(gap.id)}>저장</Button>
                            <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={() => setEditingGapId(null)}>취소</Button>
                          </>
                        ) : (
                          <>
                            <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]"
                              onClick={() => { setEditingGapId(gap.id); setEditingGapStatus(gap.status); }}>수정</Button>
                            <Button variant="danger" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleDeleteGap(gap.id)}>삭제</Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredGapAnalyses.length === 0 && (
              <div className="py-8 text-center text-[12px] text-[#888888]">갭분석 내역이 없습니다.</div>
            )}
          </div>
        </Card>
      )}

      {activeTab === 'finalization' && (
        <Card>
          <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">
            최종결제 내역 ({filteredFinalizations.length}건)
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[12px]">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th className={TH}>이용자</th>
                  <th className={TH}>년도</th>
                  <th className={TH}>상태</th>
                  <th className={TH}>승인자</th>
                  <th className={TH}>승인일</th>
                  <th className={TH}>코멘트</th>
                  <th className={TH}>관리</th>
                </tr>
              </thead>
              <tbody>
                {filteredFinalizations.map((finalization) => (
                  <tr key={finalization.id} className={ROW}>
                    <td className="px-3 py-2.5">
                      <div>
                        <p className="font-medium text-[#1a1a1a]">{finalization.user?.name || '-'}</p>
                        <p className="text-[12px] text-[#888888]">{finalization.user?.email}</p>
                        {finalization.user?.company && (
                          <p className="text-[12px] text-[#9c9c9c]">{finalization.user.company}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[12px] text-[#737373]">{finalization.year}</td>
                    <td className="px-3 py-2.5">
                      {editingFinalizationId === finalization.id ? (
                        <select
                          value={editingFinalizationForm.status}
                          onChange={(e) => setEditingFinalizationForm({ ...editingFinalizationForm, status: e.target.value })}
                          className={SMALL_SELECT}
                        >
                          <option value="in_progress">진행중</option>
                          <option value="completed">완료됨</option>
                          <option value="approved">승인됨</option>
                        </select>
                      ) : (
                        <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${FINALIZATION_STATUS_STYLES[finalization.status]?.color || 'border-[#d9dde3] bg-[#f7f7f7] text-[#737373]'}`}>
                          {FINALIZATION_STATUS_STYLES[finalization.status]?.label || finalization.status}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {editingFinalizationId === finalization.id ? (
                        <input
                          type="text"
                          value={editingFinalizationForm.approvedBy}
                          onChange={(e) => setEditingFinalizationForm({ ...editingFinalizationForm, approvedBy: e.target.value })}
                          className={`${SMALL_INPUT} w-24`}
                          placeholder="승인자"
                        />
                      ) : (
                        <span className="text-[#737373]">{finalization.approvedBy || '-'}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-[#737373]">
                      {finalization.approvedAt ? new Date(finalization.approvedAt).toLocaleDateString('ko-KR') : '-'}
                    </td>
                    <td className="px-3 py-2.5">
                      {editingFinalizationId === finalization.id ? (
                        <input
                          type="text"
                          value={editingFinalizationForm.approverComment}
                          onChange={(e) => setEditingFinalizationForm({ ...editingFinalizationForm, approverComment: e.target.value })}
                          className={`${SMALL_INPUT} w-32`}
                          placeholder="코멘트"
                        />
                      ) : (
                        <span className="block max-w-[120px] truncate text-[#737373]">{finalization.approverComment || '-'}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-1">
                        {editingFinalizationId === finalization.id ? (
                          <>
                            <Button variant="primary" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleUpdateFinalization(finalization.id)}>저장</Button>
                            <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={() => setEditingFinalizationId(null)}>취소</Button>
                          </>
                        ) : (
                          <>
                            <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]"
                              onClick={() => {
                                setEditingFinalizationId(finalization.id);
                                setEditingFinalizationForm({
                                  status: finalization.status,
                                  approvedBy: finalization.approvedBy || '',
                                  approverComment: finalization.approverComment || '',
                                });
                              }}>수정</Button>
                            <Button variant="danger" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleDeleteFinalization(finalization.id)}>삭제</Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredFinalizations.length === 0 && (
              <div className="py-8 text-center text-[12px] text-[#888888]">최종결제 내역이 없습니다.</div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
