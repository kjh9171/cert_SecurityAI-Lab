'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { FileText, Sparkles, Paperclip, AlertCircle, SaveAll, Search, Upload, X, FileCheck } from 'lucide-react';
import { AIGuide } from './AIGuide';
import { UtilityBar } from './UtilityBar';
import type { ComplianceItem, ActiveTab, FilterStatus } from './types';

interface DetailTabProps {
  items: ComplianceItem[];
  selectedId?: string | null;
  onSelect?: (item: ComplianceItem) => void;
  onSave: (itemId: string, data: Record<string, unknown>) => Promise<void>;
  onSaveAll?: (items: ComplianceItem[]) => Promise<{ ok: boolean; saved: number; failed: number }>;
  showToast: (message: string, type?: 'success' | 'warning' | 'danger') => void;
  year: number;
  loading?: boolean;
  initialFilter?: FilterStatus;
  searchQuery?: string;
  domainFilter?: string;
  isFinalized?: boolean;
}

const TEMPLATE_5W1H = '[누가 — 담당 직무 기재]\n정보보호담당자는\n\n[언제 — 주기 기재]\n매월 초(또는 연 1회)에\n\n[어디서 — 환경 기재]\n사내 인프라 관리 영역에서\n\n[무엇을 — 관리 대상]\n관련 시스템을 점검하고\n\n[어떻게 — 프로세스 기술]\n점검 체크리스트에 의거하여 승인 이력을 도출하고 경영진 승인 절차를 완료하고 있음.';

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

