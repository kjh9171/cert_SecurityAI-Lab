'use client';

import { useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { CheckCircle2, Clock3, Settings2, Workflow, XCircle } from 'lucide-react';
import { useSecurityStore } from '@/store/useSecurityStore';
import { formatDateTime } from '@/lib/security-utils';
import type { ApprovalKind, ApprovalRequest, ApprovalStatus, AutomationEventType } from '@/types/security';
import {
  EmptyWorkspace,
  Modal,
  Panel,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  TextField,
} from './ui';

const KIND_LABEL: Record<ApprovalKind, string> = {
  INITIAL_DIAGNOSIS: '초기 진단',
  REPORT_PUBLISH: '보고서 발행',
  RE_DIAGNOSIS: '이행 점검',
  RISK_TREATMENT: '위험 처리',
};

const STATUS_STYLE: Record<ApprovalStatus, string> = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700',
  APPROVED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  REJECTED: 'border-red-200 bg-red-50 text-red-700',
};

const STATUS_LABEL: Record<ApprovalStatus, string> = {
  PENDING: '승인 대기',
  APPROVED: '승인',
  REJECTED: '반려',
};

const EVENT_TONE: Record<AutomationEventType, string> = {
  ASSET_REGISTERED: 'bg-sky-50 text-sky-700',
  INITIAL_DIAGNOSIS_REQUESTED: 'bg-amber-50 text-amber-700',
  SCAN_INGESTED: 'bg-sky-50 text-sky-700',
  RISK_AUTO_CREATED: 'bg-red-50 text-red-700',
  REPORT_APPROVAL_REQUESTED: 'bg-amber-50 text-amber-700',
  REMEDIATION_COMPLETED: 'bg-emerald-50 text-emerald-700',
  RE_DIAGNOSIS_REQUESTED: 'bg-violet-50 text-violet-700',
  APPROVAL_REQUESTED: 'bg-amber-50 text-amber-700',
  APPROVAL_APPROVED: 'bg-emerald-50 text-emerald-700',
  APPROVAL_REJECTED: 'bg-red-50 text-red-700',
  RULES_UPDATED: 'bg-slate-100 text-slate-600',
};

const RULE_FIELDS = [
  { key: 'autoCreateRisks', label: '취약점에서 위험 자동 생성', hint: 'Critical/High 취약점 수집 시 위험 항목 생성' },
  { key: 'requireInitialDiagnosisApproval', label: '초기 진단 승인 필수', hint: '자산 등록 후 진단 실행 전 승인' },
  { key: 'requireReDiagnosisApproval', label: '이행 점검 승인 필수', hint: '조치 완료 후 재진단 전 승인' },
  { key: 'autoQueueReDiagnosis', label: '승인 시 재진단 대기열 등록', hint: '승인된 재진단을 자동 대기열에 추가' },
] as const;

function sortApprovals(items: ApprovalRequest[]): ApprovalRequest[] {
  const rank: Record<ApprovalStatus, number> = { PENDING: 0, REJECTED: 1, APPROVED: 2 };
  return [...items].sort((a, b) => rank[a.status] - rank[b.status] || b.requestedAt.localeCompare(a.requestedAt));
}

