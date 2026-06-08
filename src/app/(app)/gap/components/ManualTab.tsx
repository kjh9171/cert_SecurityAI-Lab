'use client';

import React, { useState } from 'react';
import { Printer, Plus, X, CheckSquare, FileCheck, Clock, UserCheck, ArrowRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { ComplianceItem, Finalization, FinalizeStats } from './types';

interface ManualTabProps {
  items: ComplianceItem[];
  finalization: Finalization | null;
  stats?: FinalizeStats;
  onAddApproval: (approverName: string, approverComment: string) => Promise<void>;
  onFinalize: (status: string, approverName?: string, approverComment?: string) => Promise<void>;
  showToast: (message: string, type?: 'success' | 'warning' | 'danger') => void;
  onRefresh?: () => void;
  userRole?: string;
  onRevertFinalize?: () => Promise<void>;
}

interface ApprovalItem {
  id?: string;
  approverName: string;
  approverComment?: string | null;
  approvedAt: string;
}

export function ManualTab({
  items,
  finalization,
  stats,
  onAddApproval,
  onFinalize,
  showToast,
  onRefresh,
  userRole,
  onRevertFinalize,
}: ManualTabProps) {
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalMode, setApprovalMode] = useState<'add' | 'final'>('final');
  const [isAddingApproval, setIsAddingApproval] = useState(false);
  const [saveState, setSaveState] = useState(false);
  const [approverName, setApproverName] = useState(finalization?.approvedBy || '');
  const [approverComment, setApproverComment] = useState(finalization?.approverComment || '');

  const yCount = items.filter(i => i.gap?.status === 'Y').length;
  const pCount = items.filter(i => i.gap?.status === 'P').length;
  const nCount = items.filter(i => i.gap?.status === 'N').length;
  const naCount = items.filter(i => i.gap?.status === 'NA').length;
  const assessed = yCount + pCount + nCount + naCount;
  const complianceScore = assessed > 0 ? Math.round((yCount / assessed) * 100) : 0;
  const writtenCount = items.filter(i => i.gap?.operationDetail && i.gap.operationDetail.trim().length > 0).length;

  const isApproved = finalization?.status === 'approved';
  const isInProgress = finalization?.status === 'in_progress';
  const approvals = (finalization?.approvals || []) as ApprovalItem[];

  // 검토 현황 통계 (최종승인 버튼의 맥락 정보로 활용)
  const assessedForFinalize = items.filter(i => i.gap?.status !== undefined && i.gap?.status !== null && i.gap?.operationDetail && i.gap.operationDetail.trim().length > 0).length;

  const renderProgressRing = () => {
    const circumference = 2 * Math.PI;
    const strokeDashoffset = circumference - (complianceScore / 100) * circumference;

    return (
      <div className="relative w-40 h-40 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90">
          <circle cx="50%" cy="50%" r="42%" fill="transparent" stroke="var(--border-default)" strokeWidth="8" />
          <circle
            cx="50%" cy="50%" r="42%"
            fill="transparent"
            stroke={
              complianceScore >= 80 ? 'var(--accent-green)' :
              complianceScore >= 60 ? 'var(--accent-yellow)' :
              complianceScore >= 40 ? 'var(--accent-blue)' : 'var(--accent-red)'
            }
            strokeWidth="8"
            strokeDasharray={circumference * 100}
            strokeDashoffset={strokeDashoffset * 100}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute text-center">
          <span className="text-3xl font-extrabold text-[--text-primary]">{complianceScore}%</span>
          <p className="text-[10px] text-[--accent-cyan] font-semibold uppercase tracking-wider">준수점수</p>
        </div>
      </div>
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Y': return <StatusBadge status="Y" size="sm" />;
      case 'P': return <StatusBadge status="P" size="sm" />;
      case 'N': return <StatusBadge status="N" size="sm" />;
      case 'NA': return <StatusBadge status="NA" size="sm" />;
      default: return <StatusBadge status="-" size="sm" />;
    }
  };

  const getApprovalStatusBadge = (status?: string) => {
    switch (status) {
      case 'approved': return <StatusBadge status="completed" size="sm" />;
      case 'in_progress': return <StatusBadge status="in_progress" size="sm" />;
      default: return <StatusBadge status="draft" size="sm" />;
    }
  };

  const handleSaveApproval = async () => {
    setSaveState(true);
    try {
      if (isAddingApproval) {
        await onAddApproval(approverName, approverComment);
        showToast('1차 검토가 완료되었습니다.', 'success');
      } else {
          await onFinalize(
            'approved',
            approverName || finalization?.approvedBy || undefined,
            approverComment || finalization?.approverComment || undefined
          );
        showToast('최종 승인이 완료되었습니다.', 'success');
      }
      setShowApprovalModal(false);
      setApproverName(finalization?.approvedBy || '');
      setApproverComment(finalization?.approverComment || '');
    } catch {
      showToast('저장 중 오류가 발생했습니다.', 'danger');
    } finally {
      setSaveState(false);
    }
  };

  const handleCloseModal = () => {
    setShowApprovalModal(false);
    setIsAddingApproval(false);
    setApproverName(finalization?.approvedBy || '');
    setApproverComment(finalization?.approverComment || '');
  };

  const handleOpenModal = (mode: 'add' | 'final', isAdd?: boolean) => {
    setApprovalMode(mode);
    setIsAddingApproval(isAdd || false);
    setApproverName(finalization?.approvedBy || '');
    setApproverComment(finalization?.approverComment || '');
    setShowApprovalModal(true);
  };

  return (
    <div className="space-y-6">
      {/* 헤더 영역 */}
      <div className="flex flex-col gap-4">
        <Card className="overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center p-6">
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-3">
                <CheckSquare className="w-6 h-6 text-[--accent-cyan]" />
                <h2 className="text-lg font-bold text-[--text-primary]">Gap 분석 운영명세서 검토 및 승인</h2>
              </div>
              <p className="text-xs text-[--text-secondary] leading-relaxed max-w-xl">
                ISMS-P 84 개 통제항목별 Gap 분석 결과를 바탕으로 운영명세서를 검토하고 최종 승인을 진행합니다.
                전체 준수점수가 <strong className="text-[--accent-cyan]">{complianceScore}%</strong>로 인증 심사 대비 준비 상태를 확인하세요.
              </p>
            </div>
            <div className="flex justify-center shrink-0">
              {renderProgressRing()}
            </div>
          </div>
        </Card>

        {/* 승인 완료 시 상단에 표시되는 간략 상태 */}
        {isApproved && (
          <Card className="p-3 bg-emerald-500/10 border-emerald-500/30">
            <div className="flex items-center gap-3 text-xs">
              <CheckSquare className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <p className="font-bold text-emerald-400">최종결제 완료</p>
                <p className="text-[--text-secondary] mt-0.5">
                  승인자: {finalization?.approvedBy} |{' '}
                  {finalization?.approvedAt ? new Date(finalization.approvedAt).toLocaleDateString('ko-KR') : '-'}
                </p>
                {finalization?.approverComment && (
                  <p className="text-[--text-muted] mt-0.5">코멘트: {finalization.approverComment}</p>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* 통계 카드 영역 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="text-center p-5 hover:border-[--accent-cyan]/30 transition-colors cursor-default">
          <div className="flex flex-col items-center justify-center h-full space-y-2">
            <FileCheck className="w-5 h-5 text-[--accent-cyan]" />
            <span className="text-[10px] font-bold text-[--text-muted] uppercase tracking-wider">운영현황 작성 완료</span>
            <div className="text-3xl font-extrabold text-[--accent-cyan]">{writtenCount}</div>
            <span className="text-[10px] text-[--text-muted]">/ {items.length}개</span>
          </div>
        </Card>

        <Card className="text-center p-5 hover:border-[--accent-cyan]/30 transition-colors cursor-default">
          <div className="flex flex-col items-center justify-center h-full space-y-2">
            <Clock className="w-5 h-5 text-purple-400" />
            <span className="text-[10px] font-bold text-[--text-muted] uppercase tracking-wider">총 항목 수</span>
            <div className="text-3xl font-extrabold text-purple-400">{items.length}</div>
            <span className="text-[10px] text-[--text-muted]">통제항목</span>
          </div>
        </Card>

        <Card className="text-center p-5 hover:border-[--accent-cyan]/30 transition-colors cursor-default">
          <div className="flex flex-col items-center justify-center h-full space-y-2">
            <UserCheck className="w-5 h-5 text-emerald-400" />
            <span className="text-[10px] font-bold text-[--text-muted] uppercase tracking-wider">컴플라이언스 점수</span>
            <div className="text-3xl font-extrabold text-emerald-400">{complianceScore}%</div>
            <span className="text-[10px] text-[--text-muted]">이행률</span>
          </div>
        </Card>

        <Card className="text-center p-5 hover:border-[--accent-cyan]/30 transition-colors cursor-default">
          <div className="flex flex-col items-center justify-center h-full space-y-2">
            <div className="text-xl font-bold">{getApprovalStatusBadge(finalization?.status)}</div>
            <span className="text-[10px] font-bold text-[--text-muted] uppercase tracking-wider">결제 상태</span>
          </div>
        </Card>
      </div>

      {/* Gap 항목 테이블 */}
      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between px-5 py-3 border-b border-[--border-default] bg-[--bg-elevated]">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-[--text-primary]">Gap 항목 검토 목록</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[--accent-cyan]/10 text-[--accent-cyan] border border-[--accent-cyan]/30">
                {items.length} 개
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-[--text-secondary] mr-2 border-r border-[--border-default] pr-3">
                <span className="font-bold text-emerald-400">{yCount}개</span> 이행 |
                <span className="font-bold text-amber-400 ml-2">{pCount}개</span> 부분 |
                <span className="font-bold text-red-400 ml-2">{nCount}개</span> 미이행 |
                <span className="font-bold text-slate-400 ml-2">{naCount}개</span> N/A
              </div>
              {/* 액션 버튼 — 목록 우측 상단에 배치 & 검토 현황 요약 */}
              {!isApproved ? (
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-[10px] text-[--text-muted] whitespace-nowrap">
                    <span className="text-emerald-400 font-bold">{assessedForFinalize}</span>/
                    <span className="text-[--text-secondary]">{items.length}</span>개 검토완료
                  </span>
                  <button
                    onClick={() => handleOpenModal('add', true)}
                    className="px-3 py-1.5 text-[10px] font-bold rounded-lg border border-[--border-default] text-[--text-secondary] hover:bg-[--bg-hover] hover:text-[--text-primary] transition flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    1차검토자
                  </button>
                  <button
                    onClick={() => handleOpenModal('final', false)}
                    className="px-3 py-1.5 text-[10px] font-bold rounded-lg bg-[--accent-cyan] text-white hover:bg-[--accent-cyan]/80 shadow-sm shadow-cyan-500/20 transition flex items-center gap-1.5"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    최종 승인자
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    <CheckSquare className="w-3 h-3" /> 승인 완료
                  </span>
                  {userRole === 'ADMIN' && (
                    <button
                      onClick={() => {
                        if (window.confirm('최종 승인을 되돌리시겠습니까? 되돌리면 다시 수정 및 1차 검토가 가능합니다.')) {
                          onRevertFinalize?.();
                        }
                      }}
                      className="px-3 py-1.5 text-[10px] font-bold rounded-lg border border-amber-500/30 text-amber-400 hover:bg-amber-500/10 transition flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      되돌리기
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[--bg-elevated] text-[--text-muted] font-bold text-xs border-b border-[--border-default]">
                  <th className="p-3 min-w-[100px]">통제코드</th>
                  <th className="p-3 min-w-[120px]">도메인</th>
                  <th className="p-3 min-w-[250px]">제목</th>
                  <th className="p-3 min-w-[80px] text-center">상태</th>
                  <th className="p-3 min-w-[150px]">5W1H 요약</th>
                  <th className="p-3 min-w-[120px] text-center">증적 상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[--border-default]">
                {items.map((item) => {
                  const gap = item.gap || { status: 'NA', operationDetail: '', relatedDocs: '' };
                  return (
                    <tr
                      key={item.id}
                      className="group hover:bg-[--bg-hover]/40 transition-colors text-xs"
                    >
                      <td className="p-3 font-mono font-bold text-[--text-primary]">{item.code}</td>
                      <td className="p-3 text-[--text-secondary] capitalize">{item.domain}</td>
                      <td className="p-3 max-w-[200px] truncate text-[--text-primary]">{item.title}</td>
                      <td className="p-3 text-center">{getStatusBadge(gap?.status || '-')}</td>
                      <td className="p-3 max-w-[220px] text-[--text-secondary]">
                        {gap?.operationDetail && gap.operationDetail.trim().length > 0 ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[--accent-green]/10 text-emerald-500 border border-emerald-500/30">
                              <CheckSquare className="w-2.5 h-2.5" /> 작성됨
                            </span>
                            <p className="text-[10px] text-[--text-muted] leading-tight line-clamp-2 break-words">
                              {gap.operationDetail.length > 60
                                ? gap.operationDetail.substring(0, 60) + '...'
                                : gap.operationDetail}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[--bg-elevated] text-slate-500 border border-[--border-default]">
                              <FileCheck className="w-2.5 h-2.5" /> 미작성
                            </span>
                            <p className="text-[10px] text-slate-600 italic">
                              Gap 운영현황 작성탭에서 5W1H 작성 필요
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {gap?.relatedDocs && gap.relatedDocs.trim().length > 0 ? (
                          <Badge variant="low" size="sm">증적완료</Badge>
                        ) : (
                          <Badge variant="neutral" size="sm">미첨부</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 border-t border-[--border-default] bg-[--bg-elevated] text-xs text-[--text-muted] flex justify-between">
            <span>총 {items.length}개 항목 중 {yCount + pCount + nCount}개 평가 완료</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" />이행: {yCount}</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" />부분: {pCount}</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500" />미이행: {nCount}</span>
            </div>
          </div>
        </div>
      </Card>

      {/* 승인 이력 영역 */}
      {approvals.length > 0 && (
        <Card>
          <div className="p-4 border-b border-[--border-default] bg-[--bg-elevated]">
            <h4 className="font-bold text-[--text-primary] text-sm flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-400" /> 승인 이력
            </h4>
          </div>
          <div className="p-4 space-y-3">
            {approvals.map((approval, index) => (
              <div
                key={approval.id || index}
                className="flex items-start gap-3 p-3 rounded-lg bg-[--bg-hover] border border-[--border-default]/50"
              >
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[--text-primary] text-sm">{approval.approverName}</p>
                  {approval.approverComment && (
                    <p className="text-xs text-[--text-muted] mt-0.5 line-clamp-2">{approval.approverComment}</p>
                  )}
                  <p className="text-[10px] text-[--text-secondary] mt-1">승인일시: {new Date(approval.approvedAt).toLocaleString('ko-KR')}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 승인 추가 모달 */}
      {showApprovalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-[--border-default] flex justify-between items-center">
              <h3 className="font-bold text-[--text-primary] text-sm">{isAddingApproval ? '1차 검토' : '최종 승인'}</h3>
              <button onClick={handleCloseModal} className="text-[--text-muted] hover:text-[--text-primary] transition-colors" aria-label="닫기">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[--text-muted] mb-1.5">승인자 이름</label>
                <input
                  type="text"
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="홍길동"
                  className="w-full px-3 py-2 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] text-sm outline-none focus:border-[--accent-cyan] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[--text-muted] mb-1.5">코멘트 (선택)</label>
                <textarea
                  value={approverComment}
                  onChange={(e) => setApproverComment(e.target.value)}
                  rows={3}
                  placeholder="승인 코멘트를 입력하세요 (예: 모든 항목 검토 완료, 추가 보완 필요 등)"
                  className="w-full px-3 py-2 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] text-sm outline-none focus:border-[--accent-cyan] resize-none transition-colors"
                />
              </div>

              <Card size="sm" variant="outlined" className="p-3">
                <p className="text-xs text-[--text-secondary] leading-relaxed">
                  현재 준수점수: <strong className="text-[--accent-cyan]">{complianceScore}%</strong> |
                  작성 완료: <strong className="text-emerald-400">{writtenCount}/{items.length}개</strong>
                </p>
              </Card>
            </div>

            <div className="p-4 border-t border-[--border-default] flex justify-end gap-2">
              <Button variant="ghost" onClick={handleCloseModal} disabled={saveState}>취소</Button>
              <Button
                variant="primary"
                onClick={handleSaveApproval}
                disabled={saveState || !approverName.trim()}
                icon={saveState ? null : <ArrowRight className="w-4 h-4" />}
              >
                {saveState ? '처리 중...' : isAddingApproval ? '1차 검토 완료' : '최종 승인'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button variant="ghost" onClick={() => window.print()} icon={<Printer className="w-4 h-4" />}>
          인쇄 / 내보내기
        </Button>
      </div>
    </div>
  );
}
