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
  onAddApproval,
  onFinalize,
  showToast,
  userRole,
  onRevertFinalize,
}: ManualTabProps) {
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [, setApprovalMode] = useState<'add' | 'final'>('final');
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
  const approvals = (finalization?.approvals || []) as ApprovalItem[];

  // 검토 현황 통계 (최종승인 버튼의 맥락 정보로 활용)
  const assessedForFinalize = items.filter(i => i.gap?.status !== undefined && i.gap?.status !== null && i.gap?.operationDetail && i.gap.operationDetail.trim().length > 0).length;

  const renderProgressRing = () => {
    const circumference = 2 * Math.PI;
    const strokeDashoffset = circumference - (complianceScore / 100) * circumference;

    return (
      <div className="relative flex h-40 w-40 items-center justify-center">
        <svg className="h-full w-full -rotate-90">
          <circle cx="50%" cy="50%" r="42%" fill="transparent" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
          <circle
            cx="50%" cy="50%" r="42%"
            fill="transparent"
            stroke={
              complianceScore >= 80 ? '#10B981' :
              complianceScore >= 60 ? '#F59E0B' :
              complianceScore >= 40 ? '#A1A1AA' : '#EF4444'
            }
            strokeWidth="8"
            strokeDasharray={circumference * 100}
            strokeDashoffset={strokeDashoffset * 100}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute text-center">
          <span className="text-3xl font-semibold tabular-nums text-white/85">{complianceScore}%</span>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">준수점수</p>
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
    <div className="space-y-6 break-keep">
      {/* 헤더 영역 */}
      <div className="flex flex-col gap-4">
        <Card className="overflow-hidden">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-3">
            <div className="space-y-3 md:col-span-2">
              <div className="flex items-center gap-3">
                <CheckSquare className="h-5 w-5 text-white/40" />
                <h2 className="text-[15px] font-semibold tracking-tight text-white/85">Gap 분석 운영명세서 검토 및 승인</h2>
              </div>
              <p className="max-w-xl text-[12px] leading-relaxed text-white/45">
                ISMS-P 84 개 통제항목별 Gap 분석 결과를 바탕으로 운영명세서를 검토하고 최종 승인을 진행합니다.
                전체 준수점수가 <strong className="font-semibold text-white/80">{complianceScore}%</strong>로 인증 심사 대비 준비 상태를 확인하세요.
              </p>
            </div>
            <div className="flex shrink-0 justify-center">
              {renderProgressRing()}
            </div>
          </div>
        </Card>

        {/* 승인 완료 시 상단에 표시되는 간략 상태 */}
        {isApproved && (
          <Card className="border-emerald-500/30 bg-emerald-500/[0.04]">
            <div className="flex items-center gap-3 text-[11px]">
              <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <p className="font-semibold text-emerald-400">최종결제 완료</p>
                <p className="mt-0.5 text-white/45">
                  승인자: {finalization?.approvedBy} |{' '}
                  {finalization?.approvedAt ? new Date(finalization.approvedAt).toLocaleDateString('ko-KR') : '-'}
                </p>
                {finalization?.approverComment && (
                  <p className="mt-0.5 text-white/30">코멘트: {finalization.approverComment}</p>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* 통계 카드 영역 */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="text-center">
          <div className="flex h-full flex-col items-center justify-center space-y-2">
            <FileCheck className="h-4 w-4 text-white/40" />
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">운영현황 작성 완료</span>
            <div className="text-2xl font-semibold tabular-nums text-white/85">{writtenCount}</div>
            <span className="font-mono text-[10px] text-white/25">/ {items.length}개</span>
          </div>
        </Card>

        <Card className="text-center">
          <div className="flex h-full flex-col items-center justify-center space-y-2">
            <Clock className="h-4 w-4 text-white/40" />
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">총 항목 수</span>
            <div className="text-2xl font-semibold tabular-nums text-white/85">{items.length}</div>
            <span className="font-mono text-[10px] text-white/25">통제항목</span>
          </div>
        </Card>

        <Card className="text-center">
          <div className="flex h-full flex-col items-center justify-center space-y-2">
            <UserCheck className="h-4 w-4 text-white/40" />
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">컴플라이언스 점수</span>
            <div className="text-2xl font-semibold tabular-nums text-white/85">{complianceScore}%</div>
            <span className="font-mono text-[10px] text-white/25">이행률</span>
          </div>
        </Card>

        <Card className="text-center">
          <div className="flex h-full flex-col items-center justify-center space-y-2">
            <div className="text-xl font-bold">{getApprovalStatusBadge(finalization?.status)}</div>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">결제 상태</span>
          </div>
        </Card>
      </div>

      {/* Gap 항목 테이블 */}
      <div className="border border-white/[0.08] bg-[#111114]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 border-b border-white/[0.08] px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold text-white/85">Gap 항목 검토 목록</h3>
              <span className="border border-white/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white/45">
                {items.length} 개
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-2 border-white/[0.08] pr-3 font-mono text-[10px] uppercase tracking-[0.06em] text-white/35 lg:mr-2 lg:border-r">
                <span className="font-semibold text-emerald-400">{yCount}개</span> 이행 |
                <span className="ml-2 font-semibold text-amber-400">{pCount}개</span> 부분 |
                <span className="ml-2 font-semibold text-red-400">{nCount}개</span> 미이행 |
                <span className="ml-2 font-semibold text-white/45">{naCount}개</span> N/A
              </div>
              {/* 액션 버튼 — 목록 우측 상단에 배치 & 검토 현황 요약 */}
              {!isApproved ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="hidden whitespace-nowrap font-mono text-[10px] text-white/25 sm:inline">
                    <span className="font-semibold text-emerald-400">{assessedForFinalize}</span>/
                    <span className="text-white/45">{items.length}</span>개 검토완료
                  </span>
                  <button
                    onClick={() => handleOpenModal('add', true)}
                    className="flex items-center gap-1.5 border border-white/[0.12] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white/60 transition-colors duration-300 hover:border-white/35 hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    1차검토자
                  </button>
                  <button
                    onClick={() => handleOpenModal('final', false)}
                    className="flex items-center gap-1.5 border border-white/40 bg-white/[0.04] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white transition-colors duration-300 hover:bg-white hover:text-[#09090b]"
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    최종 승인자
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 border border-emerald-500/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-emerald-400">
                    <CheckSquare className="h-3 w-3" /> 승인 완료
                  </span>
                  {userRole === 'ADMIN' && (
                    <button
                      onClick={() => {
                        if (window.confirm('최종 승인을 되돌리시겠습니까? 되돌리면 다시 수정 및 1차 검토가 가능합니다.')) {
                          onRevertFinalize?.();
                        }
                      }}
                      className="flex items-center gap-1.5 border border-amber-500/30 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-amber-400 transition-colors duration-300 hover:border-amber-500/60 hover:bg-amber-500/10"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      되돌리기
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.08]">
                  <th className="min-w-[100px] p-3 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">통제코드</th>
                  <th className="min-w-[120px] p-3 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">도메인</th>
                  <th className="min-w-[250px] p-3 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">제목</th>
                  <th className="min-w-[80px] p-3 text-center font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">상태</th>
                  <th className="min-w-[150px] p-3 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">5W1H 요약</th>
                  <th className="min-w-[120px] p-3 text-center font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">증적 상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {items.map((item) => {
                  const gap = item.gap || { status: 'NA', operationDetail: '', relatedDocs: '' };
                  return (
                    <tr
                      key={item.id}
                      className="group text-[11px] transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="p-3 font-mono font-semibold text-white/85">{item.code}</td>
                      <td className="p-3 capitalize text-white/45">{item.domain}</td>
                      <td className="max-w-[200px] truncate p-3 text-white/70">{item.title}</td>
                      <td className="p-3 text-center">{getStatusBadge(gap?.status || '-')}</td>
                      <td className="max-w-[220px] p-3 text-white/45">
                        {gap?.operationDetail && gap.operationDetail.trim().length > 0 ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 border border-emerald-500/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-emerald-400">
                              <CheckSquare className="h-2.5 w-2.5" /> 작성됨
                            </span>
                            <p className="line-clamp-2 break-words text-[10px] leading-tight text-white/30">
                              {gap.operationDetail.length > 60
                                ? gap.operationDetail.substring(0, 60) + '...'
                                : gap.operationDetail}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 border border-white/[0.08] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-white/30">
                              <FileCheck className="h-2.5 w-2.5" /> 미작성
                            </span>
                            <p className="text-[10px] italic text-white/20">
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

          <div className="flex flex-wrap justify-between gap-2 border-t border-white/[0.08] px-5 py-3 font-mono text-[10px] uppercase tracking-[0.06em] text-white/30">
            <span>총 {items.length}개 항목 중 {yCount + pCount + nCount}개 평가 완료</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" />이행: {yCount}</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" />부분: {pCount}</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red-500" />미이행: {nCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 승인 이력 영역 */}
      {approvals.length > 0 && (
        <div className="border border-white/[0.08] bg-[#111114]">
          <div className="border-b border-white/[0.08] p-4">
            <h4 className="flex items-center gap-2 text-[13px] font-semibold text-white/85">
              <UserCheck className="h-4 w-4 text-white/40" /> 승인 이력
            </h4>
          </div>
          <div className="space-y-3 p-4">
            {approvals.map((approval, index) => (
              <div
                key={approval.id || index}
                className="flex items-start gap-3 border border-white/[0.08] p-3"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08]">
                  <UserCheck className="h-4 w-4 text-white/40" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-white/85">{approval.approverName}</p>
                  {approval.approverComment && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-white/35">{approval.approverComment}</p>
                  )}
                  <p className="mt-1 font-mono text-[10px] text-white/25">승인일시: {new Date(approval.approvedAt).toLocaleString('ko-KR')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 승인 추가 모달 */}
      {showApprovalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md border border-white/[0.08] bg-[#111114]">
            <div className="flex items-center justify-between border-b border-white/[0.08] p-4">
              <h3 className="text-[13px] font-semibold text-white/85">{isAddingApproval ? '1차 검토' : '최종 승인'}</h3>
              <button onClick={handleCloseModal} className="text-white/35 transition-colors hover:text-white" aria-label="닫기">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">승인자 이름</label>
                <input
                  type="text"
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="홍길동"
                  className="w-full border border-white/[0.12] bg-transparent px-3 py-2 text-[13px] text-white/85 outline-none transition-colors placeholder:text-white/20 focus:border-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">코멘트 (선택)</label>
                <textarea
                  value={approverComment}
                  onChange={(e) => setApproverComment(e.target.value)}
                  rows={3}
                  placeholder="승인 코멘트를 입력하세요 (예: 모든 항목 검토 완료, 추가 보완 필요 등)"
                  className="w-full resize-none border border-white/[0.12] bg-transparent px-3 py-2 text-[13px] text-white/85 outline-none transition-colors placeholder:text-white/20 focus:border-white"
                />
              </div>

              <Card size="sm" variant="outlined">
                <p className="text-[11px] leading-relaxed text-white/45">
                  현재 준수점수: <strong className="font-semibold text-white/80">{complianceScore}%</strong> |
                  작성 완료: <strong className="font-semibold text-emerald-400">{writtenCount}/{items.length}개</strong>
                </p>
              </Card>
            </div>

            <div className="flex justify-end gap-2 border-t border-white/[0.08] p-4">
              <Button variant="ghost" onClick={handleCloseModal} disabled={saveState}>취소</Button>
              <Button
                variant="primary"
                onClick={handleSaveApproval}
                disabled={saveState || !approverName.trim()}
                icon={saveState ? null : <ArrowRight className="h-4 w-4" />}
              >
                {saveState ? '처리 중...' : isAddingApproval ? '1차 검토 완료' : '최종 승인'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button variant="ghost" onClick={() => window.print()} icon={<Printer className="h-4 w-4" />}>
          인쇄 / 내보내기
        </Button>
      </div>
    </div>
  );
}
