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
    icon: <Edit3 className="w-3.5 h-3.5" />,
    description: '통제항목별 운영 현황 상세 작성'
  },
  {
    key: 'guide', 
    label: 'AI 가이드', 
    icon: <Sparkles className="w-3.5 h-3.5" />,
    description: 'AI 기반 실시간 심사 가이드'
  },
  {
    key: 'evidence', 
    label: '증적 매핑', 
    icon: <Paperclip className="w-3.5 h-3.5" />,
    description: '증적 파일명 매핑 및 검증'
  },
];

export function DetailTabs({
  items, selectedId, onSelect, onSave, showToast, year, loading, initialFilter = 'all'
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
      case 'Y': return { color: 'text-emerald-400', bg: 'bg-emerald-500/10', dot: 'bg-emerald-400' };
      case 'P': return { color: 'text-amber-400', bg: 'bg-amber-500/10', dot: 'bg-amber-400' };
      case 'N': return { color: 'text-red-400', bg: 'bg-red-500/10', dot: 'bg-red-400' };
      case 'NA': return { color: 'text-slate-400', bg: 'bg-slate-500/10', dot: 'bg-slate-400' };
      default: return { color: 'text-slate-500', bg: 'bg-slate-600/10', dot: 'bg-slate-600' };
    }
  };

  const handlePrev = () => {
    if (selectedIndex !== null && selectedIndex > 0) selectItem(selectedIndex - 1);
  };

  const handleNext = () => {
    if (selectedIndex !== null && selectedIndex < filteredItems.length - 1) selectItem(selectedIndex + 1);
  };

  const handleEvidenceClick = () => {
    setIsEditingEvidence(true);
    setTimeout(() => setIsEditingEvidence(false), 100);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 bg-[--bg-surface] border border-[--border-default] rounded-xl flex flex-col" style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}>
          <div className="p-3 border-b border-[--border-default] bg-[--bg-elevated] space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-[--text-muted]" />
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
                value={statusFilterLocal}
                onChange={(e) => setStatusFilterLocal(e.target.value)}
                className="text-xs bg-[--bg-surface] text-[--text-primary] border border-[--border-default] rounded-lg px-2 py-1.5 outline-none focus:border-[--accent-cyan]"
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

          <div className="flex-grow overflow-y-auto divide-y divide-[--border-default]">
            {filteredItems.length === 0 ? (
              <div className="p-8 text-center text-[--text-muted] text-xs space-y-2">
                <AlertCircle className="w-8 h-8 mx-auto text-slate-600" />
                <p>검색 결과가 없습니다.</p>
                <p className="text-[10px] text-slate-600">필터 조건을 변경해보세요</p>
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
                      'px-3 py-2.5 flex justify-between items-center cursor-pointer transition text-xs',
                      isActive
                        ? 'bg-[--accent-cyan]/10 border-l-2 border-[--accent-cyan]'
                        : 'hover:bg-[--bg-hover]/40 border-l-2 border-transparent',
                    ].join(' ')}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={'w-2 h-2 rounded-full shrink-0 ' + st.dot} />
                        <span className="font-mono font-bold text-[--text-primary]">{item.code}</span>
                      </div>
                      <h4 className="font-medium text-[--text-secondary] truncate mt-0.5 ml-3.5">{item.title}</h4>
                    </div>
                    <span className={['font-bold text-[10px] ml-2 shrink-0 px-1.5 py-0.5 rounded', st.bg, st.color].join(' ')}>
                      {item.gap?.status || '-'}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <div className="p-2 border-t border-[--border-default] bg-[--bg-elevated] text-[10px] text-[--text-muted] flex justify-between items-center">
            <span>총 {items.length}개 중 {filteredItems.length}개 표시</span>
            <button
              onClick={() => void handleSaveAll()}
              disabled={savingAll}
              className="px-3 py-1.5 bg-[--accent-cyan]/10 text-[--accent-cyan] border border-[--accent-cyan]/30 rounded-lg hover:bg-[--accent-cyan]/20 transition disabled:opacity-50 flex items-center gap-1 font-bold"
            >
              <SaveAll className="w-3 h-3" />
              {savingAll ? '저장 중...' : '전체 저장'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[--bg-surface] border border-[--border-default] rounded-xl flex flex-col" style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}>
          {selectedItem ? (
            <>
              <div className="flex-1 flex flex-col min-h-0">
                <div className="p-4 border-b border-[--border-default] space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[--accent-cyan]/20 text-[--accent-cyan]">{selectedItem.code}</span>
                    <span className="text-[10px] text-[--text-muted]">{selectedItem.domain} → {selectedItem.area}</span>
                    {hasChanges && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                        변경됨
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-[--text-primary]">{selectedItem.title}</h3>
                  <div className="bg-[--bg-elevated] border border-[--border-default] rounded-lg p-2.5 text-xs text-[--text-secondary] leading-relaxed">
                    <p className="font-bold text-[--text-primary] mb-0.5">인증기준 통제 상세요구사항:</p>
                    <p className="whitespace-pre-wrap text-[11px]">{selectedItem.description || selectedItem.requirement || '상세 설명 없음'}</p>
                  </div>
                </div>

                <div className="flex border-b border-[--border-default] gap-1 px-4 pt-2">
                  {TABS.map(({ key, label, icon, description }) => (
                    <button
                      key={key}
                      onClick={() => setActiveTab(key)}
                      className={[
                        'pb-2 px-3 text-[10px] font-bold border-b-2 flex items-center gap-1.5 transition group',
                        activeTab === key
                          ? 'border-[--accent-cyan] text-[--accent-cyan]'
                          : 'border-transparent text-[--text-muted] hover:text-[--text-secondary]',
                      ].join(' ')}
                      title={description}
                    >
                      {icon}
                      <span className="hidden sm:inline">{label}</span>
                      <span className="hidden sm:inline text-[10px] opacity-50 ml-1">{description}</span>
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto">
                  {activeTab === 'edit' && (
                    <div className="p-4 space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-[--text-muted] mb-1">운영여부</label>
                        <div className="flex gap-1.5">
                          {['Y', 'P', 'N', 'NA'].map(s => (
                            <button
                              key={s}
                              onClick={() => handleFormChange('status', s)}
                              className={'flex-1 py-1.5 rounded-lg text-[10px] font-bold transition ' + (
                                editForm.status === s
                                  ? s === 'Y' ? 'bg-emerald-500 text-white'
                                    : s === 'P' ? 'bg-amber-500 text-white'
                                    : s === 'N' ? 'bg-red-500 text-white'
                                    : 'bg-gray-500 text-white'
                                  : 'bg-[--bg-elevated] text-[--text-secondary] border border-[--border-default]'
                              )}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-[10px] font-bold text-[--text-muted]">실제 운영현황 (5W1H)</label>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleFormChange('operationDetail', TEMPLATE_5W1H)}
                              className="text-[10px] text-[--accent-cyan] hover:underline flex items-center gap-1"
                            >
                              <FileTextIcon className="w-3 h-3" />
                              템플릿 삽입
                            </button>
                            <button
                              onClick={() => setActiveTab('guide')}
                              className="text-[10px] text-purple-400 hover:underline flex items-center gap-1 font-bold"
                            >
                              <Sparkles className="w-3 h-3" />
                              AI 생성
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
                        <p className="text-[10px] text-[--text-muted] text-right mt-0.5">{(editForm.operationDetail || '').length}자</p>
                      </div>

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
                    <AIGuide
                      selectedItem={selectedItem}
                      onInsertTemplate={handleInsertTemplate}
                      showToast={showToast}
                    />
                  )}

                  {activeTab === 'evidence' && (
                    <div className="p-4 space-y-4">
                      <div className="flex items-center gap-2">
                        <Paperclip className="w-4 h-4 text-cyan-400" />
                        <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">증적 파일명 매핑 및 검증</span>
                      </div>
                      <p className="text-xs text-[--text-muted]">업로드 및 보관 예정인 실제 정량 문서들의 파일명을 세미콜론(;)으로 구분하여 명세하십시오.</p>

                      <div className="relative">
                        <input
                          type="text"
                          value={editForm.evidence}
                          onChange={(e) => handleFormChange('evidence', e.target.value)}
                          placeholder="예: 2026_정보보호_방침.pdf; 연간_예산확정서_서명본.xlsx"
                          className="w-full bg-[--bg-elevated] border border-[--border-default] rounded-lg px-4 py-2 text-sm text-[--text-primary] outline-none focus:border-[--accent-cyan]"
                        />
                        <button
                          onClick={handleEvidenceClick}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[--accent-cyan] hover:text-[--accent-cyan]/80"
                        >
                          <FolderOpen className="w-4 h-4" />
                        </button>
                      </div>

                      <div 
                        className={`border border-dashed border-[--border-default] rounded-xl p-6 text-center transition-colors ${
                          isEditingEvidence 
                            ? 'border-[--accent-cyan] bg-[--accent-cyan]/5' 
                            : 'hover:border-[--accent-cyan]/50 hover:bg-[--bg-hover]/20'
                        }`}
                        onClick={handleEvidenceClick}
                      >
                        <Paperclip className="w-8 h-8 text-[--text-muted] mx-auto mb-2" />
                        <p className="text-xs text-[--text-secondary]">이곳을 클릭하거나 파일을 끌어다 놓아 증적 서류를 임시 연결할 수 있습니다.</p>
                        <p className="text-[10px] text-[--text-muted] mt-1">PDF, DOCX, XLSX, PNG 형태 지원 (최대 50MB)</p>
                        <button className="mt-3 px-3 py-1.5 text-xs font-bold text-[--accent-cyan] hover:text-[--accent-cyan]/80 transition">
                          <RotateCw className="w-3 h-3 inline mr-1" />
                          파일 찾기
                        </button>
                      </div>

                      {editForm.evidence && (
                        <div className="space-y-2">
                          <div className="text-xs font-bold text-[--text-muted]">등록된 매핑 문서:</div>
                          <div className="flex flex-wrap gap-2">
                            {editForm.evidence.split(';').filter(Boolean).map((file, i) => (
                              <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 rounded-md border border-[--border-default] text-xs text-[--text-secondary] group">
                                <FileTextIcon className="w-3.5 h-3.5 text-emerald-400" />
                                <span>{file.trim()}</span>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFormChange('evidence', editForm.evidence.replace(file, '').replace(';;', ';').replace(/^;|;$/g, ''));
                                  }}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity text-[--text-muted] hover:text-[--text-danger]"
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
            <div className="flex-1 flex items-center justify-center text-[--text-muted] text-sm">
              <div className="text-center">
                <FileText className="w-12 h-12 mx-auto mb-2 text-slate-600" />
                <p className="font-medium">좌측 목록에서 통제항목을 선택하세요</p>
                <p className="text-[10px] mt-1 text-slate-500">ISMS-P 84개 주요확인사항 상세현황을 편집할 수 있습니다</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}