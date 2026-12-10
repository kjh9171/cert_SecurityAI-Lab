'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { FileText, Sparkles, Paperclip, AlertCircle, SaveAll, Search, RotateCw, Edit3, FileText as FileTextIcon, FolderOpen } from 'lucide-react';
import { AIGuide } from './AIGuide';
import type { ComplianceItem, ActiveTab, FilterStatus } from './types';

interface DetailTabsProps {
  items: ComplianceItem[];
  selectedId?: string | null;
  onSelect?: (item: ComplianceItem) => void;
  onSave: (itemId: string, data: Record<string, unknown>) => Promise<void>;
  showToast: (message: string, type?: 'success' | 'warning' | 'danger') => void;
  year: number;
  loading?: boolean;
  initialFilter?: FilterStatus;
  searchQuery?: string;
  domainFilter?: string;
}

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

const EMPTY_FORM = {
  status: 'Y',
  operationDetail: '',
  certType: 'ISMS 예비인증',
  relatedDocs: '',
  evidenceRecords: '',
  evidence: '',
  assessment: '',
  remediation: '',
  managerName: '',
};

const TABS: Array<{ key: ActiveTab; label: string; icon: React.ReactNode; description: string }> = [
  {
    key: 'edit', 
    label: '운영현황', 
    icon: <Edit3 className="h-3.5 w-3.5" />,
    description: '통제항목별 운영 현황 상세 작성'
  },
  {
    key: 'guide', 
    label: 'AI 가이드', 
    icon: <Sparkles className="h-3.5 w-3.5" />,
    description: 'AI 기반 실시간 심사 가이드'
  },
  {
    key: 'evidence', 
    label: '증적 매핑', 
    icon: <Paperclip className="h-3.5 w-3.5" />,
    description: '증적 파일명 매핑 및 검증'
  },
];

const FIELD_CLASS =
  'w-full border border-[#e5e7eb] bg-transparent p-2.5 text-[11px] text-[#333333] outline-none transition-colors placeholder:text-[#9c9c9c] focus:border-[#03c75a]';

const SELECT_CLASS =
  'border border-[#e5e7eb] bg-transparent px-2 py-1.5 text-[11px] text-[#555555] outline-none transition-colors focus:border-[#03c75a] [&>option]:bg-white';