const TABS: Array<{ key: ActiveTab; label: string; icon: React.ReactNode }> = [
  { key: 'edit', label: '운영현황 작성', icon: <FileText className="h-3.5 w-3.5" /> },
  { key: 'guide', label: 'AI 실시간 가이드', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { key: 'evidence', label: '증적자료 매핑', icon: <Paperclip className="h-3.5 w-3.5" /> },
];

const FIELD_CLASS =
  'w-full border border-[#e2e8f0] bg-transparent p-2.5 text-[11px] text-[#333333] outline-none transition-colors placeholder:text-[#9c9c9c] focus:border-[#10b981]';

const SELECT_CLASS =
  'border border-[#e2e8f0] bg-transparent px-2 py-1.5 text-[11px] text-[#555555] outline-none transition-colors focus:border-[#10b981] [&>option]:bg-white';

export function DetailTab({
  items, selectedId, onSelect, onSave, onSaveAll, showToast, year, initialFilter = 'all', isFinalized = false
}: DetailTabProps) {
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
  const effectiveSelectedId = selectedId ?? internalSelectedId;

  // Evidence file upload state
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      // 부모 handleSaveGap에서 토스트 처리하므로 중복 토스트 방지
    } catch {
      showToast('저장에 실패했습니다.', 'danger');
    }
    setSaving(false);
  };

  const handleSaveAll = async () => {
    setSavingAll(true);
    let saved = 0;
    let failed = 0;

    if (onSaveAll) {
      const result = await onSaveAll(items);
      saved = result.saved;
      failed = result.failed;
    } else {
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

  // Evidence file upload handlers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setEvidenceFiles(prev => [...prev, ...files]);
    // Update the evidence field with file names
    const fileNames = [...evidenceFiles, ...files].map(f => f.name).join('; ');
    handleFormChange('evidence', fileNames);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      setEvidenceFiles(prev => [...prev, ...files]);
      const fileNames = [...evidenceFiles, ...files].map(f => f.name).join('; ');
      handleFormChange('evidence', fileNames);
    }
  };

  const removeFile = (index: number) => {
    setEvidenceFiles(prev => prev.filter((_, i) => i !== index));
    const newNames = evidenceFiles.filter((_, i) => i !== index).map(f => f.name).join('; ');
    handleFormChange('evidence', newNames);
  };

  const uploadEvidenceFiles = async () => {
    if (evidenceFiles.length === 0 || !selectedItem) return;
    
    setUploadingFiles(true);
    try {
      const formData = new FormData();
      evidenceFiles.forEach(file => {
        formData.append('files', file);
      });
      formData.append('complianceItemId', selectedItem.id);
      formData.append('year', String(year));

      const res = await fetch('/api/upload/evidence', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        showToast('증적 파일이 업로드되었습니다.', 'success');
        setEvidenceFiles([]);
      } else {
        const data = await res.json();
        showToast(data.message || '업로드에 실패했습니다.', 'danger');
      }
    } catch {
      showToast('서버 오류가 발생했습니다.', 'danger');
    } finally {
      setUploadingFiles(false);
    }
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

  const handlePrev = () => {
    if (selectedIndex !== null && selectedIndex > 0) selectItem(selectedIndex - 1);
  };

  const handleNext = () => {
    if (selectedIndex !== null && selectedIndex < filteredItems.length - 1) selectItem(selectedIndex + 1);
  };

  return (
    <div className="space-y-4 break-keep">
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        <div className="flex max-h-[calc(100vh-340px)] min-h-[400px] flex-col border border-[#e2e8f0] bg-white lg:col-span-5">
          <div className="space-y-2 border-b border-[#e2e8f0] p-3">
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

          <div className="flex-grow divide-y divide-[#e2e8f0] overflow-y-auto">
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
                        ? 'border-l-2 border-[#e2e8f0] bg-[#f7f7f7]'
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
                    <span className={['ml-2 shrink-0 border border-[#e2e8f0] px-1.5 py-0.5 font-mono text-[10px] font-semibold', st.bg, st.color].join(' ')}>
                      {item.gap?.status || '-'}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[#e2e8f0] p-2 font-mono text-[10px] text-[#929292]">
            <span>총 {items.length}개 중 {filteredItems.length}개 표시</span>
            <button
              onClick={() => void handleSaveAll()}
              disabled={savingAll || isFinalized}
              className="flex items-center gap-1 border border-[#e2e8f0] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#555555] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <SaveAll className="h-3 w-3" />
              {savingAll ? '저장 중...' : isFinalized ? '최종 승인 완료' : '전체 저장'}
            </button>
          </div>
        </div>

        <div className="flex max-h-[calc(100vh-340px)] min-h-[400px] flex-col overflow-hidden border border-[#e2e8f0] bg-white lg:col-span-7">
          {selectedItem ? (
            <>
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="space-y-2 border-b border-[#e2e8f0] p-4">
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
                  <div className="border border-[#e2e8f0] bg-[#fafafa] p-2.5 text-[11px] leading-relaxed text-[#6b6b6b]">
                    <p className="mb-0.5 font-semibold text-[#4a4a4a]">인증기준 통제 상세요구사항:</p>
                    <p className="whitespace-pre-wrap text-[11px]">{selectedItem.description || selectedItem.requirement || '상세 설명 없음'}</p>
                  </div>
                </div>

                <div className="flex gap-1 border-b border-[#e2e8f0] px-4 pt-2">
                  {TABS.map(({ key, label, icon }) => (
                    <button
                      key={key}
                      onClick={() => setActiveTab(key)}
                      className={[
                        'flex items-center gap-1.5 border-b-2 px-3 pb-2 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors duration-300',
                        activeTab === key
                          ? 'border-[#e2e8f0] text-[#1a1a1a]'
                          : 'border-transparent text-[#888888] hover:text-[#10b981]/60',
                      ].join(' ')}
                    >
                      {icon}
                      {label}
                    </button>
                  ))}
                </div>

                {isFinalized && (
                  <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/[0.06] px-4 py-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span className="text-[10px] font-semibold text-amber-600">최종 승인 완료 — 읽기 전용 모드입니다. 변경하려면 관리자가 승인을 되돌려야 합니다.</span>
                  </div>
                )}
                <div className="flex-1 overflow-y-auto">
                  {activeTab === 'edit' && (
                    <div className="space-y-4 p-4">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">운영여부</label>
                        <div className="flex gap-1.5">
                          {['Y', 'P', 'N', 'NA'].map(s => (
                            <button
                              key={s}
                              onClick={() => !isFinalized && handleFormChange('status', s)}
                              className={'flex-1 border py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors duration-300 ' + (
                                editForm.status === s
                                  ? s === 'Y' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600'
                                    : s === 'P' ? 'border-amber-500/50 bg-amber-500/10 text-amber-600'
                                    : s === 'N' ? 'border-red-500/50 bg-red-500/10 text-red-600'
                                    : 'border-[#d1d5db] bg-[#f0f0f0] text-[#555555]'
                                  : 'border-[#e2e8f0] text-[#888888] hover:border-[#10b981]/40 hover:text-[#10b981]/60'
                              ) + (isFinalized ? ' cursor-not-allowed opacity-60' : '')}
                              disabled={isFinalized}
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
                              disabled={isFinalized}
                              className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#6b6b6b] transition-colors hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <FileText className="h-3 w-3" />
                              템플릿 삽입
                            </button>
                            <button
                              onClick={() => setActiveTab('guide')}
                              disabled={isFinalized}
                              className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#6b6b6b] transition-colors hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Sparkles className="h-3 w-3" />
                              AI 5W1H 생성
                            </button>
                          </div>
                        </div>
                        <textarea
                          value={editForm.operationDetail}
                          onChange={(e) => handleFormChange('operationDetail', e.target.value)}
                          rows={6}
                          readOnly={isFinalized}
                          placeholder={isFinalized ? '최종 승인된 상태에서는 수정할 수 없습니다.' : '누가, 언제, 어디서, 무엇을, 왜, 어떻게 작업했는지 구체적으로 기재하세요.'}
                          className={FIELD_CLASS + ' leading-relaxed ' + (isFinalized ? 'cursor-not-allowed opacity-60' : '')}
                        />
                        <p className="mt-0.5 text-right font-mono text-[10px] text-[#9c9c9c]">{(editForm.operationDetail || '').length}자</p>
                      </div>

                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">관련문서</label>
                        <textarea
                          value={editForm.relatedDocs}
                          onChange={(e) => handleFormChange('relatedDocs', e.target.value)}
                          rows={2}
                          readOnly={isFinalized}
                          placeholder={isFinalized ? '최종 승인된 상태에서는 수정할 수 없습니다.' : '사내 규정, 지침, 세부 조항 및 장/절 번호 포함'}
                          className={FIELD_CLASS + (isFinalized ? ' cursor-not-allowed opacity-60' : '')}
                        />
                      </div>

                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">기록 (증적자료)</label>
                        <textarea
                          value={editForm.evidenceRecords}
                          onChange={(e) => handleFormChange('evidenceRecords', e.target.value)}
                          rows={2}
                          readOnly={isFinalized}
                          placeholder={isFinalized ? '최종 승인된 상태에서는 수정할 수 없습니다.' : '심사 시 제출할 실제 이행 증적자료 파일명'}
                          className={FIELD_CLASS + (isFinalized ? ' cursor-not-allowed opacity-60' : '')}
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
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">증적 파일 업로드 및 매핑</span>
                      </div>
                      <p className="text-[11px] text-[#7d7d7d]">증적 파일을 업로드하거나 파일명을 직접 입력하세요. 업로드된 파일은 서버에 저장되고 파일명이 자동으로 매핑됩니다.</p>

                      {/* File Upload Zone */}
                      <div
                        className={`border border-dashed p-6 text-center transition-colors duration-300 ${
                          isFinalized 
                            ? 'cursor-not-allowed border-[#e2e8f0] bg-[#fafafa]'
                            : 'cursor-pointer border-[#d1d5db] hover:border-[#10b981] hover:bg-[#fafafa]'
                        }`}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onClick={() => !isFinalized && fileInputRef.current?.click()}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
                          onChange={handleFileSelect}
                          className="hidden"
                          disabled={isFinalized}
                        />
                        <Paperclip className={`mx-auto mb-3 h-8 w-8 ${isFinalized ? 'text-[#a6a6a6]' : 'text-[#7d7d7d]'}`} />
                        <p className="mb-1 text-[11px] text-[#6b6b6b]">
                          {isFinalized 
                            ? '최종 승인된 상태에서는 업로드할 수 없습니다.' 
                            : '클릭하거나 파일을 끌어다 놓아 업로드'}
                        </p>
                        <p className="font-mono text-[10px] text-[#9c9c9c]">PDF, DOCX, XLSX, PNG, JPG, TXT 지원 (최대 50MB/파일)</p>
                      </div>

                      {/* Selected Files List */}
                      {(evidenceFiles.length > 0 || editForm.evidence) && (
                        <div className="space-y-2">
                          {evidenceFiles.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d]">업로드 대기 중 ({evidenceFiles.length}개):</span>
                                {!isFinalized && !uploadingFiles && (
                                  <button
                                    onClick={uploadEvidenceFiles}
                                    className="flex items-center gap-1 border border-[#b0b0b0] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white transition-colors duration-300 hover:bg-[#10b981] hover:text-[#10b981]"
                                  >
                                    <Upload className="h-3 w-3" />
                                    모두 업로드
                                  </button>
                                )}
                              </div>
                              {evidenceFiles.map((file, index) => (
                                <div key={index} className="flex items-center justify-between border border-[#e2e8f0] p-2">
                                  <div className="flex min-w-0 flex-1 items-center gap-2">
                                    <FileText className="h-4 w-4 shrink-0 text-[#7d7d7d]" />
                                    <div className="min-w-0">
                                      <p className="truncate text-[11px] font-medium text-[#4a4a4a]">{file.name}</p>
                                      <p className="font-mono text-[10px] text-[#929292]">{(file.size / 1024).toFixed(1)} KB</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {uploadingFiles && (
                                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#c0c0c0] border-t-white" />
                                    )}
                                    {!isFinalized && (
                                      <button
                                        onClick={() => removeFile(index)}
                                        className="p-1 text-red-600 transition-colors hover:text-red-600"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {editForm.evidence && (
                            <div className="space-y-2">
                              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d]">기존 매핑된 파일명:</div>
                              <div className="flex flex-wrap gap-2">
                                {editForm.evidence.split(';').filter(Boolean).map((file, i) => (
                                  <div key={i} className="flex items-center gap-1.5 border border-[#e2e8f0] px-2.5 py-1 text-[11px] text-[#6b6b6b]">
                                    <FileCheck className="h-3.5 w-3.5 text-emerald-600" />
                                    <span>{file.trim()}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Manual evidence field (for file names only) */}
                      <div className="border-t border-[#e2e8f0] pt-4">
                        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">파일명 직접 입력 (세미콜론으로 구분)</label>
                        <textarea
                          value={editForm.evidence}
                          onChange={(e) => handleFormChange('evidence', e.target.value)}
                          readOnly={isFinalized}
                          rows={2}
                          placeholder={isFinalized ? '최종 승인된 상태에서는 수정할 수 없습니다.' : '예: 2026_정보보호_방침.pdf; 연간_예산확정서_서명본.xlsx'}
                          className={FIELD_CLASS + (isFinalized ? ' cursor-not-allowed opacity-60' : '')}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <UtilityBar
                  currentIndex={selectedIndex ?? 0}
                  totalItems={filteredItems.length}
                  hasChanges={hasChanges}
                  onPrev={handlePrev}
                  onNext={handleNext}
                  onSave={handleSave}
                  saving={saving}
                  disabled={isFinalized}
                />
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
