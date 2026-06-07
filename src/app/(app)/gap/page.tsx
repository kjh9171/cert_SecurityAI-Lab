'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { ToastProvider, useToast } from './components/Toast';
import { StatCards } from './components/StatCards';
import { SummaryTab } from './components/SummaryTab';
import { DetailTab } from './components/DetailTab';
import { ManualTab } from './components/ManualTab';
import { ControlManagementModal } from './components/ControlManagementModal';
import type { ComplianceItem, GapSummary, ManualItem, Finalization } from './components/types';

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
// 실제 갭분석 컴포넌트
// ============================================================
function GapAnalysis() {
  const { showToast } = useToast();

  // 공통 상태
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(new Date().getFullYear());
  const [availableYears, setAvailableYears] = useState<number[]>([new Date().getFullYear()]);
  const [activeTab, setActiveTab] = useState<'summary' | 'detail' | 'manual'>('summary');
  const [showControlModal, setShowControlModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [creatingYear, setCreatingYear] = useState(false);

  // Gap 데이터
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [summary, setSummary] = useState<GapSummary | null>(null);
  const [manuals, setManuals] = useState<ManualItem[]>([]);
  const [finalization, setFinalization] = useState<Finalization | null>(null);

  // ============================================================
  // 데이터 로딩
  // ============================================================
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ year: String(year) });
      const res = await fetch(`/api/unified-view?${params}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.gapSummary) setSummary(data.gapSummary);
        if (data.gapDetail) setItems(data.gapDetail);
        if (data.gapSummary?.years?.length > 0) {
          setAvailableYears(data.gapSummary.years);
        }
        if (data.manuals) setManuals(data.manuals);
      }
    } catch { /* silently fail */ }
    setLoading(false);
  }, [year]);

  const loadFinalization = useCallback(async () => {
    try {
      const res = await fetch(`/api/manual/finalize?year=${year}`);
      if (res.ok) {
        const data = await res.json();
        if (data.finalization) setFinalization(data.finalization);
      }
    } catch { /* ignore */ }
  }, [year]);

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
  // Gap 저장 핸들러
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
      loadData();
      showToast('저장되었습니다.', 'success');
    } else {
      if (data.upgrade) {
        setShowUpgradeModal(true);
      } else {
        showToast(data.message || '저장에 실패했습니다.', 'danger');
      }
    }
  };

  // ============================================================
  // 운영명세서 핸들러
  // ============================================================
  const handleSaveManual = async (data: { id?: string; title: string; content: string; version: string }) => {
    const res = await fetch('/api/manual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('저장 실패');
    loadData();
  };

  const handleDeleteManual = async (id: string) => {
    const res = await fetch(`/api/manual?id=${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('삭제 실패');
    loadData();
  };

  const handleSaveFinalization = async (status: string, addApproval?: { approverName: string; approverComment: string }) => {
    const res = await fetch('/api/manual/finalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        year,
        status,
        ...(addApproval ? { addApproval } : {}),
      }),
    });
    if (!res.ok) throw new Error('저장 실패');
    const result = await res.json();
    setFinalization(result.finalization);
  };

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
        setShowUpgradeModal(true);
      } else {
        showToast(data.message || '추가에 실패했습니다.', 'danger');
      }
    }
  };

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
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[--accent-cyan] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[--text-secondary] text-sm">로딩 중...</p>
        </div>
      </div>
    );
  }

  // ============================================================
  // 렌더링
  // ============================================================
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* 헤더 */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-4 border-[--border-default]">
        <div>
          <h1 className="text-2xl font-bold text-[--accent-cyan]">갭분석 & 운영명세서</h1>
          <p className="text-sm text-[--text-secondary] mt-1">
            ISMS-P Gap 분석, 운영 현황, 운영명세서를 통합 관리하세요.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* 연도 선택 */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-[--text-secondary] font-medium">연도</label>
            <select
              value={year}
              onChange={(e) => { setYear(parseInt(e.target.value)); }}
              className="bg-[--bg-elevated] text-[--text-primary] border border-[--border-default] rounded-lg px-3 py-1.5 text-xs font-medium outline-none focus:border-[--accent-cyan]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y} className="bg-[--bg-elevated]">{y}년</option>
              ))}
              {!availableYears.includes(year) && (
                <option value={year} className="bg-[--bg-elevated]">{year}년</option>
              )}
            </select>
            <button
              onClick={handleCreateYear}
              disabled={creatingYear}
              className="px-2.5 py-1.5 text-[10px] font-bold bg-[--accent-cyan]/10 text-[--accent-cyan] border border-[--accent-cyan]/30 rounded-lg hover:bg-[--accent-cyan]/20 transition disabled:opacity-50"
            >
              {creatingYear ? '생성 중...' : '+ 연도 추가'}
            </button>
          </div>

          {/* 통제항목 관리 버튼 */}
          <button
            onClick={() => setShowControlModal(true)}
            className="px-3 py-1.5 text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/30 rounded-lg hover:bg-purple-500/20 transition flex items-center gap-1"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            통제항목 관리
          </button>

          {/* 탭 전환 */}
          <div className="flex bg-[--bg-elevated] p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'summary' ? 'bg-[--bg-surface] text-[--text-primary] shadow-sm' : 'text-[--text-secondary]'}`}
            >
              Gap 분석 요약
            </button>
            <button
              onClick={() => setActiveTab('detail')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'detail' ? 'bg-[--bg-surface] text-[--text-primary] shadow-sm' : 'text-[--text-secondary]'}`}
            >
              Gap 운영현황 작성
            </button>
            <button
              onClick={() => setActiveTab('manual')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'manual' ? 'bg-[--bg-surface] text-[--text-primary] shadow-sm' : 'text-[--text-secondary]'}`}
            >
              Gap 운영명세서 검토및승인
            </button>
          </div>
        </div>
      </div>

      {/* 통계 카드 */}
      <StatCards items={items} />

      {/* 탭 컨텐츠 */}
      {activeTab === 'summary' && summary && (
        <SummaryTab summary={summary} items={items} year={year} />
      )}

      {activeTab === 'detail' && (
        <DetailTab
          items={items}
          year={year}
          onSave={handleSaveGap}
          showToast={showToast}
          loading={loading}
        />
      )}

      {activeTab === 'manual' && (
        <ManualTab
          manuals={manuals}
          items={items}
          finalization={finalization}
          onSaveManual={handleSaveManual}
          onDeleteManual={handleDeleteManual}
          onSaveFinalization={handleSaveFinalization}
          onRefresh={loadData}
          showToast={showToast}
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

      {/* 업그레이드 모달 */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="text-center">
              <div className="w-16 h-16 bg-[--accent-cyan]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🔒</span>
              </div>
              <h3 className="text-lg font-bold text-[--text-primary] mb-2">Pro 플랜 업그레이드 필요</h3>
              <p className="text-sm text-[--text-secondary] mb-6">
                Gap 분석 기능은 <span className="font-bold text-[--accent-cyan]">Pro 플랜 이상</span>에서 사용 가능합니다.<br />
                전문적인 ISMS-P 진단을 위해 업그레이드하세요.
              </p>
              <div className="bg-[--bg-elevated] border border-[--border-default] rounded-xl p-4 mb-6 text-left">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-2xl">⭐</span>
                  <div>
                    <p className="font-bold text-[--text-primary]">Pro 플랜</p>
                    <p className="text-xs text-[--text-muted]">$69/월</p>
                  </div>
                </div>
                <ul className="text-xs text-[--text-secondary] space-y-1.5">
                  <li>✅ Gap 분석 전체 기능</li>
                  <li>✅ AI 취약점 스캔</li>
                  <li>✅ 운영명세서 관리</li>
                  <li>✅ 보고서 다운로드</li>
                </ul>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="flex-1 px-4 py-2.5 border border-[--border-default] text-[--text-secondary] text-sm font-bold rounded-lg hover:bg-[--bg-hover] transition"
                >
                  나중에
                </button>
                <a
                  href="https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 px-4 py-2.5 bg-[--accent-cyan] text-white text-sm font-bold rounded-lg hover:bg-[--accent-cyan]/80 transition text-center"
                >
                  Pro 플랜 업그레이드
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
