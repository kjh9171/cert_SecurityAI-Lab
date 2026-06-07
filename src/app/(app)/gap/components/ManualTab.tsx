'use client';

import React, { useState, useMemo } from 'react';
import { CheckSquare, Plus, X, FileText, ChevronDown, ChevronRight, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface ComplianceItem {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  gap: { status: string; operationDetail: string | null; managerName: string | null; reviewDate: string | null } | null;
}

interface FinalizationApproval {
  id: string;
  approverName: string;
  approverComment?: string | null;
  approvedAt: string;
}

interface Finalization {
  id?: string;
  status: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  approverComment?: string | null;
  approvals?: FinalizationApproval[];
}

interface ManualTabProps {
  items: ComplianceItem[];
  finalization: Finalization | null;
  onSaveFinalization: (status: string, addApproval?: { approverName: string; approverComment: string }) => Promise<void>;
  showToast: (message: string, type?: 'success' | 'warning' | 'danger') => void;
}

export function ManualTab({
  items, finalization, onSaveFinalization, showToast
}: ManualTabProps) {
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [isAddingApproval, setIsAddingApproval] = useState(false);
  const [finalizeForm, setFinalizeForm] = useState({ approverName: '', approverComment: '' });
  const [savingFinalize, setSavingFinalize] = useState(false);
  const [expandedDomains, setExpandedDomains] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<ComplianceItem | null>(null);

  const groupedByDomain = useMemo(() => {
    const groups: Record<string, ComplianceItem[]> = {};
    items.forEach(item => {
      if (!groups[item.domain]) groups[item.domain] = [];
      groups[item.domain].push(item);
    });
    return groups;
  }, [items]);

  const reviewedCount = items.filter(i => i.gap?.operationDetail && i.gap.operationDetail.trim().length > 0).length;
  const notReviewedCount = items.length - reviewedCount;

  const getFinalizationBadge = (status: string) => {
    switch (status) {
      case 'approved': return <Badge variant="low">승인완료</Badge>;
      case 'in_progress': return <Badge variant="medium">검토중</Badge>;
      case 'rejected': return <Badge variant="critical">반려됨</Badge>;
      default: return <Badge variant="neutral">미검토</Badge>;
    }
  };

  const handleSaveFinalization = async () => {
    setSavingFinalize(true);
    try {
      await onSaveFinalization(
        isAddingApproval ? 'in_progress' : 'approved',
        isAddingApproval ? finalizeForm : undefined
      );
      setShowFinalizeModal(false);
      showToast(isAddingApproval ? '승인이 추가되었습니다.' : '최종승인이 완료되었습니다.', 'success');
    } catch {
      showToast('저장 중 오류가 발생했습니다.', 'danger');
    }
    setSavingFinalize(false);
  };

  const toggleDomain = (domain: string) => {
    setExpandedDomains(prev => ({ ...prev, [domain]: !prev[domain] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-lg font-bold text-[--text-primary] flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-[--accent-cyan]" />
            운영명세서 검토 및 승인
          </h2>
          <p className="text-xs text-[--text-secondary] mt-1">
            Gap 운영현황 작성 탭에서 작성한 내용을 검토하고 최종 승인합니다.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setIsAddingApproval(true);
              setFinalizeForm({ approverName: '', approverComment: '' });
              setShowFinalizeModal(true);
            }}
            className="px-4 py-2 bg-[--accent-cyan] text-white text-xs font-bold rounded-lg hover:bg-[--accent-cyan]/80 transition flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            승인 추가
          </button>
          {finalization?.status !== 'approved' && (
            <button
              onClick={() => {
                setIsAddingApproval(false);
                setFinalizeForm({ approverName: finalization?.approvedBy || '', approverComment: finalization?.approverComment || '' });
                setShowFinalizeModal(true);
              }}
              className="px-4 py-2 bg-emerald-500/20 text-emerald-400 text-xs font-bold rounded-lg border border-emerald-500/30 hover:bg-emerald-500/30 transition flex items-center gap-1"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              최종승인
            </button>
          )}
        </div>
      </div>

      {finalization?.status === 'approved' && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs">
          <p className="font-bold text-emerald-400">최종승인 완료</p>
          <p className="text-[--text-secondary] mt-1">
            승인자: {finalization.approvedBy} | 승인일: {finalization.approvedAt ? new Date(finalization.approvedAt).toLocaleDateString('ko-KR') : '-'}
          </p>
          {finalization.approverComment && (
            <p className="text-[--text-muted] mt-1">코멘트: {finalization.approverComment}</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">검토 완료</span>
          <div className="text-2xl font-extrabold text-[--accent-cyan] mt-1">{reviewedCount}</div>
          <span className="text-[10px] text-[--text-muted]">/ {items.length}개 항목</span>
        </div>
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">미검토</span>
          <div className="text-2xl font-extrabold text-amber-400 mt-1">{notReviewedCount}</div>
          <span className="text-[10px] text-[--text-muted]">개 항목</span>
        </div>
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">승인 이력</span>
          <div className="text-2xl font-extrabold text-purple-400 mt-1">{finalization?.approvals?.length || 0}</div>
          <span className="text-[10px] text-[--text-muted]">건</span>
        </div>
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">결제 상태</span>
          <div className="mt-1">{getFinalizationBadge(finalization?.status || 'draft')}</div>
        </div>
      </div>

      {finalization?.approvals && finalization.approvals.length > 0 && (
        <Card>
          <h4 className="text-xs font-bold text-[--text-muted] mb-3">승인 이력</h4>
          <div className="space-y-2">
            {finalization.approvals.map((approval) => (
              <div key={approval.id} className="flex items-center gap-3 text-xs p-2 bg-[--bg-elevated] rounded-lg">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-bold text-[--text-primary]">{approval.approverName}</span>
                {approval.approverComment && <span className="text-[--text-muted]">- {approval.approverComment}</span>}
                <span className="ml-auto text-[--text-muted]">{new Date(approval.approvedAt).toLocaleDateString('ko-KR')}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-[--text-primary]">통제항목별 검토 현황</h3>
          <span className="text-xs text-[--text-muted]">{reviewedCount}/{items.length} 검토 완료</span>
        </div>

        <div className="space-y-3">
          {Object.entries(groupedByDomain).map(([domain, domainItems]) => {
            const isExpanded = expandedDomains[domain] !== false;
            const domainReviewed = domainItems.filter(i => i.gap?.operationDetail && i.gap.operationDetail.trim().length > 0).length;
            const domainTotal = domainItems.length;

            return (
              <div key={domain} className="border border-[--border-default] rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleDomain(domain)}
                  className="w-full flex items-center justify-between p-3 bg-[--bg-elevated] hover:bg-[--bg-hover] transition text-left"
                >
                  <div className="flex items-center gap-2">
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-[--text-muted]" /> : <ChevronRight className="w-4 h-4 text-[--text-muted]" />}
                    <span className="text-sm font-bold text-[--text-primary]">{domain}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[--text-muted]">{domainReviewed}/{domainTotal} 검토</span>
                    <div className="w-24 h-1.5 bg-[--bg-surface] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[--accent-cyan] rounded-full transition-all"
                        style={{ width: `${domainTotal > 0 ? (domainReviewed / domainTotal) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="divide-y divide-[--border-default]">
                    {domainItems.map(item => {
                      const hasOperation = item.gap?.operationDetail && item.gap.operationDetail.trim().length > 0;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setSelectedItem(selectedItem?.id === item.id ? null : item)}
                          className={`w-full text-left p-3 hover:bg-[--bg-hover]/30 transition ${selectedItem?.id === item.id ? 'bg-[--accent-cyan]/5' : ''}`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {hasOperation ? (
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              )}
                              <span className="text-xs font-bold text-[--text-muted]">{item.code}</span>
                              <span className="text-xs text-[--text-primary]">{item.title}</span>
                            </div>
                            {hasOperation ? (
                              <Badge variant="low">검토완료</Badge>
                            ) : (
                              <Badge variant="medium">미검토</Badge>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {selectedItem && (
        <Card>
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-bold text-[--text-primary]">{selectedItem.code} {selectedItem.title}</h3>
              <p className="text-xs text-[--text-muted] mt-1">{selectedItem.domain} &gt; {selectedItem.area}</p>
            </div>
            <button
              onClick={() => setSelectedItem(null)}
              className="text-[--text-muted] hover:text-[--text-primary] transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {selectedItem.gap?.operationDetail ? (
            <div className="space-y-3">
              <div className="p-3 bg-[--bg-elevated] rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-bold text-[--text-muted]">검토 상태</span>
                  <Badge variant="low">검토완료</Badge>
                </div>
                <p className="text-xs text-[--text-primary] leading-relaxed whitespace-pre-wrap">{selectedItem.gap.operationDetail}</p>
              </div>
              {selectedItem.gap.managerName && (
                <div className="flex items-center gap-4 text-xs text-[--text-muted]">
                  <span>담당자: <strong className="text-[--text-primary]">{selectedItem.gap.managerName}</strong></span>
                  {selectedItem.gap.reviewDate && <span>검토일: {new Date(selectedItem.gap.reviewDate).toLocaleDateString('ko-KR')}</span>}
                </div>
              )}
            </div>
          ) : (
            <div className="p-6 text-center text-[--text-muted] text-xs">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 text-amber-400" />
              <p>아직 운영현황이 작성되지 않았습니다.</p>
              <p className="mt-1">Gap 운영현황 작성 탭에서 해당 항목의 운영현황을 먼저 작성해주세요.</p>
            </div>
          )}
        </Card>
      )}

      {showFinalizeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl w-full max-w-md shadow-2xl">
            <div className="p-4 border-b border-[--border-default] flex justify-between items-center">
              <h3 className="font-bold text-[--text-primary]">{isAddingApproval ? '승인 추가' : '최종승인'}</h3>
              <button onClick={() => setShowFinalizeModal(false)} className="text-[--text-muted] hover:text-[--text-primary]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-[--text-muted] mb-1">승인자 이름</label>
                <input
                  type="text"
                  value={finalizeForm.approverName}
                  onChange={(e) => setFinalizeForm({ ...finalizeForm, approverName: e.target.value })}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] text-sm outline-none focus:border-[--accent-cyan]"
                  placeholder="홍길동"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[--text-muted] mb-1">코멘트 (선택)</label>
                <textarea
                  value={finalizeForm.approverComment}
                  onChange={(e) => setFinalizeForm({ ...finalizeForm, approverComment: e.target.value })}
                  rows={3}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] text-sm outline-none focus:border-[--accent-cyan]"
                  placeholder="승인 코멘트를 입력하세요."
                />
              </div>
            </div>
            <div className="p-4 border-t border-[--border-default] flex justify-end gap-2">
              <button
                onClick={() => setShowFinalizeModal(false)}
                className="px-4 py-2 bg-[--bg-elevated] text-[--text-secondary] text-xs font-bold rounded-lg border border-[--border-default] hover:bg-[--bg-hover] transition"
              >
                취소
              </button>
              <button
                onClick={handleSaveFinalization}
                disabled={savingFinalize || !finalizeForm.approverName}
                className="px-4 py-2 bg-[--accent-cyan] hover:bg-[--accent-cyan]/80 text-white text-xs font-bold rounded-lg transition disabled:opacity-50"
              >
                {savingFinalize ? '처리 중...' : isAddingApproval ? '승인 추가' : '최종승인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