export function ApprovalAutomationPanel() {
  const { state, actions } = useSecurityStore();
  const [showAll, setShowAll] = useState(false);
  const [decision, setDecision] = useState<{ id: string; status: 'APPROVED' | 'REJECTED' } | null>(null);
  const [note, setNote] = useState('');

  const approvals = useMemo(
    () =>
      sortApprovals(state.approvals).filter((approval) => (showAll ? true : approval.status === 'PENDING')),
    [showAll, state.approvals],
  );
  const assetMap = useMemo(() => new Map(state.assets.map((asset) => [asset.id, asset])), [state.assets]);
  const pending = state.approvals.filter((approval) => approval.status === 'PENDING').length;
  const approved = state.approvals.filter((approval) => approval.status === 'APPROVED').length;

  const submitDecision = () => {
    if (!decision) return;
    actions.decideApproval(decision.id, decision.status, note);
    toast.success(decision.status === 'APPROVED' ? '승인했습니다.' : '반려했습니다.');
    setDecision(null);
    setNote('');
  };

  return (
    <>
      <Panel>
        <SectionHeader
          eyebrow="APPROVAL & AUTOMATION"
          title="승인 · 자동화 워크플로우"
          description="자산 등록, 보고서 발행, 이행 점검은 승인 절차를 거쳐 관리됩니다. 자동 생성 위험과 이벤트 이력을 함께 추적합니다."
          actions={
            <div className="flex items-center gap-2 text-[12px]">
              <span className="rounded border border-amber-200 bg-amber-50 px-2 py-1 text-amber-700">대기 {pending}</span>
              <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-emerald-700">승인 {approved}</span>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-4 p-4 xl:grid-cols-[1fr_320px]">
          <div className="rounded-lg border border-[#e2e8f0]">
            <div className="flex items-center justify-between gap-2 border-b border-[#eef2f6] px-3 py-2.5">
              <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0f172a]">
                <Workflow className="h-3.5 w-3.5 text-emerald-600" />
                승인 요청
              </h3>
              <button
                type="button"
                onClick={() => setShowAll((value) => !value)}
                className="rounded border border-[#e2e8f0] px-2 py-1 text-[12px] text-[#475569] hover:border-emerald-300 hover:text-emerald-700"
              >
                {showAll ? '대기만 보기' : '전체 보기'}
              </button>
            </div>

            {approvals.length === 0 ? (
              <EmptyWorkspace
                icon={<CheckCircle2 className="h-5 w-5" />}
                title="대기 중인 승인이 없습니다"
                description="자산을 등록하거나 진단 결과를 반영하면 승인 요청이 자동 생성됩니다."
              />
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {approvals.map((approval) => (
                  <li key={approval.id} className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#e2e8f0] bg-[#f8fafc] px-1.5 py-0.5 font-mono text-[12px] text-[#475569]">
                        {KIND_LABEL[approval.kind]}
                      </span>
                      <span className={`rounded border px-1.5 py-0.5 font-mono text-[12px] ${STATUS_STYLE[approval.status]}`}>
                        {STATUS_LABEL[approval.status]}
                      </span>
                      {approval.assetId && (
                        <span className="text-[12px] text-[#64748b]">
                          {assetMap.get(approval.assetId)?.hostname ?? '자산'}
                        </span>
                      )}
                      <span className="ml-auto text-[12px] text-[#94a3b8]">{formatDateTime(approval.requestedAt)}</span>
                    </div>
                    <p className="mt-1.5 text-[12px] font-medium text-[#0f172a]">{approval.title}</p>
                    <p className="mt-0.5 break-keep text-[12px] leading-4 text-[#64748b]">{approval.description}</p>
                    <p className="mt-1 text-[12px] text-[#94a3b8]">
                      요청자 {approval.requestedBy}
                      {approval.decidedBy ? ` · 처리자 ${approval.decidedBy}` : ''}
                      {approval.decisionNote ? ` · 의견: ${approval.decisionNote}` : ''}
                    </p>
                    {approval.status === 'PENDING' && (
                      <div className="mt-2 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDecision({ id: approval.id, status: 'APPROVED' })}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-emerald-600 px-2 text-[12px] font-medium text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3 w-3" /> 승인
                        </button>
                        <button
                          type="button"
                          onClick={() => setDecision({ id: approval.id, status: 'REJECTED' })}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-red-200 px-2 text-[12px] font-medium text-red-600 hover:bg-red-50"
                        >
                          <XCircle className="h-3 w-3" /> 반려
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-[#e2e8f0] p-3">
              <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0f172a]">
                <Settings2 className="h-3.5 w-3.5 text-emerald-600" />
                자동화 규칙
              </h3>
              <div className="mt-2 space-y-2">
                {RULE_FIELDS.map((rule) => (
                  <label key={rule.key} className="flex cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      checked={state.settings.automationRules[rule.key]}
                      onChange={(event) => actions.setAutomationRules({ [rule.key]: event.target.checked })}
                      className="mt-0.5 h-3.5 w-3.5 accent-emerald-600"
                    />
                    <span>
                      <span className="block text-[12px] font-medium text-[#334155]">{rule.label}</span>
                      <span className="block text-[12px] leading-4 text-[#94a3b8]">{rule.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[#e2e8f0]">
              <div className="flex items-center justify-between border-b border-[#eef2f6] px-3 py-2">
                <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0f172a]">
                  <Clock3 className="h-3.5 w-3.5 text-emerald-600" />
                  자동화 이벤트
                </h3>
                <span className="text-[12px] text-[#94a3b8]">{state.automationEvents.length}건</span>
              </div>
              <ul className="max-h-[260px] divide-y divide-[#f1f5f9] overflow-y-auto">
                {state.automationEvents.slice(0, 20).map((event) => (
                  <li key={event.id} className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.06em] ${EVENT_TONE[event.type]}`}>
                        {event.type.replace(/_/g, ' ')}
                      </span>
                      <span className="ml-auto text-[12px] text-[#94a3b8]">{formatDateTime(event.createdAt)}</span>
                    </div>
                    <p className="mt-1 break-keep text-[12px] leading-4 text-[#475569]">{event.message}</p>
                  </li>
                ))}
                {state.automationEvents.length === 0 && (
                  <li className="px-3 py-6 text-center text-[12px] text-[#94a3b8]">아직 이벤트가 없습니다.</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </Panel>

      <Modal
        open={decision !== null}
        title={decision?.status === 'APPROVED' ? '승인 확인' : '반려 확인'}
        description="결정 사유를 기록하면 감사 이력에 함께 저장됩니다."
        onClose={() => {
          setDecision(null);
          setNote('');
        }}
        footer={
          <>
            <SecondaryButton
              onClick={() => {
                setDecision(null);
                setNote('');
              }}
            >
              취소
            </SecondaryButton>
            <PrimaryButton onClick={submitDecision}>
              {decision?.status === 'APPROVED' ? '승인' : '반려'}
            </PrimaryButton>
          </>
        }
      >
        <TextField
          label="결정 의견"
          value={note}
          onChange={setNote}
          placeholder={decision?.status === 'APPROVED' ? '예: 조치 계획 확인, 재진단 진행' : '예: 증적 부족, 보완 후 재요청'}
        />
      </Modal>
    </>
  );
}
