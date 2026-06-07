'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { CheckSquare, FileText, Printer, Plus, Trash2, Edit3, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';

interface ManualItem {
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
  versions?: { id: string; version: string; status: string; changeLog: string | null; createdAt: string }[];
}

interface ComplianceItem {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  gap: { status: string; operationDetail: string | null } | null;
}

interface Finalization {
  id?: string;
  status: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  approverComment?: string | null;
  approvals?: { id: string; approverName: string; approverComment?: string | null; approvedAt: string }[];
}

interface ManualTabProps {
  manuals: ManualItem[];
  items: ComplianceItem[];
  finalization: Finalization | null;
  onSaveManual: (data: { id?: string; title: string; content: string; version: string }) => Promise<void>;
  onDeleteManual: (id: string) => Promise<void>;
  onSaveFinalization: (status: string, addApproval?: { approverName: string; approverComment: string }) => Promise<void>;
  onRefresh: () => void;
  showToast: (message: string, type?: 'success' | 'warning' | 'danger') => void;
}

export function ManualTab({
  manuals, items, finalization,
  onSaveManual, onDeleteManual, onSaveFinalization, onRefresh, showToast
}: ManualTabProps) {
  const [selectedManual, setSelectedManual] = useState<ManualItem | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', version: '1.0' });
  const [saving, setSaving] = useState(false);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [isAddingApproval, setIsAddingApproval] = useState(false);
  const [finalizeForm, setFinalizeForm] = useState({ approverName: '', approverComment: '' });
  const [savingFinalize, setSavingFinalize] = useState(false);

  const yCount = items.filter(i => i.gap?.status === 'Y').length;
  const pCount = items.filter(i => i.gap?.status === 'P').length;
  const nCount = items.filter(i => i.gap?.status === 'N').length;
  const naCount = items.filter(i => i.gap?.status === 'NA').length;
  const assessed = yCount + pCount + nCount + naCount;
  const score = assessed > 0 ? Math.round((yCount / assessed) * 100) : 0;
  const writtenCount = items.filter(i => i.gap?.operationDetail && i.gap.operationDetail.trim().length > 0).length;

  const getManualStatusBadge = (status: string) => {
    switch (status) {
      case 'published': return <Badge variant="low">승인됨</Badge>;
      case 'submitted': return <Badge variant="medium">검토중</Badge>;
      case 'rejected': return <Badge variant="critical">반려됨</Badge>;
      default: return <Badge variant="neutral">임시저장</Badge>;
    }
  };

  const handleSaveManual = async () => {
    setSaving(true);
    try {
      await onSaveManual(form);
      setEditMode(false);
      setSelectedManual(null);
      showToast('운영명세서가 저장되었습니다.', 'success');
    } catch {
      showToast('저장 중 오류가 발생했습니다.', 'danger');
    }
    setSaving(false);
  };

  const handleDeleteManual = async (id: string) => {
    if (!confirm('이 운영명세서를 삭제하시겠습니까?')) return;
    try {
      await onDeleteManual(id);
      setSelectedManual(null);
      showToast('운영명세서가 삭제되었습니다.', 'success');
    } catch {
      showToast('삭제 중 오류가 발생했습니다.', 'danger');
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
      showToast(isAddingApproval ? '승인이 추가되었습니다.' : '최종결제가 완료되었습니다.', 'success');
    } catch {
      showToast('저장 중 오류가 발생했습니다.', 'danger');
    }
    setSavingFinalize(false);
  };

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-lg font-bold text-[--text-primary] flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-[--accent-cyan]" />
            운영명세서 최종결제
          </h2>
          <p className="text-xs text-[--text-secondary] mt-1">Gap 상세 결과에서 작성한 운영현황을 검토하고 최종 승인합니다.</p>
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

      {/* 최종결제 완료 상태 */}
      {finalization?.status === 'approved' && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs">
          <p className="font-bold text-emerald-400">최종결제 완료</p>
          <p className="text-[--text-secondary] mt-1">
            승인자: {finalization.approvedBy} | 승인일: {finalization.approvedAt ? new Date(finalization.approvedAt).toLocaleDateString('ko-KR') : '-'}
          </p>
          {finalization.approverComment && (
            <p className="text-[--text-muted] mt-1">코멘트: {finalization.approverComment}</p>
          )}
        </div>
      )}

      {/* 승인 이력 */}
      {finalization?.approvals && finalization.approvals.length > 0 && (
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4">
          <h4 className="text-xs font-bold text-[--text-muted] mb-3">승인 이력</h4>
          <div className="space-y-2">
            {finalization.approvals.map((approval) => (
              <div key={approval.id} className="flex items-center gap-3 text-xs p-2 bg-[--bg-elevated] rounded-lg">
                <span className="font-bold text-[--text-primary]">{approval.approverName}</span>
                {approval.approverComment && <span className="text-[--text-muted]">- {approval.approverComment}</span>}
                <span className="ml-auto text-[--text-muted]">{new Date(approval.approvedAt).toLocaleDateString('ko-KR')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">운영현황 작성 완료</span>
          <div className="text-2xl font-extrabold text-[--accent-cyan] mt-1">{writtenCount}</div>
          <span className="text-[10px] text-[--text-muted]">/ {items.length}개</span>
        </div>
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">운영명세서</span>
          <div className="text-2xl font-extrabold text-purple-400 mt-1">{manuals.length}</div>
          <span className="text-[10px] text-[--text-muted]">개 문서</span>
        </div>
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">컴플라이언스 점수</span>
          <div className="text-2xl font-extrabold text-emerald-400 mt-1">{score}%</div>
          <span className="text-[10px] text-[--text-muted]">이행률</span>
        </div>
        <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
          <span className="text-[10px] font-bold text-[--text-muted] block">결제 상태</span>
          <div className="mt-1">{getManualStatusBadge(finalization?.status || 'draft')}</div>
        </div>
      </div>

      {/* 진행률 */}
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-[--text-primary]">운영현황 작성 진행률</h3>
          <span className="text-xl font-bold text-[--accent-cyan]">{Math.round((writtenCount / items.length) * 100)}%</span>
        </div>
        <ProgressBar progress={Math.round((writtenCount / items.length) * 100)} label="작성 완료율" variant="success" />
        <div className="mt-3 text-xs text-[--text-secondary]">
          미작성 항목: {items.length - writtenCount}개
        </div>
      </Card>

      {/* 운영명세서 목록 */}
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-[--text-primary]">운영명세서 목록</h3>
          <button
            onClick={() => {
              setForm({ title: '', content: '', version: '1.0' });
              setEditMode(true);
              setSelectedManual(null);
            }}
            className="px-3 py-1.5 bg-[--accent-cyan]/20 text-[--accent-cyan] text-[10px] font-bold rounded-lg border border-[--accent-cyan]/30 hover:bg-[--accent-cyan]/30 transition flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />새 명세서
          </button>
        </div>

        {manuals.length === 0 ? (
          <div className="p-8 text-center text-[--text-muted] text-xs">
            <FileText className="w-12 h-12 mx-auto mb-2 text-slate-600" />
            <p>작성된 운영명세서가 없습니다.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {manuals.map((manual) => (
              <div
                key={manual.id}
                className={`p-3 border rounded-lg cursor-pointer transition ${selectedManual?.id === manual.id ? 'border-[--accent-cyan] bg-[--accent-cyan]/5' : 'border-[--border-default] hover:bg-[--bg-hover]/40'}`}
                onClick={() => {
                  setSelectedManual(manual);
                  setForm({ title: manual.title, content: manual.content, version: manual.version });
                  setEditMode(false);
                }}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-sm font-bold text-[--text-primary]">{manual.title}</h4>
                    <p className="text-[10px] text-[--text-muted] mt-0.5">v{manual.version} | {new Date(manual.updatedAt).toLocaleDateString('ko-KR')}</p>
                  </div>
                  {getManualStatusBadge(manual.status)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 편집/상세 영역 */}
      {(editMode || selectedManual) && (
        <Card>
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-[--text-primary]">{editMode ? '새 운영명세서 작성' : '운영명세서 상세'}</h3>
            <div className="flex gap-2">
              <button
                onClick={() => { setEditMode(false); setSelectedManual(null); }}
                className="px-3 py-1.5 text-[10px] font-bold text-[--text-muted] hover:text-[--text-primary] transition"
              >
                <X className="w-3.5 h-3.5 inline" /> 닫기
              </button>
              {!editMode && selectedManual && (
                <button
                  onClick={() => setEditMode(true)}
                  className="px-3 py-1.5 bg-[--bg-elevated] text-[--text-secondary] text-[10px] font-bold rounded-lg border border-[--border-default] hover:bg-[--bg-hover] transition flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" /> 편집
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-[--text-muted] mb-1">제목</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                disabled={!editMode}
                className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan] disabled:opacity-50"
                placeholder="운영명세서 제목"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">버전</label>
                <input
                  type="text"
                  value={form.version}
                  onChange={(e) => setForm({ ...form, version: e.target.value })}
                  disabled={!editMode}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan] disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">상태</label>
                <div className="p-2">{getManualStatusBadge(selectedManual?.status || 'draft')}</div>
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[--text-muted] mb-1">내용</label>
              <textarea
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                disabled={!editMode}
                rows={10}
                className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan] leading-relaxed disabled:opacity-50"
                placeholder="운영명세서 내용을 작성하세요."
              />
            </div>

            {editMode && (
              <div className="flex justify-end gap-2 pt-2 border-t border-[--border-default]">
                <button
                  onClick={() => { setEditMode(false); if (!selectedManual) setForm({ title: '', content: '', version: '1.0' }); }}
                  className="px-4 py-2 bg-[--bg-elevated] text-[--text-secondary] text-xs font-bold rounded-lg border border-[--border-default] hover:bg-[--bg-hover] transition"
                >
                  취소
                </button>
                <button
                  onClick={handleSaveManual}
                  disabled={saving}
                  className="px-4 py-2 bg-[--accent-cyan] hover:bg-[--accent-cyan]/80 text-white text-xs font-bold rounded-lg transition disabled:opacity-50 flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? '저장 중...' : '저장'}
                </button>
              </div>
            )}

            {!editMode && selectedManual && (
              <div className="flex justify-end gap-2 pt-2 border-t border-[--border-default]">
                <button
                  onClick={() => handleDeleteManual(selectedManual.id)}
                  className="px-3 py-1.5 bg-red-500/10 text-red-400 text-[10px] font-bold rounded-lg border border-red-500/30 hover:bg-red-500/20 transition flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> 삭제
                </button>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* 최종결제 모달 */}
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