export function DetailTabs({
  items, selectedId, onSelect, onSave, showToast, initialFilter = 'all'
}: DetailTabsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [statusFilterLocal, setStatusFilterLocal] = useState(initialFilter === 'all' ? 'all' : initialFilter);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('edit');
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [savingAll, setSavingAll] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ComplianceItem | null>(null);
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const [isEditingEvidence, setIsEditingEvidence] = useState(false);
  
  const effectiveSelectedId = selectedId ?? internalSelectedId;

  useEffect(() => {
    setStatusFilterLocal(initialFilter || 'all');
  }, [initialFilter]);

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
      const matchStatus = statusFilterLocal === 'all' || (
        statusFilterLocal === 'unassessed'
          ? !item.gap?.status
          : item.gap?.status === statusFilterLocal
      );
      return matchSearch && matchDomain && matchStatus;
    });
  }, [items, searchQuery, domainFilter, statusFilterLocal]);

  useEffect(() => {
    if (effectiveSelectedId) {
      const updatedItem = items.find(i => i.id === effectiveSelectedId);
      if (updatedItem) setSelectedItem(updatedItem);
    } else if (selectedIndex !== null && filteredItems[selectedIndex]) {
      setSelectedItem(filteredItems[selectedIndex]);
    } else {
      setSelectedItem(null);
    }
  }, [items, effectiveSelectedId, selectedIndex, filteredItems]);

  const selectItem = useCallback((index: number) => {
    if (hasChanges && !window.confirm('저장하지 않은 변경사항이 있습니다. 이동하시겠습니까?')) return;
    const item = filteredItems[index];
    if (item) {
      setSelectedIndex(index);
      setInternalSelectedId(item.id);
      setHasChanges(false);
      setActiveTab('edit');
      onSelect?.(item);
    }
  }, [filteredItems, hasChanges, onSelect]);

  useEffect(() => {
    if (selectedIndex !== null && !filteredItems[selectedIndex]) {
      setSelectedIndex(null);
      setSelectedItem(null);
    }
  }, [filteredItems, selectedIndex]);

  useEffect(() => {
    if (!selectedItem) {
      setEditForm(EMPTY_FORM);
      setHasChanges(false);
      return;
    }
    const gap = selectedItem.gap;
    setEditForm({
      status: gap?.status || 'Y',
      operationDetail: gap?.operationDetail || '',
      certType: gap?.certType || 'ISMS 예비인증',
      relatedDocs: gap?.relatedDocs || '',
      evidenceRecords: gap?.evidenceRecords || '',
      evidence: gap?.evidence || '',
      assessment: gap?.assessment || '',
      remediation: gap?.remediation || '',
      managerName: gap?.managerName || '',
    });
    setHasChanges(false);
  }, [selectedItem]);

  const handleSave = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      await onSave(selectedItem.id, editForm);
      setHasChanges(false);
      showToast('저장되었습니다.', 'success');
    } catch {
      showToast('저장에 실패했습니다.', 'danger');
    }
    setSaving(false);
  };

  const handleSaveAll = async () => {
    setSavingAll(true);
    let saved = 0;
    let failed = 0;
    for (const item of items) {
      if (!item.gap) continue;
      const gap = item.gap;
      const data = {
        status: gap.status || 'Y',
        operationDetail: gap.operationDetail || '',
        certType: gap.certType || 'ISMS 예비인증',
        relatedDocs: gap.relatedDocs || '',
        evidenceRecords: gap.evidenceRecords || '',
        evidence: gap.evidence || '',
        assessment: gap.assessment || '',
        remediation: gap.remediation || '',
        managerName: gap.managerName || '',
      };
      try {
        await onSave(item.id, data);
        saved++;
      } catch {
        failed++;
      }
    }
    setSavingAll(false);
    setHasChanges(false);
    if (failed === 0) {
      showToast('전체 저장 완료 (' + saved + '건)', 'success');
    } else {
      showToast('저장 완료: ' + saved + '건, 실패: ' + failed + '건', 'warning');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' && selectedIndex !== null && selectedIndex < filteredItems.length - 1) {
        e.preventDefault();
        selectItem(selectedIndex + 1);
      } else if (e.key === 'ArrowUp' && selectedIndex !== null && selectedIndex > 0) {
        e.preventDefault();
        selectItem(selectedIndex - 1);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 's' && !saving) {
        e.preventDefault();
        void handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handleSave is recreated each render; listener deps cover the values it reads
  }, [selectedIndex, filteredItems.length, saving, selectItem]);

  const handleFormChange = (field: string, value: string) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleInsertTemplate = (template: string) => {
    setEditForm(prev => ({
      ...prev,
      operationDetail: prev.operationDetail
        ? prev.operationDetail + '\n\n' + template
        : template,
    }));
    setHasChanges(true);
    setActiveTab('edit');
  };

  const getStatusStyle = (status: string | null) => {
    switch (status) {
      case 'Y': return { color: 'text-emerald-600', bg: 'bg-emerald-500/10', dot: 'bg-emerald-400' };
      case 'P': return { color: 'text-amber-600', bg: 'bg-amber-500/10', dot: 'bg-amber-400' };
      case 'N': return { color: 'text-red-600', bg: 'bg-red-500/10', dot: 'bg-red-400' };
      case 'NA': return { color: 'text-[#6b6b6b]', bg: 'bg-[#f5f5f5]', dot: 'bg-[#cccccc]' };
      default: return { color: 'text-[#929292]', bg: 'bg-[#fafafa]', dot: 'bg-[#e5e5e5]' };
    }
  };

  const handleEvidenceClick = () => {
    setIsEditingEvidence(true);
    setTimeout(() => setIsEditingEvidence(false), 100);
  };

  return (
    <div className="space-y-4 break-keep">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <div className="flex flex-col border border-[#e5e7eb] bg-white lg:col-span-5" style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}>
          <div className="space-y-2 border-b border-[#e5e7eb] p-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#929292]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ID 또는 통제항목명 검색..."
                className={`${FIELD_CLASS} pl-9 pr-4`}
              />
            </div>
            <div className="flex gap-2">
              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                className={`${SELECT_CLASS} flex-1`}
              >
                <option value="all">전체 도메인</option>
                {domains.filter(d => d !== 'all').map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select
                value={statusFilterLocal}
                onChange={(e) => setStatusFilterLocal(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="all">전체 상태</option>
                <option value="Y">Y (이행 완료)</option>
                <option value="P">P (미흡)</option>
                <option value="N">N (미이행)</option>
                <option value="NA">NA (비대상)</option>
                <option value="unassessed">- (미평가)</option>
              </select>
            </div>
          </div>

          <div className="flex-grow divide-y divide-[#e5e7eb] overflow-y-auto">
            {filteredItems.length === 0 ? (
              <div className="space-y-2 p-8 text-center text-[11px] text-[#888888]">
                <AlertCircle className="mx-auto h-8 w-8 text-[#a6a6a6]" />
                <p>검색 결과가 없습니다.</p>
                <p className="text-[10px] text-[#9c9c9c]">필터 조건을 변경해보세요</p>
              </div>
            ) : (
              filteredItems.map((item, index) => {
                const isActive = selectedIndex === index;
                const st = getStatusStyle(item.gap?.status || null);
                return (
                  <div
                    key={item.id}
                    onClick={() => selectItem(index)}
                    className={[
                      'flex cursor-pointer items-center justify-between px-3 py-2.5 text-[11px] transition-colors duration-300',
                      isActive
                        ? 'border-l-2 border-[#e5e7eb] bg-[#f7f7f7]'
                        : 'border-l-2 border-transparent hover:bg-[#fafafa]',
                    ].join(' ')}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={'h-2 w-2 shrink-0 rounded-full ' + st.dot} />
                        <span className="font-mono font-semibold text-[#333333]">{item.code}</span>
                      </div>
                      <h4 className="mt-0.5 ml-3.5 truncate font-medium text-[#6b6b6b]">{item.title}</h4>
                    </div>
                    <span className={['ml-2 shrink-0 border border-[#e5e7eb] px-1.5 py-0.5 font-mono text-[10px] font-semibold', st.bg, st.color].join(' ')}>
                      {item.gap?.status || '-'}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[#e5e7eb] p-2 font-mono text-[10px] text-[#929292]">
            <span>총 {items.length}개 중 {filteredItems.length}개 표시</span>
            <button
              onClick={() => void handleSaveAll()}
              disabled={savingAll}
              className="flex items-center gap-1 border border-[#e5e7eb] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#555555] transition-colors duration-300 hover:border-[#03c75a]/60 hover:text-[#03c75a] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <SaveAll className="h-3 w-3" />
              {savingAll ? '저장 중...' : '전체 저장'}
            </button>
          </div>
        </div>

        <div className="flex flex-col border border-[#e5e7eb] bg-white lg:col-span-7" style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}>
          {selectedItem ? (
            <>
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="space-y-2 border-b border-[#e5e7eb] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-[#d9dde3] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#555555]">{selectedItem.code}</span>
                    <span className="font-mono text-[10px] text-[#929292]">{selectedItem.domain} → {selectedItem.area}</span>
                    {hasChanges && (
                      <span className="border border-amber-500/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-amber-600">
                        변경됨
                      </span>
                    )}
                  </div>
                  <h3 className="text-[13px] font-semibold text-[#333333]">{selectedItem.title}</h3>
                  <div className="border border-[#e5e7eb] bg-[#fafafa] p-2.5 text-[11px] leading-relaxed text-[#6b6b6b]">
                    <p className="mb-0.5 font-semibold text-[#4a4a4a]">인증기준 통제 상세요구사항:</p>
                    <p className="whitespace-pre-wrap text-[11px]">{selectedItem.description || selectedItem.requirement || '상세 설명 없음'}</p>
                  </div>
                </div>

                <div className="flex gap-1 border-b border-[#e5e7eb] px-4 pt-2">
                  {TABS.map(({ key, label, icon, description }) => (
                    <button
                      key={key}
                      onClick={() => setActiveTab(key)}
                      className={[
                        'flex items-center gap-1.5 border-b-2 px-3 pb-2 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors duration-300',
                        activeTab === key
                          ? 'border-[#e5e7eb] text-[#1a1a1a]'
                          : 'border-transparent text-[#888888] hover:text-[#03c75a]/60',
                      ].join(' ')}
                      title={description}
                    >
                      {icon}
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto">
                  {activeTab === 'edit' && (
                    <div className="space-y-4 p-4">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">운영여부</label>
                        <div className="flex gap-1.5">
                          {['Y', 'P', 'N', 'NA'].map(s => (
                            <button
                              key={s}
                              onClick={() => handleFormChange('status', s)}
                              className={'flex-1 border py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors duration-300 ' + (
                                editForm.status === s
                                  ? s === 'Y' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600'
                                    : s === 'P' ? 'border-amber-500/50 bg-amber-500/10 text-amber-600'
                                    : s === 'N' ? 'border-red-500/50 bg-red-500/10 text-red-600'
                                    : 'border-[#d1d5db] bg-[#f0f0f0] text-[#555555]'
                                  : 'border-[#e5e7eb] text-[#888888] hover:border-[#03c75a]/40 hover:text-[#03c75a]/60'
                              )}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">실제 운영현황 (5W1H)</label>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleFormChange('operationDetail', TEMPLATE_5W1H)}
                              className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#6b6b6b] transition-colors hover:text-[#03c75a]"
                            >
                              <FileTextIcon className="h-3 w-3" />
                              템플릿 삽입
                            </button>
                            <button
                              onClick={() => setActiveTab('guide')}
                              className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#6b6b6b] transition-colors hover:text-[#03c75a]"
                            >
                              <Sparkles className="h-3 w-3" />
                              AI 생성
                            </button>
                          </div>
                        </div>
                        <textarea
                          value={editForm.operationDetail}
                          onChange={(e) => handleFormChange('operationDetail', e.target.value)}
                          rows={6}
                          placeholder="누가, 언제, 어디서, 무엇을, 왜, 어떻게 작업했는지 구체적으로 기재하세요."
                          className={`${FIELD_CLASS} leading-relaxed`}
                        />
                        <p className="mt-0.5 text-right font-mono text-[10px] text-[#9c9c9c]">{(editForm.operationDetail || '').length}자</p>
                      </div>

                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">관련문서</label>
                        <textarea
                          value={editForm.relatedDocs}
                          onChange={(e) => handleFormChange('relatedDocs', e.target.value)}
                          rows={2}
                          placeholder="사내 규정, 지침, 세부 조항 및 장/절 번호 포함"
                          className={FIELD_CLASS}
                        />
                      </div>

                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">기록 (증적자료)</label>
                        <textarea
                          value={editForm.evidenceRecords}
                          onChange={(e) => handleFormChange('evidenceRecords', e.target.value)}
                          rows={2}
                          placeholder="심사 시 제출할 실제 이행 증적자료 파일명"
                          className={FIELD_CLASS}
                        />
                      </div>
                    </div>
                  )}

                  {activeTab === 'guide' && (
                    <AIGuide
                      selectedItem={selectedItem}
                      onInsertTemplate={handleInsertTemplate}
                      showToast={showToast}
                    />
                  )}

                  {activeTab === 'evidence' && (
                    <div className="space-y-4 p-4">
                      <div className="flex items-center gap-2">
                        <Paperclip className="h-4 w-4 text-[#737373]" />
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">증적 파일명 매핑 및 검증</span>
                      </div>
                      <p className="text-[11px] text-[#7d7d7d]">업로드 및 보관 예정인 실제 정량 문서들의 파일명을 세미콜론(;)으로 구분하여 명세하십시오.</p>

                      <div className="relative">
                        <input
                          type="text"
                          value={editForm.evidence}
                          onChange={(e) => handleFormChange('evidence', e.target.value)}
                          placeholder="예: 2026_정보보호_방침.pdf; 연간_예산확정서_서명본.xlsx"
                          className={`${FIELD_CLASS} px-4 py-2`}
                        />
                        <button
                          onClick={handleEvidenceClick}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7d7d7d] transition-colors hover:text-[#03c75a]"
                        >
                          <FolderOpen className="h-4 w-4" />
                        </button>
                      </div>

                      <div 
                        className={`border border-dashed p-6 text-center transition-colors duration-300 ${
                          isEditingEvidence 
                            ? 'border-[#a3a3a3] bg-[#f7f7f7]'
                            : 'border-[#d1d5db] hover:border-[#03c75a]/70 hover:bg-[#fafafa]'
                        }`}
                        onClick={handleEvidenceClick}
                      >
                        <Paperclip className="mx-auto mb-2 h-8 w-8 text-[#9c9c9c]" />
                        <p className="text-[11px] text-[#6b6b6b]">이곳을 클릭하거나 파일을 끌어다 놓아 증적 서류를 임시 연결할 수 있습니다.</p>
                        <p className="mt-1 font-mono text-[10px] text-[#9c9c9c]">PDF, DOCX, XLSX, PNG 형태 지원 (최대 50MB)</p>
                        <button className="mt-3 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#6b6b6b] transition-colors hover:text-[#03c75a]">
                          <RotateCw className="mr-1 inline h-3 w-3" />
                          파일 찾기
                        </button>
                      </div>

                      {editForm.evidence && (
                        <div className="space-y-2">
                          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d]">등록된 매핑 문서:</div>
                          <div className="flex flex-wrap gap-2">
                            {editForm.evidence.split(';').filter(Boolean).map((file, i) => (
                              <div key={i} className="group flex items-center gap-1.5 border border-[#e5e7eb] px-2.5 py-1 text-[11px] text-[#6b6b6b]">
                                <FileTextIcon className="h-3.5 w-3.5 text-emerald-600" />
                                <span>{file.trim()}</span>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFormChange('evidence', editForm.evidence.replace(file, '').replace(';;', ';').replace(/^;|;$/g, ''));
                                  }}
                                  className="text-[#9c9c9c] opacity-0 transition-opacity hover:text-red-600 group-hover:opacity-100"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-[13px] text-[#888888]">
              <div className="text-center">
                <FileText className="mx-auto mb-2 h-10 w-10 text-[#a6a6a6]" />
                <p className="font-medium">좌측 목록에서 통제항목을 선택하세요</p>
                <p className="mt-1 font-mono text-[10px] text-[#9c9c9c]">ISMS-P 84개 주요확인사항 상세현황을 편집할 수 있습니다</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
