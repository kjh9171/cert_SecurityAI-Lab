'use client';

export const dynamic = 'force-dynamic';

import { useState, useCallback, useEffect } from 'react';
import Link from '@/lib/router-link';
import { useSession } from '@/lib/auth-client';
import { ToastProvider, useToast } from './components/Toast';
import { StatCards } from './components/StatCards';
import { SummaryTab } from './components/SummaryTab';
import { DetailTab } from './components/DetailTab';
import { ManualTab } from './components/ManualTab';
import { ControlManagementModal } from './components/ControlManagementModal';
import { PlanUpgradePrompt } from '@/components/monetization/PlanUpgradePrompt';
import { PageHeader } from '@/components/ui/PageHeader';
import { SoaWorkspacePanel } from '@/components/security/SoaWorkspacePanel';
import { EmptyState } from '@/components/ui/EmptyState';
import type { ComplianceItem, GapData, GapSummary, Finalization, FilterStatus, ChartDataPoint } from './components/types';

// ============================================================
// 메인 컴포넌트 (ToastProvider 래퍼)
// ============================================================
export default function GapAnalysisPage() {
  return (
    <ToastProvider>
      <GapAnalysis />
    </ToastProvider>
  );
}

// ============================================================
// Gap 분석 메인 컴포넌트
// ============================================================
function GapAnalysis() {
  const { showToast } = useToast();
  const { data: sessionData } = useSession();
  const userRole = sessionData?.user?.role || 'USER';

  // 공통 상태
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [activeTab, setActiveTab] = useState<'summary' | 'detail' | 'manual'>('summary');
  const [showControlModal, setShowControlModal] = useState(false);
  const [creatingYear, setCreatingYear] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('all');

  // Gap 데이터
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [summary, setSummary] = useState<GapSummary | null>(null);
  const [finalization, setFinalization] = useState<Finalization | null>(null);

  // 통계 데이터
  const [, setStats] = useState({
    total: 0,
    completed: 0,
    pending: 0,
    unassessed: 0,
    complianceRate: 0,
  });

  // 차트 데이터
  const [, setChartData] = useState({
    domainData: [] as ChartDataPoint[],
    yearComparison: [] as ChartDataPoint[],
    multiYearData: {} as Record<number, ChartDataPoint[]>,
    complianceByDomain: [] as ChartDataPoint[],
    trendData: [] as ChartDataPoint[],
  });

  // 데이터 처리 및 통계 계산
  useEffect(() => {
    if (items.length > 0) {
      const total = items.length;
      const completed = items.filter(item => item.gap?.status === 'Y').length;
      const pending = items.filter(item => item.gap?.status === 'P').length;
      const unassessed = items.filter(item => !item.gap?.status).length;
      const complianceRate = total > 0 ? Math.round((completed / total) * 100) : 0;

      setStats({ total, completed, pending, unassessed, complianceRate });

      const domainMap = new Map<string, { total: number; completed: number }>();
      items.forEach(item => {
        if (!domainMap.has(item.domain)) {
          domainMap.set(item.domain, { total: 0, completed: 0 });
        }
        const domain = domainMap.get(item.domain)!;
        domain.total++;
        if (item.gap?.status === 'Y') domain.completed++;
      });

      const CHART_COLORS = ['var(--accent-cyan)', 'var(--accent-cyan)', 'var(--accent-yellow)', 'var(--accent-purple)', 'var(--accent-rose)', 'var(--accent-blue)'];

      const domainData = Array.from(domainMap.entries()).map(([domain, stats], idx) => ({
        name: domain,
        domain,
        value: Math.round((stats.completed / stats.total) * 100),
        count: stats.total,
        completed: stats.completed,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }));

      const currentYear = new Date().getFullYear();
      const yearComparison = [
        { name: `${currentYear - 2}년`, domain: '전체', value: availableYears.includes(currentYear - 2) ? complianceRate : 0, color: 'var(--accent-yellow)' },
        { name: `${currentYear - 1}년`, domain: '전체', value: availableYears.includes(currentYear - 1) ? complianceRate : 0, color: 'var(--accent-cyan)' },
        { name: `${currentYear}년`, domain: '전체', value: complianceRate, color: 'var(--accent-cyan)' },
      ];

      // Load real multi-year data from API (no simulated data)
      const multiYearData: Record<number, ChartDataPoint[]> = {};
      multiYearData[currentYear] = domainData;

      const complianceByDomain = domainData;

      setChartData({
        domainData,
        yearComparison,
        multiYearData: Object.keys(multiYearData).length > 1 ? multiYearData : { [currentYear]: domainData },
        complianceByDomain,
        trendData: yearComparison,
      });
    }
  }, [items, availableYears]);

  // ============================================================
  // 데이터 로딩 (unified-view API)
  // showLoading=false: 저장 후 백그라운드 갱신 (로딩 스피너 없음)
  // ============================================================
  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(`/api/unified-view?year=${year}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!res.ok) {
        throw new Error('데이터 로딩 실패');
      }
      const data = await res.json();
      if (data.gapSummary) setSummary(data.gapSummary);
      if (data.gapDetail) setItems(data.gapDetail);
      if (data.gapSummary?.years?.length > 0) {
        setAvailableYears(data.gapSummary.years);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : '데이터 로딩 중 오류가 발생했습니다.';
      if (showLoading) {
        setError(errorMessage);
        showToast(errorMessage, 'danger');
      }
      // showLoading=false(배경 갱신)에서도 오류를 호출자에게 전파
      if (!showLoading) throw err;
    } finally {
      if (showLoading) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- showToast comes from context and is not a stable reference; adding it would re-trigger data loading
  }, [year]);

  // Finalization 데이터 로딩
  const loadFinalization = useCallback(async () => {
    try {
      const res = await fetch(`/api/manual/finalize?year=${year}`);
      if (res.ok) {
        const data = await res.json();
        if (data.finalization) setFinalization(data.finalization);
      }
    } catch { /* ignore */ }
  }, [year]);

  // 데이터 자동 로딩 (연도 변경 시 + 초기 로드)
  useEffect(() => {
    loadData();
    loadFinalization();
  }, [loadData, loadFinalization]);

  // ============================================================
  // 연도 생성
  // ============================================================
  const handleCreateYear = async () => {
    const nextYear = new Date().getFullYear() + 1;
    const targetYear = window.prompt(`추가할 연도를 입력하세요 (최대: ${nextYear}년)`, String(nextYear));
    if (!targetYear) return;

    const yearNum = parseInt(targetYear);
    if (isNaN(yearNum) || yearNum < 2020 || yearNum > nextYear) {
      showToast(`${2020} ~ ${nextYear} 사이의 연도를 입력해주세요.`, 'warning');
      return;
    }

    setCreatingYear(true);
    try {
      const res = await fetch('/api/gap/create-year', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: yearNum }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        setYear(yearNum);
        loadData();
      } else {
        showToast(data.message || '연도 생성에 실패했습니다.', 'danger');
      }
    } catch {
      showToast('연도 생성 중 오류가 발생했습니다.', 'danger');
    }
    setCreatingYear(false);
  };

  // ============================================================
  // 갭 분석 항목 저장 (POST /api/gap)
  // ============================================================
  const handleSaveGap = async (itemId: string, formData: Record<string, unknown>) => {
    const res = await fetch('/api/gap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        complianceItemId: itemId,
        year,
        ...formData,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      // 1순위: POST 응답 데이터로 items 로컬 상태 즉시 갱신 (loadData 캐시/지연과 무관)
      if (data.gap) {
        setItems(prev => prev.map(item =>
          item.id === itemId
            ? {
                ...item,
                gap: {
                  id: data.gap.id,
                  status: data.gap.status,
                  operationStatus: data.gap.operationStatus ?? null,
                  certType: data.gap.certType ?? null,
                  operationDetail: data.gap.operationDetail ?? null,
                  relatedDocs: data.gap.relatedDocs ?? null,
                  evidenceRecords: data.gap.evidenceRecords ?? null,
                  evidence: data.gap.evidence ?? null,
                  assessment: data.gap.assessment ?? null,
                  remediation: data.gap.remediation ?? null,
                  relatedEvidence: data.gap.relatedEvidence ?? null,
                  interviewee: data.gap.interviewee ?? null,
                  score: data.gap.score,
                  managerName: data.gap.managerName ?? null,
                  reviewDate: data.gap.reviewDate ?? null,
                },
              }
            : item
        ));
      }
      showToast('저장되었습니다.', 'success');
    } else {
      if (data.upgrade) {
        showToast('Pro 플랜 업그레이드가 필요합니다.', 'warning');
      } else {
        showToast(data.message || '저장에 실패했습니다.', 'danger');
      }
      throw new Error(data.message || '저장에 실패했습니다.');
    }
  };

  // ============================================================
  // 갭 분석 항목 일괄 저장 (PATCH /api/gap)
  // ============================================================
  const handleSaveAllGaps = async (allItems: ComplianceItem[]): Promise<{ ok: boolean; saved: number; failed: number }> => {
    const payload = allItems
      .filter(item => item.gap)
      .map(item => ({
        complianceItemId: item.id,
        status: item.gap!.status || 'Y',
        operationDetail: item.gap!.operationDetail || '',
        certType: item.gap!.certType || 'ISMS 예비인증',
        relatedDocs: item.gap!.relatedDocs || '',
        evidenceRecords: item.gap!.evidenceRecords || '',
        evidence: item.gap!.evidence || '',
        assessment: item.gap!.assessment || '',
        remediation: item.gap!.remediation || '',
        managerName: item.gap!.managerName || '',
      }));

    if (payload.length === 0) return { ok: true, saved: 0, failed: 0 };

    const res = await fetch('/api/gap', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year, items: payload }),
    });
    const data = await res.json();
    if (res.ok && data.gaps) {
      const updatedIds = new Set(data.gaps.map((g: Record<string, unknown>) => g.complianceItemId));
      setItems(prev => prev.map(item =>
        updatedIds.has(item.id)
          ? {
              ...item,
              gap: data.gaps.find((g: Record<string, unknown>) => g.complianceItemId === item.id) as GapData,
            }
          : item
      ));
      return { ok: true, saved: data.saved, failed: data.failed };
    }
    return { ok: false, saved: 0, failed: payload.length };
  };

  // ============================================================
  // Finalization 저장 (POST /api/manual/finalize)
  // ============================================================
  const isFinalized = finalization?.status === 'approved';

  const handleAddApproval = async (approverName: string, approverComment: string) => {
    const res = await fetch('/api/manual/finalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        year,
        status: 'in_progress',
        addApproval: { approverName, approverComment },
      }),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.finalization) setFinalization(data.finalization);
      showToast('승인 추가되었습니다.', 'success');
      loadFinalization();
    } else {
      showToast(data.message || '승인 추가에 실패했습니다.', 'danger');
    }
  };

  const handleFinalize = async (status: string, approverName?: string, approverComment?: string) => {
    const res = await fetch('/api/manual/finalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        year,
        status,
        ...(approverName && approverComment ? { addApproval: { approverName, approverComment } } : {}),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setFinalization(data.finalization);
      showToast('최종 승인이 완료되었습니다.', 'success');
    } else {
      showToast(data.message || '최종 승인에 실패했습니다.', 'danger');
    }
  };

  const handleRevertFinalize = async () => {
    const res = await fetch('/api/manual/finalize', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year }),
    });
    const data = await res.json();
    if (res.ok) {
      setFinalization(data.finalization);
      showToast('최종 승인이 되돌려졌습니다. 이제 수정할 수 있습니다.', 'success');
      loadData(false);
    } else {
      showToast(data.message || '되돌리기에 실패했습니다.', 'danger');
    }
  };

  // ============================================================
  // 커스텀 통제항목 추가 (POST /api/gap/custom-control)
  // ============================================================
  const handleAddCustomControl = async (newItem: Omit<ComplianceItem, 'id' | 'order'>) => {
    const res = await fetch('/api/gap/custom-control', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: newItem.code,
        domain: newItem.domain,
        area: newItem.area,
        title: newItem.title,
        description: newItem.description,
        requirement: newItem.requirement,
        objective: newItem.objective,
        keyChecks: newItem.keyChecks,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast('커스텀 통제항목이 추가되었습니다.', 'success');
      loadData();
    } else {
      if (data.upgrade) {
        showToast('Pro 플랜 업그레이드가 필요합니다.', 'warning');
      } else {
        showToast(data.message || '추가에 실패했습니다.', 'danger');
      }
    }
  };

  // ============================================================
  // 커스텀 통제항목 삭제 (DELETE /api/gap/custom-control)
  // ============================================================
  const handleDeleteCustomControl = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item || !item.code.startsWith('CUSTOM-')) {
      showToast('커스텀 통제항목만 삭제할 수 있습니다.', 'warning');
      return;
    }
    const res = await fetch(`/api/gap/custom-control?code=${encodeURIComponent(item.code)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      showToast('삭제되었습니다.', 'success');
      loadData();
    } else {
      showToast('삭제에 실패했습니다.', 'danger');
    }
  };

  // ============================================================
  // 로딩 상태
  // ============================================================
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border border-hover border-t-white" />
          <p className="text-[13px] font-medium text-secondary">로딩 중...</p>
        </div>
      </div>
    );
  }

  // ============================================================
  // 에러 상태
  // ============================================================
  if (error) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="border border-red-500/30 bg-red-500/[0.06] p-4 text-center">
          <p className="mb-1 text-[13px] font-semibold text-red-600">에러 발생</p>
          <p className="text-[12px] text-secondary">{error}</p>
        </div>
        <button
          onClick={() => loadData()}
          className="w-full border text-accent px-4 py-2 text-[13px] font-medium text-white transition-colors duration-300 hover:text-accent hover:text-accent"
        >
          다시 시도
        </button>
      </div>
    );
  }

  // ============================================================
  // 렌더링 (모바일 반응형)
  // ============================================================
  return (
      <div className="mx-auto max-w-6xl space-y-6 break-keep">
        {sessionData?.user?.plan === 'FREE' && (
          <PlanUpgradePrompt feature="ISMS-P Gap 분석과 운영명세서 관리" planNeeded="PRO" />
        )}
        {/* 헤더 */}
        <PageHeader
          eyebrow="ISMS-P"
          title="갭분석 & 운영명세서"
          description="ISMS-P 갭 분석, 운영 현황, 운영명세서를 통합 관리하세요."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {/* 연도 선택 */}
              <div className="flex items-center gap-2 border border-default bg-white px-2.5 py-1.5">
                <label className="whitespace-nowrap font-mono text-[12px] uppercase tracking-[0.1em] text-muted">연도</label>
                <select
                  value={year}
                  onChange={(e) => { setYear(parseInt(e.target.value)); }}
                  className="bg-transparent text-[12px] font-medium text-secondary outline-none [&>option]:bg-white"
                >
                  {availableYears.length === 0 && <option value={year}>{year}년 (초기)</option>}
                  {availableYears.map((y) => (
                    <option key={y} value={y}>{y}년</option>
                  ))}
                  {!availableYears.includes(year) && <option value={year}>{year}년</option>}
                </select>
              </div>
              <button
                onClick={handleCreateYear}
                disabled={creatingYear}
                className="whitespace-nowrap border border-default px-3 py-2 font-mono text-[12px] uppercase tracking-[0.08em] text-secondary transition-colors duration-300 hover:text-accent/60 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                {creatingYear ? '생성 중...' : '+ 연도 추가'}
              </button>
              <button
                onClick={() => setShowControlModal(true)}
                className="flex items-center gap-1.5 border border-default px-3 py-2 font-mono text-[12px] uppercase tracking-[0.08em] text-secondary transition-colors duration-300 hover:text-accent/60 hover:text-accent sm:whitespace-nowrap"
              >
                <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
                <span className="hidden sm:inline">통제항목 관리</span>
              </button>
            </div>
          }
        >
          {/* 탭 전환 */}
          <div className="flex flex-col gap-1 border border-default bg-white p-1 sm:w-auto sm:flex-row">
            {[
              { key: 'summary', label: 'Gap 분석 요약' },
              { key: 'detail', label: 'Gap 운영현황 작성' },
              { key: 'manual', label: '운영명세서 검토 및 승인' },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key as 'summary' | 'detail' | 'manual')}
                className={`flex-1 px-4 py-2 text-[12px] font-medium transition-colors duration-300 ${
                  activeTab === t.key
                    ? 'bg-hover text-primary'
                    : 'text-safe hover:text-accent/70'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </PageHeader>

        <SoaWorkspacePanel />

        {/* 통계 카드 */}
        <StatCards items={items} activeFilter={activeFilter} onFilterChange={setActiveFilter} />

        {/* 데이터가 없을 때 Empty State */}
        {items.length === 0 && !loading && !error && (
          <div className="border border-default bg-white break-keep">
            <EmptyState
              icon={
                <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              }
              title="갭 분석 데이터가 없습니다"
              description={`${year}년도에 대한 갭 분석 항목이 생성되지 않았습니다. 진단을 먼저 실행하거나 새 연도를 생성해 보세요.`}
              action={
                <Link
                  href="/scan"
                  className="inline-flex items-center gap-1.5 border text-accent text-accent px-4 py-2 text-[13px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-accent"
                >
                  진단 실행하기
                </Link>
              }
              secondaryAction={
                <button
                  onClick={handleCreateYear}
                  disabled={creatingYear}
                  className="inline-flex items-center gap-1.5 border border-default bg-transparent px-4 py-2 text-[13px] font-medium text-secondary transition-colors duration-300 hover:text-accent/60 hover:text-accent disabled:opacity-40"
                >
                  {creatingYear ? '생성 중...' : `${year}년도 생성`}
                </button>
              }
            />
          </div>
        )}

        {/* 탭 컨텐츠 */}
        {activeTab === 'summary' && summary && (
          <SummaryTab summary={summary} items={items} year={year} availableYears={availableYears} />
        )}

{activeTab === 'detail' && (
           <DetailTab
              items={items}
              year={year}
              onSave={handleSaveGap}
              onSaveAll={handleSaveAllGaps}
              showToast={showToast}
              initialFilter={activeFilter}
              isFinalized={isFinalized}
            />
          )}

        {activeTab === 'manual' && (
          <ManualTab
            items={items}
            finalization={finalization}
            onAddApproval={handleAddApproval}
            onFinalize={handleFinalize}
            showToast={showToast}
            userRole={userRole}
            onRevertFinalize={handleRevertFinalize}
          />
        )}

        {/* 통제항목 관리 모달 */}
        <ControlManagementModal
          isOpen={showControlModal}
          onClose={() => setShowControlModal(false)}
          items={items}
          onAdd={handleAddCustomControl}
          onDelete={handleDeleteCustomControl}
          showToast={showToast}
        />
        </div>
      );
    }
