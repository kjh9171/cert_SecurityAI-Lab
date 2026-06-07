'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, Save, FileText, Sparkles, Paperclip, AlertCircle, RotateCw } from 'lucide-react';

interface ComplianceItem {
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
  gap: {
    id: string;
    status: string;
    operationStatus: string | null;
    certType: string | null;
    operationDetail: string | null;
    relatedDocs: string | null;
    evidenceRecords: string | null;
    evidence: string | null;
    assessment: string | null;
    remediation: string | null;
    managerName: string | null;
  } | null;
}

interface DetailTabProps {
  items: ComplianceItem[];
  selectedId: string | null;
  onSelect: (item: ComplianceItem) => void;
  onSave: (item: ComplianceItem, data: GapData) => Promise<void>;
  onPrev: () => void;
  onNext: () => void;
  year: number;
  loading: boolean;
  stats?: {
    total: number;
    compliant: number;
    partial: number;
    nonCompliant: number;
    na: number;
  };
}

type DetailTab = 'edit' | 'guide' | 'evidence';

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

export function DetailTab({ items, selectedId, onSelect, onSave, onPrev, onNext, year, loading, stats }: DetailTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('edit');
  const [editForm, setEditForm] = useState({
    status: 'Y',
    operationDetail: '',
    certType: 'ISMS 예비인증',
    relatedDocs: '',
    evidenceRecords: '',
    evidence: '',
    assessment: '',
    remediation: '',
    managerName: '',
  });
  const [saving, setSaving] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiResponse, setAiResponse] = useState('');
  const [autoSaved, setAutoSaved] = useState(false);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const domains = useMemo(() => {
    const domainSet = new Set(items.map(i => i.domain));
    return ['all', ...Array.from(domainSet)];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchSearch = !searchQuery ||
        item.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchDomain = domainFilter === 'all' || item.domain === domainFilter;
      const matchStatus = statusFilter === 'all' || item.gap?.status === statusFilter;
      return matchSearch && matchDomain && matchStatus;
    });
  }, [items, searchQuery, domainFilter, statusFilter]);

  // Filtered items for navigation (exclude NA)
  const navigableItems = useMemo(() => {
    return items.filter((i) => {
      if (!i.gap?.status) return false;
      const status = i.gap.status.toUpperCase();
      return status !== 'NA';
    });
  }, [items]);

  const currentIndex = useMemo(() => {
    return navigableItems.findIndex((i) => i.id === selectedId);
  }, [navigableItems, selectedId]);

  const selectedItemData = useMemo(() => {
    if (!selectedItem) return null;
    // Find in navigable items for proper index calculation
    const navItem = navigableItems.find(i => i.id === selectedItem.id);
    return navItem || selectedItem;
  }, [selectedItem, navigableItems]);

  const filteredItemsForNav = useMemo(() => {
    if (!selectedItem) return [];
    const domainSet = new Set([
      'all',
      selectedItem.domain,
      ...(items[0]?.domain ? [items.filter(i => i.domain !== selectedItem.domain).map(i => i.domain)] : []),
    ]);
    const domainOptions = Array.from(domainSet);
    return items.filter((i) => {
      const matchDomain = domainOptions.includes('all') || i.domain === selectedItem.domain;
      const matchStatus = statusFilter === 'all' || i.gap?.status === statusFilter;
      return matchDomain && matchStatus;
    });
  }, [selectedItem, items, statusFilter]);

  const getDomainOptions = () => {
    if (!selectedItem) return [];
    const domainSet = new Set([
      'all',
      selectedItem.domain,
      ...(items[0]?.domain ? [items.filter(i => i.domain !== selectedItem.domain).map(i => i.domain)] : []),
    ]);
    return Array.from(domainSet);
  };

  // Get currently selected item's gap data
  const selectedGap = selectedItem?.gap || {};

  useEffect(() => {
    if (!selectedItem) {
      setEditForm({
        status: 'Y',
        operationDetail: '',
        certType: 'ISMS 예비인증',
        relatedDocs: '',
        evidenceRecords: '',
        evidence: '',
        assessment: '',
        remediation: '',
        managerName: '',
      });
      setActiveTab('edit');
      return;
    }

    const gap = selectedItem.gap || {};
    setEditForm({
      status: gap.status || 'Y',
      operationDetail: gap.operationDetail || '',
      certType: gap.certType || 'ISMS 예비인증',
      relatedDocs: gap.relatedDocs || '',
      evidenceRecords: gap.evidenceRecords || '',
      evidence: gap.evidence || '',
      assessment: gap.assessment || '',
      remediation: gap.remediation || '',
      managerName: gap.managerName || '',
    });

    // Reset to edit tab when item changes
    setActiveTab('edit');
  }, [selectedItem]);

  const handleSave = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      await onSave(selectedItem, editForm);
    } catch {
      // silently fail
    }
    setSaving(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' && selectedIndex !== null && selectedIndex < filteredItems.length - 1) {
        e.preventDefault();
        setSelectedIndex(selectedIndex + 1);
      } else if (e.key === 'ArrowUp' && selectedIndex !== null && selectedIndex > 0) {
        e.preventDefault();
        setSelectedIndex(selectedIndex - 1);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, filteredItems.length, handleSave]);

  const handleAutoSave = useCallback(() => {
    if (!selectedItem) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        await onSave(selectedItem.id, editForm);
        setAutoSaved(true);
        setTimeout(() => setAutoSaved(false), 2000);
      } catch { /* */ }
    }, 1000);
  }, [selectedItem, editForm, onSave]);

  const handleFormChange = (field: string, value: string) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
    handleAutoSave();
  };

  const generateAIRecommendation = async () => {
    if (!selectedItem) return;
    setAiGenerating(true);
    setActiveTab('guide');
    try {
      const systemPrompt = "너는 최고의 대한민국 ISMS-P 인증 심사원이자 정보보호 전문 수석 컨설턴트이다. 사용자가 입력하는 통제 요건에 맞추어 실제 심사에서 단번에 패스할 수 있는 실질적인 '5W1H 운영현황 구성안'과 필수 구비용 '증적 보존 항목 리스트'를 친절하고 격조 높은 한글로 작성해다오.";
      const userQuery = `통제항목 번호: ${selectedItem.code}\n항목 제목: ${selectedItem.title}\n요구사항: ${selectedItem.description || selectedItem.requirement || ''}\n\n이 기준에 대하여 실제 기업들이 반드시 작성해야 하는 구체적이고 바로 복사해서 쓸 수 있는 5W1H 텍스트(누가, 언제, 어디서, 무엇을, 왜, 어떻게) 예시를 작성해줘. 그리고 추가적으로 반드시 보관해야 할 증적용 PDF파일 이름 예시도 2~3개 추천해줘.`;

      const res = await fetch('/api/ai/gap-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemPrompt,
          userQuery,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setAiResponse(data.text || 'AI 응답을 처리할 수 없습니다.');
        showToast('AI 실시간 분석 컨설팅 완료!', 'success');
      } else {
        throw new Error('API error');
      }
    } catch {
      const fallbackGuide = `### [AI 추천] ${selectedItem.title} (${selectedItem.code}) 통제 실무 가이드

**1. 추천 5W1H 프레임워크:**
- **누가:** 정보보호 책임부서 지정 실무자
- **언제:** 반기 1회 이상 혹은 조직 개편 직후 수시
- **어디서:** 사내 보안 관리 KMS 또는 정보자산 관리대장
- **무엇을:** 자산별 중요도 할당 및 소유권 갱신 현황
- **왜:** 자산 손실 위험을 예방하고 책임 추적성을 부여하기 위함
- **어떻게:** 최신 자산 대장 결재본과 시스템 내 실물 서버 일치 여부를 대조 감사함.

**2. 추천 필수 증적자료 파일 목록:**
1. \`[증적]_${selectedItem.code.replace(/\./g, '_')}_상반기_정기점검_결과보고서.pdf\`
2. \`[증적]_업무인수인계_자산이관_기안문서.pdf\``;
      setAiResponse(fallbackGuide);
      showToast('AI 서버 연결 지연으로 가이드가 대체 제공되었습니다.', 'warning');
    }
    setAiGenerating(false);
  };

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'Y': return 'text-emerald-400';
      case 'P': return 'text-amber-400';
      case 'N': return 'text-red-400';
      case 'NA': return 'text-slate-400';
      default: return 'text-slate-500';
    }
  };

  const getStatusBg = (status: string | null) => {
    switch (status) {
      case 'Y': return 'bg-emerald-500/10 border-emerald-500/30';
      case 'P': return 'bg-amber-500/10 border-amber-500/30';
      case 'N': return 'bg-red-500/10 border-red-500/30';
      case 'NA': return 'bg-slate-500/10 border-slate-500/30';
      default: return 'bg-slate-800/50 border-slate-700/30';
    }
  };

  return (
    <div className="space-y-4">
      {/* 통계 바 */}
      <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 flex flex-col md:flex-row items-center gap-6">
        <div className="flex-grow w-full">
          <p className="text-[10px] text-[--text-muted] font-bold mb-2 uppercase tracking-wider">실시간 인증 수립율 통계</p>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-bold text-emerald-400 block">이행 완료 (Y)</span>
              <div className="text-lg font-extrabold text-emerald-400 mt-0.5">{items.filter(i => i.gap?.status === 'Y').length}</div>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-bold text-amber-400 block">부분 결여 (P)</span>
              <div className="text-lg font-extrabold text-amber-400 mt-0.5">{items.filter(i => i.gap?.status === 'P').length}</div>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-bold text-red-400 block">미이행 (N)</span>
              <div className="text-lg font-extrabold text-red-400 mt-0.5">{items.filter(i => i.gap?.status === 'N').length}</div>
            </div>
            <div className="bg-[--bg-elevated] border border-[--border-default] rounded-lg p-2.5 text-center">
              <span className="text-[10px] font-bold text-[--text-muted] block">해당없음 (NA)</span>
              <div className="text-lg font-extrabold text-[--text-secondary] mt-0.5">{items.filter(i => i.gap?.status === 'NA').length}</div>
            </div>
            <div className="bg-[--accent-cyan]/10 border border-[--accent-cyan]/30 rounded-lg p-2.5 text-center col-span-2 md:col-span-1">
              <span className="text-[10px] font-bold text-[--accent-cyan] block">전체</span>
              <div className="text-lg font-extrabold text-[--accent-cyan] mt-0.5">{items.length}개</div>
            </div>
          </div>
        </div>
      </div>

      {/* 마스터-디테일 레이아웃 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* 좌측: 마스터 리스트 */}
        <div className="lg:col-span-5 bg-[--bg-surface] border border-[--border-default] rounded-xl flex flex-col" style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}>
          {/* 필터 헤더 */}
          <div className="p-3 border-b border-[--border-default] bg-[--bg-elevated] space-y-2">
            <div className="relative">
              <svg className="absolute left-3 top-2.5 w-4 h-4 text-[--text-muted]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ID 또는 통제항목명 검색..."
                className="w-full text-xs bg-[--bg-surface] text-[--text-primary] border border-[--border-default] rounded-lg pl-9 pr-4 py-2 outline-none focus:border-[--accent-cyan]"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                className="flex-1 text-xs bg-[--bg-surface] text-[--text-primary] border border-[--border-default] rounded-lg px-2 py-1.5 outline-none focus:border-[--accent-cyan]"
              >
                <option value="all">전체 도메인</option>
                {domains.filter(d => d !== 'all').map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs bg-[--bg-surface] text-[--text-primary] border border-[--border-default] rounded-lg px-2 py-1.5 outline-none focus:border-[--accent-cyan]"
              >
                <option value="all">전체 상태</option>
                <option value="Y">Y (이행)</option>
                <option value="P">P (미흡)</option>
                <option value="N">N (미이행)</option>
                <option value="NA">NA (비대상)</option>
              </select>
            </div>
          </div>

          {/* 스크롤 리스트 */}
          <div className="flex-grow overflow-y-auto divide-y divide-[--border-default]">
            {filteredItems.length === 0 ? (
              <div className="p-8 text-center text-[--text-muted] text-xs">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                검색 결과가 없습니다.
              </div>
            ) : (
              filteredItems.map((item, index) => {
                const isActive = selectedIndex === index;
                return (
                  <div
                    key={item.id}
                    onClick={() => selectItem(index)}
                    className={`px-3 py-2.5 flex justify-between items-center cursor-pointer transition text-xs ${isActive ? 'bg-[--accent-cyan]/10 border-l-2 border-[--accent-cyan]' : 'hover:bg-[--bg-hover]/40 border-l-2 border-transparent'}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[--text-primary]">{item.code}</span>
                      </div>
                      <h4 className="font-medium text-[--text-secondary] truncate mt-0.5">{item.title}</h4>
                    </div>
                    <span className={`font-bold text-[10px] ml-2 shrink-0 ${getStatusColor(item.gap?.status || null)}`}>
                      {item.gap?.status || '-'}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* 리스트 푸터 */}
          <div className="p-2 border-t border-[--border-default] bg-[--bg-elevated] text-[10px] text-[--text-muted] flex justify-between">
            <span>총 {items.length}개 중 {filteredItems.length}개 표시</span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
              {autoSaved ? '저장 완료' : '자동 저장'}
            </span>
          </div>
        </div>

        {/* 우측: 상세 에디터 */}
        <div className="lg:col-span-7 bg-[--bg-surface] border border-[--border-default] rounded-xl flex flex-col" style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}>
          {selectedItem ? (
            <>
              <div className="flex-grow overflow-y-auto p-5 space-y-4">
                {/* 항목 헤더 */}
                <div className="border-b border-[--border-default] pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[--accent-cyan]/20 text-[--accent-cyan]">{selectedItem.code}</span>
                    <span className="text-[10px] text-[--text-muted]">{selectedItem.domain} → {selectedItem.area}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[--text-primary]">{selectedItem.title}</h3>
                </div>

                {/* 가이드라인 */}
                <div className="bg-[--bg-elevated] border border-[--border-default] rounded-lg p-3 text-xs text-[--text-secondary] leading-relaxed">
                  <p className="font-bold text-[--text-primary] mb-1">인증기준 통제 상세요구사항:</p>
                  <p className="whitespace-pre-wrap">{selectedItem.description || selectedItem.requirement || '상세 설명 없음'}</p>
                </div>

                {/* 탭 네비게이션 */}
                <div className="flex border-b border-[--border-default] gap-1">
                  {[
                    { key: 'edit' as DetailTab, label: '운영현황 작성 (5W1H)', icon: <FileText className="w-3.5 h-3.5" /> },
                    { key: 'guide' as DetailTab, label: 'AI 실시간 심사 가이드', icon: <Sparkles className="w-3.5 h-3.5" /> },
                    { key: 'evidence' as DetailTab, label: '증적자료 매핑', icon: <Paperclip className="w-3.5 h-3.5" /> },
                  ].map(({ key, label, icon }) => (
                    <button
                      key={key}
                      onClick={() => setActiveTab(key)}
                      className={`pb-2 px-3 text-[10px] font-bold border-b-2 flex items-center gap-1.5 transition ${activeTab === key ? 'border-[--accent-cyan] text-[--accent-cyan]' : 'border-transparent text-[--text-muted] hover:text-[--text-secondary]'}`}
                    >
                      {icon}
                      {label}
                    </button>
                  ))}
                </div>

                {/* 탭 내용 */}
                {activeTab === 'edit' && (
                  <div className="space-y-4">
                    {/* 상태 선택기 */}
                    <div>
                      <label className="block text-[10px] font-bold text-[--text-muted] mb-1">운영여부</label>
                      <div className="flex gap-1.5">
                        {['Y', 'P', 'N', 'NA'].map(s => (
                          <button
                            key={s}
                            onClick={() => handleFormChange('status', s)}
                            className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition ${editForm.status === s
                              ? s === 'Y' ? 'bg-emerald-500 text-white' : s === 'P' ? 'bg-amber-500 text-white' : s === 'N' ? 'bg-red-500 text-white' : 'bg-gray-500 text-white'
                              : 'bg-[--bg-elevated] text-[--text-secondary] border border-[--border-default]'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 5W1H 입력 */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[10px] font-bold text-[--text-muted]">실제 운영현황 (5W1H)</label>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleFormChange('operationDetail', TEMPLATE_5W1H)}
                            className="text-[10px] text-[--accent-cyan] hover:underline flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" />
                            템플릿 삽입
                          </button>
                          <button
                            onClick={generateAIRecommendation}
                            disabled={aiGenerating}
                            className="text-[10px] text-purple-400 hover:underline flex items-center gap-1 font-bold"
                          >
                            <Sparkles className="w-3 h-3" />
                            AI 5W1H 생성
                          </button>
                        </div>
                      </div>
                      <textarea
                        value={editForm.operationDetail}
                        onChange={(e) => handleFormChange('operationDetail', e.target.value)}
                        rows={6}
                        placeholder="누가, 언제, 어디서, 무엇을, 왜, 어떻게 작업했는지 구체적으로 기재하세요."
                        className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan] leading-relaxed"
                      />
                      <p className="text-[10px] text-[--text-muted] text-right mt-0.5">글자 수: {(editForm.operationDetail || '').length}자</p>
                    </div>

                    {/* 관련문서 */}
                    <div>
                      <label className="block text-[10px] font-bold text-[--text-muted] mb-1">관련문서</label>
                      <textarea
                        value={editForm.relatedDocs}
                        onChange={(e) => handleFormChange('relatedDocs', e.target.value)}
                        rows={2}
                        placeholder="사내 규정, 지침, 세부 조항 및 장/절 번호 포함"
                        className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                      />
                    </div>

                    {/* 기록 (증적자료) */}
                    <div>
                      <label className="block text-[10px] font-bold text-[--text-muted] mb-1">기록 (증적자료)</label>
                      <textarea
                        value={editForm.evidenceRecords}
                        onChange={(e) => handleFormChange('evidenceRecords', e.target.value)}
                        rows={2}
                        placeholder="심사 시 제출할 실제 이행 증적자료 파일명"
                        className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'guide' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        AI 심사원 종합 조언
                      </span>
                      <button
                        onClick={generateAIRecommendation}
                        disabled={aiGenerating}
                        className="text-xs text-[--accent-cyan] hover:underline flex items-center gap-1"
                      >
                        <RotateCw className={`w-3 h-3 ${aiGenerating ? 'animate-spin' : ''}`} />
                        다시 조언받기
                      </button>
                    </div>

                    {aiGenerating ? (
                      <div className="p-8 bg-[--bg-elevated]/30 border border-purple-500/30 rounded-xl text-center space-y-3">
                        <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin mx-auto" />
                        <p className="text-sm text-[--text-secondary] font-medium">AI가 KISA ISMS-P 인증기준 데이터셋을 기반으로 최적의 증적 조안 및 기술 보고서를 실시간 생성하고 있습니다...</p>
                      </div>
                    ) : aiResponse ? (
                      <div className="bg-[--bg-elevated] border border-purple-500/30 rounded-xl p-5 text-sm text-[--text-secondary] leading-relaxed whitespace-pre-wrap font-sans space-y-4">
                        {aiResponse}
                      </div>
                    ) : (
                      <div className="bg-[--bg-elevated]/40 border border-[--border-default] rounded-xl p-6 text-center space-y-4">
                        <Sparkles className="w-8 h-8 mx-auto text-purple-400" />
                        <div>
                          <p className="text-sm font-semibold text-[--text-primary]">인증 심사 통과를 위한 맞춤형 AI 지원</p>
                          <p className="text-xs text-[--text-muted] mt-1">버튼을 클릭하면 AI 실시간 모델이 본 항목에 최적화된 5W1H 모범 작성 및 필수 보관용 증적 파일 종류를 컨설팅해 드립니다.</p>
                        </div>
                        <button
                          onClick={generateAIRecommendation}
                          className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white text-xs font-bold rounded-lg shadow-lg transition"
                        >
                          AI 심사 가이드 생성하기
                        </button>
                      </div>
                    )}

                    {/* 기본 가이드 */}
                    <div className="bg-slate-800/20 border border-[--border-default] rounded-xl p-4">
                      <p className="text-xs font-bold text-[--text-muted] mb-2">기본 규격 가이드:</p>
                      <p className="text-xs text-[--text-secondary] leading-relaxed">{selectedItem.description || selectedItem.requirement || '가이드 정보 없음'}</p>
                    </div>
                  </div>
                )}

                {activeTab === 'evidence' && (
                  <div className="space-y-4">
                    <label className="text-[10px] font-bold text-[--text-muted] uppercase tracking-wider">증적 파일명 매핑 및 검증</label>
                    <p className="text-xs text-[--text-muted]">업로드 및 보관 예정인 실제 정량 문서들의 파일명을 세미콜론(;)으로 구분하여 명세하십시오.</p>

                    <input
                      type="text"
                      value={editForm.evidenceRecords}
                      onChange={(e) => handleFormChange('evidenceRecords', e.target.value)}
                      placeholder="예: 2026_정보보호_방침.pdf, 연간_예산확정서_서명본.xlsx"
                      className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-4 py-2 text-sm text-[--text-primary] outline-none focus:border-[--accent-cyan]"
                    />

                    <div className="border border-dashed border-[--border-default] rounded-xl p-6 text-center">
                      <Paperclip className="w-8 h-8 text-[--text-muted] mx-auto mb-2" />
                      <p className="text-xs text-[--text-secondary]">이곳을 클릭하거나 파일을 끌어다 놓아 증적 서류를 임시 연결할 수 있습니다.</p>
                      <p className="text-[10px] text-[--text-muted] mt-1">PDF, DOCX, XLSX, PNG 형태 지원 (최대 50MB)</p>
                    </div>

                    {editForm.evidenceRecords && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-[--text-muted]">등록된 매핑 문서:</div>
                        <div className="flex flex-wrap gap-2">
                          {editForm.evidenceRecords.split(',').map((file, i) => (
                            <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 rounded-md border border-[--border-default] text-xs text-[--text-secondary]">
                              <FileText className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{file.trim()}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 하단 네비게이션 바 */}
              <div className="p-3 border-t border-[--border-default] bg-[--bg-elevated] flex justify-between items-center">
                <button
                  onClick={() => selectedIndex !== null && selectedIndex > 0 && selectItem(selectedIndex - 1)}
                  disabled={selectedIndex === null || selectedIndex === 0}
                  className="px-3 py-1.5 border border-[--border-default] hover:bg-[--bg-hover] text-[--text-secondary] text-[10px] font-bold rounded-lg transition disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4 inline" /> 이전
                </button>
                <span className="text-[10px] text-[--text-muted]">{selectedIndex !== null ? `${selectedIndex + 1} / ${filteredItems.length}` : '0 / 0'}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => selectedIndex !== null && selectedIndex < filteredItems.length - 1 && selectItem(selectedIndex + 1)}
                    disabled={selectedIndex === null || selectedIndex >= filteredItems.length - 1}
                    className="px-3 py-1.5 border border-[--border-default] hover:bg-[--bg-hover] text-[--text-secondary] text-[10px] font-bold rounded-lg transition disabled:opacity-30"
                  >
                    다음 <ChevronRight className="w-4 h-4 inline" />
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="px-4 py-1.5 bg-[--accent-cyan] hover:bg-[--accent-cyan]/80 text-white text-[10px] font-bold rounded-lg transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? '저장 중...' : '저장'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-grow flex items-center justify-center text-[--text-muted] text-sm">
              <div className="text-center">
                <FileText className="w-12 h-12 mx-auto mb-2 text-slate-600" />
                <p>좌측 목록에서 통제항목을 선택하세요</p>
                <p className="text-[10px] mt-1">ISMS-P 80개 주요확인사항 상세현황을 편집할 수 있습니다</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
