'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { CheckSquare, FileText, ChevronDown, ChevronRight, Clock, CheckCircle, Edit3, Save, X, AlertCircle } from 'lucide-react';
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

interface ManualVersion {
  id: string;
  version: string;
  status: string;
  changeLog: string | null;
  createdAt: string;
}

interface OperationManualItem {
  id: string;
  title: string;
  content: string;
  version: string;
  status: string;
  domain: string | null;
  area: string | null;
  submittedAt: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  rejectReason: string | null;
  createdAt: string;
  updatedAt: string;
  approver?: { name: string | null; email: string | null } | null;
  versions?: ManualVersion[];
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
  const [expandedDomains, setExpandedDomains] = useState<Record<string, boolean>>({});
  const [manuals, setManuals] = useState<OperationManualItem[]>([]);
  const [loadingManuals, setLoadingManuals] = useState(false);
  const [selectedManual, setSelectedManual] = useState<OperationManualItem | null>(null);
  const [editManual, setEditManual] = useState(false);
  const [manualForm, setManualForm] = useState({ title: '', content: '', version: '1.0' });
  const [savingManual, setSavingManual] = useState(false);

  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalForm, setApprovalForm] = useState({ approverName: '', approverComment: '' });
  const [savingApproval, setSavingApproval] = useState(false);

  const fetchManuals = useCallback(async () => {
    setLoadingManuals(true);
    try {
      const res = await fetch('/api/manual', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.manuals) setManuals(data.manuals);
      }
    } catch { /* */ }
    setLoadingManuals(false);
  }, []);

  useEffect(() => {
    fetchManuals();
  }, [fetchManuals]);

  const groupedByDomain = useMemo(() => {
    const groups: Record<string, ComplianceItem[]> = {};
    items.forEach(item => {
      if (!groups[item.domain]) groups[item.domain] = [];
      groups[item.domain].push(item);
    });
    return groups;
  }, [items]);

  const reviewedCount = useMemo(() =>
    items.filter(i => i.gap?.operationDetail && i.gap.operationDetail.trim().length > 0).length,
    [items]
  );

  const manualStats = useMemo(() => {
    const total = manuals.length;
    const approved = manuals.filter(m => m.status === 'published').length;
    const draft = manuals.filter(m => m.status === 'draft').length;
    const submitted = manuals.filter(m => m.status === 'submitted').length;
    return { total, approved, draft, submitted };
  }, [manuals]);

  const toggleDomain = (domain: string) => {
    setExpandedDomains(prev => ({ ...prev, [domain]: !prev[domain] }));
  };

  const handleSelectManual = (manual: OperationManualItem) => {
    setSelectedManual(manual);
    setManualForm({ title: manual.title, content: manual.content, version: manual.version });
    setEditManual(false);
  };

  const handleSaveManual = async () => {
    if (!selectedManual) return;
    setSavingManual(true);
    try {
      const res = await fetch('/api/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedManual.id,
          title: manualForm.title,
          content: manualForm.content,
          version: manualForm.version,
        }),
      });
      if (res.ok) {
        showToast('운영명세서가 저장되었습니다.', 'success');
        setEditManual(false);
        fetchManuals();
      } else {
        showToast('저장에 실패했습니다.', 'danger');
      }
    } catch {
      showToast('저장 중 오류가 발생했습니다.', 'danger');
    }
    setSavingManual(false);
  };

  const handleCreateManualFromItem = async (item: ComplianceItem) => {
    if (!item.gap?.operationDetail) {
      showToast('해당 항목의 운영현황이 작성되지 않았습니다.', 'warning');
      return;
    }
    setSavingManual(true);
    try {
      const res = await fetch('/api/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${item.code} ${item.title} 운영명세서`,
          content: item.gap.operationDetail,
          version: '1.0',
        }),
      });
      if (res.ok) {
        showToast('운영명세서가 생성되었습니다.', 'success');
        fetchManuals();
      }
    } catch {
      showToast('생성 중 오류가 발생했습니다.', 'danger');
    }
    setSavingManual(false);
  };

  const handleSubmitForApproval = async (manualId: string) => {
    try {
      const res = await fetch('/api/manual', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: manualId, status: 'submitted' }),
      });
      if (res.ok) {
        showToast('검토 요청이 제출되었습니다.', 'success');
        fetchManuals();
      }
    } catch {
      showToast('제출 중 오류가 발생했습니다.', 'danger');
    }
  };

  const handleApproveManual = async () => {
    if (!selectedManual || !approvalForm.approverName.trim()) return;
    setSavingApproval(true);
    try {
      const res = await fetch('/api/manual', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedManual.id,
          status: 'published',
          approvedBy: approvalForm.approverName,
          approvedAt: new Date().toISOString(),
        }),
      });
      if (res.ok) {
        showToast('운영명세서가 승인되었습니다.', 'success');
        setShowApprovalModal(false);
        setApprovalForm({ approverName: '', approverComment: '' });
        fetchManuals();
      } else {
        showToast('승인 처리에 실패했습니다.', 'danger');
      }
    } catch {
      showToast('승인 중 오류가 발생했습니다.', 'danger');
    }
    setSavingApproval(false);
  };

  const handleRejectManual = async (manualId: string) => {
    const reason = window.prompt('반려 사유를 입력하세요:');
    if (reason === null) return;
    try {
      const res = await fetch('/api/manual', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: manualId, status: 'draft', rejectReason: reason || undefined }),
      });
      if (res.ok) {
        showToast('운영명세서가 반려되었습니다.', 'success');
        fetchManuals();
      }
    } catch {
      showToast('반려 처리 중 오류가 발생했습니다.', 'danger');
    }
  };

  const getManualStatusBadge = (status: string) => {
    switch (status) {
      case 'published': return <Badge variant="low">승인됨</Badge>;
      case 'submitted': return <Badge variant="medium">검토중</Badge>;
      default: return <Badge variant="neutral">임시저장</Badge>;
    }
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
            Gap 운영현황 작성을 완료한 후 운영명세서를 생성하고 승인합니다.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-3 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">운영현황 작성</span>
          <div className="text-xl font-extrabold text-[--accent-cyan] mt-1">{reviewedCount}<span className="text-xs text-[--text-muted]">/{items.length}</span></div>
        </div>
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-3 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">운영명세서</span>
          <div className="text-xl font-extrabold text-purple-400 mt-1">{manualStats.total}</div>
        </div>
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-3 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">승인 완료</span>
          <div className="text-xl font-extrabold text-emerald-400 mt-1">{manualStats.approved}</div>
        </div>
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-3 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">검토 요청</span>
          <div className="text-xl font-extrabold text-amber-400 mt-1">{manualStats.submitted}</div>
        </div>
      </div>

      {finalization?.approvals && finalization.approvals.length > 0 && (
        <Card className="p-4">
          <h4 className="text-xs font-bold text-[--text-muted] mb-2">전체 승인 이력</h4>
          <div className="flex flex-wrap gap-2">
            {finalization.approvals.map((approval) => (
              <div key={approval.id} className="flex items-center gap-2 text-[10px] p-1.5 bg-[--bg-elevated] rounded-lg border border-[--border-default]">
                <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="font-bold text-[--text-primary]">{approval.approverName}</span>
                {approval.approverComment && <span className="text-[--text-muted]">({approval.approverComment})</span>}
                <span className="text-[--text-muted]">{new Date(approval.approvedAt).toLocaleDateString('ko-KR')}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-[--text-primary] text-sm">통제항목별 검토</h3>
            <span className="text-[10px] text-[--text-muted]">{reviewedCount}/{items.length}</span>
          </div>
          <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
            {Object.entries(groupedByDomain).map(([domain, domainItems]) => {
              const isExpanded = expandedDomains[domain] !== false;
              const domainReviewed = domainItems.filter(i => i.gap?.operationDetail && i.gap.operationDetail.trim().length > 0).length;
              const domainTotal = domainItems.length;
              return (
                <div key={domain} className="border border-[--border-default] rounded-lg overflow-hidden">
                  <button
                    onClick={() => toggleDomain(domain)}
                    className="w-full flex items-center justify-between p-2 bg-[--bg-elevated] hover:bg-[--bg-hover] transition text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      {isExpanded ? <ChevronDown className="w-3 h-3 text-[--text-muted]" /> : <ChevronRight className="w-3 h-3 text-[--text-muted]" />}
                      <span className="text-[11px] font-bold text-[--text-primary]">{domain}</span>
                    </div>
                    <span className="text-[10px] text-[--text-muted]">{domainReviewed}/{domainTotal}</span>
                  </button>
                  {isExpanded && (
                    <div className="divide-y divide-[--border-default]">
                      {domainItems.map(item => {
                        const hasOperation = item.gap?.operationDetail && item.gap.operationDetail.trim().length > 0;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              const existing = manuals.find(m => m.title.startsWith(item.code));
                              if (existing) handleSelectManual(existing);
                            }}
                            className="w-full text-left p-2 hover:bg-[--bg-hover]/30 transition flex items-center justify-between"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {hasOperation ? <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" /> : <Clock className="w-3 h-3 text-amber-400 shrink-0" />}
                              <span className="text-[10px] font-bold text-[--text-muted] shrink-0">{item.code}</span>
                              <span className="text-[10px] text-[--text-primary] truncate">{item.title}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0 ml-1">
                              {hasOperation && !manuals.find(m => m.title.startsWith(item.code)) && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleCreateManualFromItem(item); }}
                                  className="text-[9px] text-[--accent-cyan] hover:underline"
                                >
                                  생성
                                </button>
                              )}
                              {hasOperation ? <Badge variant="low">완료</Badge> : <Badge variant="medium">미작성</Badge>}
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

        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-[--text-primary] text-sm">운영명세서 목록</h3>
            {loadingManuals && <span className="text-[10px] text-[--text-muted] animate-pulse">로딩...</span>}
          </div>
          {manuals.length === 0 ? (
            <div className="p-8 text-center text-[--text-muted] text-xs">
              <FileText className="w-10 h-10 mx-auto mb-2 text-slate-600" />
              <p>생성된 운영명세서가 없습니다.</p>
              <p className="mt-1">좌측 통제항목에서 "생성" 버튼을 클릭하세요.</p>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
              {manuals.map(manual => (
                <button
                  key={manual.id}
                  onClick={() => handleSelectManual(manual)}
                  className={`w-full text-left p-2.5 border rounded-lg transition text-xs ${selectedManual?.id === manual.id ? 'border-[--accent-cyan] bg-[--accent-cyan]/5' : 'border-[--border-default] hover:bg-[--bg-hover]/40'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[--text-primary] truncate">{manual.title}</div>
                      <div className="text-[10px] text-[--text-muted] mt-0.5">
                        v{manual.version} | {new Date(manual.updatedAt).toLocaleDateString('ko-KR')}
                        {manual.approvedBy && ` | 승인: ${manual.approvedBy}`}
                        {manual.approvedAt && ` (${new Date(manual.approvedAt).toLocaleDateString('ko-KR')})`}
                      </div>
                    </div>
                    {getManualStatusBadge(manual.status)}
                  </div>
                </button>
              ))}
            </div>
          )}

          {selectedManual && (
            <div className="mt-4 border-t border-[--border-default] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[--text-primary]">상세 보기</h4>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setEditManual(!editManual)}
                    className="text-[10px] text-[--accent-cyan] hover:underline flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" /> {editManual ? '취소' : '편집'}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">제목</label>
                <input
                  type="text"
                  value={manualForm.title}
                  onChange={(e) => setManualForm({ ...manualForm, title: e.target.value })}
                  disabled={!editManual}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan] disabled:opacity-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-[--text-muted] mb-1">버전</label>
                  <input
                    type="text"
                    value={manualForm.version}
                    onChange={(e) => setManualForm({ ...manualForm, version: e.target.value })}
                    disabled={!editManual}
                    className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[--text-muted] mb-1">상태</label>
                  <div className="p-2">{getManualStatusBadge(selectedManual.status)}</div>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">내용</label>
                <textarea
                  value={manualForm.content}
                  onChange={(e) => setManualForm({ ...manualForm, content: e.target.value })}
                  disabled={!editManual}
                  rows={6}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan] leading-relaxed disabled:opacity-50"
                />
              </div>

              {selectedManual.versions && selectedManual.versions.length > 0 && (
                <div className="border-t border-[--border-default] pt-3">
                  <h5 className="text-[10px] font-bold text-[--text-muted] mb-2">버전 이력</h5>
                  <div className="space-y-1 max-h-[100px] overflow-y-auto">
                    {selectedManual.versions.map(v => (
                      <div key={v.id} className="flex items-center gap-2 text-[10px] p-1.5 bg-[--bg-elevated] rounded">
                        <span className="font-bold text-[--text-primary]">v{v.version}</span>
                        <span className="text-[--text-muted]">{new Date(v.createdAt).toLocaleDateString('ko-KR')}</span>
                        {v.changeLog && <span className="text-[--text-muted] truncate">- {v.changeLog}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {editManual && (
                <div className="flex justify-end gap-2 pt-2 border-t border-[--border-default]">
                  <button
                    onClick={() => { setEditManual(false); setManualForm({ title: selectedManual.title, content: selectedManual.content, version: selectedManual.version }); }}
                    className="px-3 py-1.5 bg-[--bg-elevated] text-[--text-secondary] text-[10px] font-bold rounded-lg border border-[--border-default] hover:bg-[--bg-hover] transition"
                  >
                    취소
                  </button>
                  <button
                    onClick={handleSaveManual}
                    disabled={savingManual}
                    className="px-3 py-1.5 bg-[--accent-cyan] hover:bg-[--accent-cyan]/80 text-white text-[10px] font-bold rounded-lg transition disabled:opacity-50 flex items-center gap-1"
                  >
                    <Save className="w-3 h-3" /> {savingManual ? '저장 중...' : '저장'}
                  </button>
                </div>
              )}

              {!editManual && (
                <div className="flex gap-2 pt-2 border-t border-[--border-default]">
                  {selectedManual.status === 'draft' && (
                    <button
                      onClick={() => handleSubmitForApproval(selectedManual.id)}
                      className="px-3 py-1.5 bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded-lg border border-amber-500/30 hover:bg-amber-500/30 transition flex items-center gap-1"
                    >
                      검토 요청
                    </button>
                  )}
                  {selectedManual.status === 'submitted' && (
                    <>
                      <button
                        onClick={() => setShowApprovalModal(true)}
                        className="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded-lg border border-emerald-500/30 hover:bg-emerald-500/30 transition flex items-center gap-1"
                      >
                        <CheckSquare className="w-3 h-3" /> 승인
                      </button>
                      <button
                        onClick={() => handleRejectManual(selectedManual.id)}
                        className="px-3 py-1.5 bg-red-500/20 text-red-400 text-[10px] font-bold rounded-lg border border-red-500/30 hover:bg-red-500/30 transition flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> 반려
                      </button>
                    </>
                  )}
                  {selectedManual.status === 'published' && selectedManual.approvedBy && (
                    <div className="flex items-center gap-2 text-[10px] p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/30">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="font-bold text-emerald-400">승인됨</span>
                      <span className="text-[--text-muted]">by {selectedManual.approvedBy}</span>
                      {selectedManual.approvedAt && (
                        <span className="text-[--text-muted]">{new Date(selectedManual.approvedAt).toLocaleDateString('ko-KR')}</span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {showApprovalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl w-full max-w-md shadow-2xl">
            <div className="p-4 border-b border-[--border-default] flex justify-between items-center">
              <h3 className="font-bold text-[--text-primary]">운영명세서 승인</h3>
              <button onClick={() => setShowApprovalModal(false)} className="text-[--text-muted] hover:text-[--text-primary]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="text-xs text-[--text-secondary] p-2 bg-[--bg-elevated] rounded-lg">
                <p className="font-bold text-[--text-primary]">{selectedManual?.title}</p>
                <p className="text-[--text-muted] mt-0.5">v{selectedManual?.version}</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-[--text-muted] mb-1">승인자 이름</label>
                <input
                  type="text"
                  value={approvalForm.approverName}
                  onChange={(e) => setApprovalForm({ ...approvalForm, approverName: e.target.value })}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] text-sm outline-none focus:border-[--accent-cyan]"
                  placeholder="홍길동"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[--text-muted] mb-1">코멘트 (선택)</label>
                <textarea
                  value={approvalForm.approverComment}
                  onChange={(e) => setApprovalForm({ ...approvalForm, approverComment: e.target.value })}
                  rows={3}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] text-sm outline-none focus:border-[--accent-cyan]"
                  placeholder="승인 코멘트를 입력하세요."
                />
              </div>
            </div>
            <div className="p-4 border-t border-[--border-default] flex justify-end gap-2">
              <button
                onClick={() => setShowApprovalModal(false)}
                className="px-4 py-2 bg-[--bg-elevated] text-[--text-secondary] text-xs font-bold rounded-lg border border-[--border-default] hover:bg-[--bg-hover] transition"
              >
                취소
              </button>
              <button
                onClick={handleApproveManual}
                disabled={savingApproval || !approvalForm.approverName.trim()}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg transition disabled:opacity-50"
              >
                {savingApproval ? '처리 중...' : '승인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
