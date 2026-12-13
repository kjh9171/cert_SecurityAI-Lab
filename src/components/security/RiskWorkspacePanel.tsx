'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from '@/lib/router-link';
import { toast } from 'react-hot-toast';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { useSecurityStore } from '@/store/useSecurityStore';
import { calculateDor, riskLevel, riskLevelLabel } from '@/lib/security-utils';
import { toClientId, toServerId } from '@/lib/security-converters';
import { createServerRisk, deleteServerRisk, fetchServerAssets, fetchServerRisks, updateServerRisk } from '@/lib/security-server';
import type { Asset, RiskItem, RiskTreatmentStatus } from '@/types/security';
import {
  Alert,
  ConfirmDialog,
  EmptyWorkspace,
  Modal,
  Panel,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  SelectField,
  TextField,
} from './ui';

const RISK_TONE: Record<string, string> = {
  CRITICAL: 'border-red-300 bg-red-100 text-red-800',
  HIGH: 'border-orange-300 bg-orange-100 text-orange-800',
  MEDIUM: 'border-amber-300 bg-amber-100 text-amber-800',
  LOW: 'border-emerald-300 bg-emerald-100 text-emerald-800',
};

const TREATMENT_OPTIONS: Array<{ value: RiskTreatmentStatus; label: string }> = [
  { value: 'IDENTIFIED', label: '식별' },
  { value: 'PLANNED', label: '계획 수립' },
  { value: 'IN_PROGRESS', label: '이행 중' },
  { value: 'ACCEPTED', label: '위험 수용' },
  { value: 'MITIGATED', label: '완화 완료' },
];

const EMPTY_RISK = {
  assetId: '',
  title: '',
  assetValue: 4,
  threatLikelihood: 3,
  vulnerabilityLevel: 3,
  treatmentPlan: '',
  owner: '',
};

export function RiskWorkspacePanel() {
  const { state, actions } = useSecurityStore();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_RISK);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  // 서버 정규화 모델(RiskAssessmentItem)이 1차 소스. 조회 실패(플랜 제한 등) 시 스토어로 폴백한다.
  const [serverRisks, setServerRisks] = useState<RiskItem[] | null>(null);
  const [serverAssets, setServerAssets] = useState<Array<{ id: string; name: string; address: string }> | null>(null);
  const tenantId = state.tenant.tenantId;
  const organizationId = state.tenant.organizationId;

  useEffect(() => {
    if (tenantId === 'tenant_guest') return;
    let cancelled = false;
    const ctx = { tenantId, organizationId };
    fetchServerRisks(ctx)
      .then((rows) => { if (!cancelled) setServerRisks(rows); })
      .catch(() => { if (!cancelled) setServerRisks(null); });
    fetchServerAssets()
      .then((rows) => { if (!cancelled) setServerAssets(rows); })
      .catch(() => { /* 자산 이름 표시는 스토어 맵으로 폴백 */ });
    return () => { cancelled = true; };
  }, [tenantId, organizationId]);

  const serverMode = serverRisks !== null;
  const risks = serverRisks ?? state.risks;

  const assetMap = useMemo(() => {
    const map = new Map(state.assets.map((asset) => [asset.id, asset]));
    for (const asset of serverAssets ?? []) {
      map.set(toClientId(asset.id, 'asset'), { hostname: asset.name } as Asset);
    }
    return map;
  }, [serverAssets, state.assets]);
  const assets = state.assets;
  const formAssetOptions = serverMode && serverAssets
    ? serverAssets.map((asset) => ({ value: asset.id, label: `${asset.name} (${asset.address})` }))
    : assets.map((asset) => ({ value: asset.id, label: `${asset.hostname} (${asset.ip})` }));
  const canAdd = formAssetOptions.length > 0;

  const matrix = useMemo(() => {
    const cells = new Map<string, { count: number; maxDor: number }>();
    for (const risk of risks) {
      const key = `${risk.threatLikelihood}:${risk.assetValue}`;
      const current = cells.get(key) ?? { count: 0, maxDor: 0 };
      cells.set(key, { count: current.count + 1, maxDor: Math.max(current.maxDor, risk.dor) });
    }
    return cells;
  }, [risks]);

  const openAdd = () => {
    setForm({ ...EMPTY_RISK, assetId: formAssetOptions[0]?.value ?? '' });
    setAddOpen(true);
  };

  const reloadServerRisks = () => {
    fetchServerRisks({ tenantId, organizationId })
      .then(setServerRisks)
      .catch(() => setServerRisks(null));
  };

  const handleUpdateRisk = (id: string, patch: Partial<RiskItem>) => {
    if (!serverMode) {
      actions.updateRisk(id, patch);
      return;
    }
    setServerRisks((prev) => prev?.map((risk) => (risk.id === id ? { ...risk, ...patch } : risk)) ?? prev);
    updateServerRisk(toServerId(id, 'risk'), patch).catch(() => {
      toast.error('서버 저장에 실패했습니다. 다시 불러옵니다.');
      reloadServerRisks();
    });
  };

  const submitRisk = () => {
    if (!form.assetId) {
      toast.error('대상 자산을 선택하세요.');
      return;
    }
    if (!form.title.trim()) {
      toast.error('위험 시나리오 제목을 입력하세요.');
      return;
    }
    if (serverMode) {
      const now = new Date().toISOString();
      const item: RiskItem = {
        id: 'risk_new',
        tenantId,
        organizationId,
        assetId: form.assetId,
        title: form.title.trim(),
        assetValue: form.assetValue,
        threatLikelihood: form.threatLikelihood,
        vulnerabilityLevel: form.vulnerabilityLevel,
        dor: calculateDor(form.assetValue, form.threatLikelihood, form.vulnerabilityLevel),
        doaExceeded: false,
        treatmentPlan: form.treatmentPlan,
        owner: form.owner,
        status: 'IDENTIFIED',
        createdAt: now,
        updatedAt: now,
      };
      createServerRisk(item)
        .then(() => {
          reloadServerRisks();
          toast.success('위험 항목을 등록했습니다.');
        })
        .catch(() => toast.error('서버 등록에 실패했습니다.'));
      setAddOpen(false);
      return;
    }
    actions.addRisk(form);
    setAddOpen(false);
    toast.success('위험 항목을 등록했습니다.');
  };

  const dorPreview = calculateDor(form.assetValue, form.threatLikelihood, form.vulnerabilityLevel);
  const previewLevel = riskLevel(dorPreview);

  return (
    <>
      <Panel>
        <SectionHeader
          eyebrow="RISK ASSESSMENT"
          title="위험분석 · 5×5 매트릭스 · 처리계획"
          description="자산 가치 × 위협 발생 가능성 × 취약점 수준으로 위험도(DoR)를 산출하고, 위험 수용 기준(DoA) 초과 항목의 처리계획을 관리합니다."
          actions={
            <PrimaryButton onClick={openAdd} disabled={!canAdd}>
              <Plus className="h-3.5 w-3.5" />
              위험 등록
            </PrimaryButton>
          }
        />

        <div className="grid grid-cols-1 gap-4 p-4 xl:grid-cols-[380px_1fr]">
          <div className="rounded-lg border border-default p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[12px] font-semibold text-primary">5×5 위험평가 매트릭스</h3>
              <span className="text-[12px] text-accent">가능성 × 자산가치</span>
            </div>
            <div className="mt-3 grid grid-cols-[28px_repeat(5,1fr)] gap-1">
              <div />
              {[1, 2, 3, 4, 5].map((value) => (
                <div key={value} className="text-center font-mono text-[12px] text-accent">
                  V{value}
                </div>
              ))}
              {[5, 4, 3, 2, 1].map((likelihood) => (
                <div key={likelihood} className="contents">
                  <div className="flex items-center justify-center font-mono text-[12px] text-accent">
                    L{likelihood}
                  </div>
                  {[1, 2, 3, 4, 5].map((value) => {
                    const cell = matrix.get(`${likelihood}:${value}`);
                    const base = likelihood * value * 3;
                    const tone =
                      base >= 45
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : base >= 24
                          ? 'border-amber-200 bg-amber-50 text-amber-700'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700';
                    return (
                      <div
                        key={value}
                        className={`flex h-12 flex-col items-center justify-center rounded border text-[12px] ${tone}`}
                        title={`가능성 ${likelihood} × 자산가치 ${value}`}
                      >
                        <span className="font-mono text-[12px] opacity-60">{likelihood * value * 3}</span>
                        {cell && (
                          <span className="mt-0.5 rounded-full bg-white/80 px-1.5 font-semibold">
                            {cell.count}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-default bg-base px-2.5 py-2">
              <label className="flex items-center gap-1.5 text-[12px] text-secondary">
                수용기준
                <input
                  type="number"
                  min={1}
                  max={125}
                  value={state.settings.doaThreshold}
                  onChange={(event) => actions.setDoaThreshold(Number(event.target.value) || 0)}
                  className="h-7 w-16 rounded border border-default bg-white px-1.5 font-mono text-[12px] text-primary outline-none focus:border-emerald-500"
                />
                점
              </label>
              <span className="text-[12px] text-red-600">
                초과 {risks.filter((risk) => risk.dor > state.settings.doaThreshold).length}건
              </span>
            </div>
            <label className="mt-2 block">
              <span className="mb-0.5 block text-[12px] uppercase tracking-[0.08em] text-accent">위험 수용 기준</span>
              <input
                value={state.settings.riskAppetite}
                onChange={(event) => actions.setRiskAppetite(event.target.value)}
                className="h-8 w-full rounded-md border border-default bg-white px-2 text-[12px] text-primary outline-none focus:border-emerald-500"
              />
            </label>
          </div>

          <div className="space-y-3">
            {!canAdd && (
              <Alert tone="warning">
                위험을 평가하려면 자산이 필요합니다.{' '}
                <Link href="/assets" className="font-semibold underline">
                  자산관리에서 등록
                </Link>
              </Alert>
            )}
            {risks.length === 0 ? (
              <EmptyWorkspace
                icon={<AlertTriangle className="h-6 w-6" />}
                title="등록된 위험이 없습니다"
                description="자산 가치, 위협 발생 가능성, 취약점 수준을 입력하면 위험도(DoR)와 위험 등급이 자동 산출됩니다."
                action={<PrimaryButton onClick={openAdd} disabled={!canAdd}>첫 위험 등록</PrimaryButton>}
              />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-default">
                <table className="w-full min-w-[900px] text-left text-[12px]">
                  <thead className="bg-base font-mono text-[12px] uppercase tracking-[0.08em] text-secondary">
                    <tr>
                      <th className="px-3 py-2 font-medium">위험 시나리오</th>
                      <th className="px-3 py-2 font-medium">자산</th>
                      <th className="px-2 py-2 font-medium">가치</th>
                      <th className="px-2 py-2 font-medium">가능성</th>
                      <th className="px-2 py-2 font-medium">취약</th>
                      <th className="px-2 py-2 font-medium">위험도(DoR)</th>
                      <th className="px-2 py-2 font-medium">등급</th>
                      <th className="px-3 py-2 font-medium">처리계획</th>
                      <th className="px-2 py-2 font-medium">상태</th>
                      <th className="px-2 py-2 font-medium" />
                    </tr>
                  </thead>
                  <tbody className="divide-y bg-elevated">
                    {risks.map((risk) => {
                      const level = riskLevel(risk.dor);
                      const exceeded = risk.dor > state.settings.doaThreshold;
                      return (
                        <tr key={risk.id} className={exceeded ? 'bg-red-50/40' : ''}>
                          <td className="max-w-[200px] px-3 py-2.5">
                            <p className="truncate font-medium text-primary">{risk.title}</p>
                            <p className="text-[12px] text-accent">{risk.owner || '담당자 미지정'}</p>
                          </td>
                          <td className="px-3 py-2.5 text-[12px] text-secondary">{assetMap.get(risk.assetId)?.hostname ?? '-'}</td>
                          <td className="px-2 py-2.5 font-mono text-[12px]">{risk.assetValue}</td>
                          <td className="px-2 py-2.5 font-mono text-[12px]">{risk.threatLikelihood}</td>
                          <td className="px-2 py-2.5 font-mono text-[12px]">{risk.vulnerabilityLevel}</td>
                          <td className={`px-2 py-2.5 font-mono text-[12px] font-bold ${exceeded ? 'text-red-700' : 'text-secondary'}`}>{risk.dor}</td>
                          <td className="px-2 py-2.5">
                            <span className={`rounded border px-1.5 py-0.5 font-mono text-[12px] ${RISK_TONE[level]}`}>
                              {riskLevelLabel(level)}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              value={risk.treatmentPlan}
                              onChange={(event) => handleUpdateRisk(risk.id, { treatmentPlan: event.target.value })}
                              placeholder="처리 계획"
                              className="h-7 w-full min-w-[180px] rounded border border-default bg-white px-1.5 text-[12px] text-primary outline-none placeholder:border-hover focus:border-emerald-500"
                            />
                          </td>
                          <td className="px-2 py-2.5">
                            <select
                              value={risk.status}
                              onChange={(event) => handleUpdateRisk(risk.id, { status: event.target.value as RiskTreatmentStatus })}
                              className="h-7 rounded border border-default bg-white px-1 text-[12px] text-secondary outline-none focus:border-emerald-500"
                            >
                              {TREATMENT_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(risk.id)}
                              aria-label="위험 삭제"
                              className="rounded p-1 text-accent hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </Panel>

      <Modal
        open={addOpen}
        title="위험 등록"
        description="자산 가치·위협 발생 가능성·취약점 수준을 1~5로 평가하면 위험도(DoR)가 자동 계산됩니다."
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <SecondaryButton onClick={() => setAddOpen(false)}>취소</SecondaryButton>
            <PrimaryButton onClick={submitRisk}>등록</PrimaryButton>
          </>
        }
      >
        <div className="space-y-3">
          <SelectField
            label="대상 자산"
            value={form.assetId}
            onChange={(value) => setForm((prev) => ({ ...prev, assetId: value }))}
            options={formAssetOptions}
          />
          <TextField
            label="위험 시나리오"
            value={form.title}
            onChange={(value) => setForm((prev) => ({ ...prev, title: value }))}
            placeholder="예: 웹 서버 root 원격접속 허용"
          />
          <div className="grid grid-cols-3 gap-2">
            <SelectField
              label="자산 가치"
              value={String(form.assetValue)}
              onChange={(value) => setForm((prev) => ({ ...prev, assetValue: Number(value) }))}
              options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))}
            />
            <SelectField
              label="위협 가능성"
              value={String(form.threatLikelihood)}
              onChange={(value) => setForm((prev) => ({ ...prev, threatLikelihood: Number(value) }))}
              options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))}
            />
            <SelectField
              label="취약점 수준"
              value={String(form.vulnerabilityLevel)}
              onChange={(value) => setForm((prev) => ({ ...prev, vulnerabilityLevel: Number(value) }))}
              options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))}
            />
          </div>
          <div className="flex items-center justify-between rounded-md border border-default bg-base px-3 py-2 text-[12px]">
            <span className="text-secondary">예상 위험도(DoR)</span>
            <span className="font-mono font-bold text-primary">{dorPreview}</span>
            <span className={`rounded border px-1.5 py-0.5 font-mono text-[12px] ${RISK_TONE[previewLevel]}`}>
              {riskLevelLabel(previewLevel)}
            </span>
          </div>
          <TextField
            label="처리 계획"
            value={form.treatmentPlan}
            onChange={(value) => setForm((prev) => ({ ...prev, treatmentPlan: value }))}
            placeholder="예: SSH root 로그인 차단, 방화벽 화이트리스트"
          />
          <TextField
            label="담당자"
            value={form.owner}
            onChange={(value) => setForm((prev) => ({ ...prev, owner: value }))}
            placeholder="인프라팀, CISO..."
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="위험 항목을 삭제할까요?"
        description="처리 계획과 상태 이력이 함께 삭제됩니다."
        confirmLabel="삭제"
        onConfirm={() => {
          if (!deleteTarget) return;
          if (serverMode) {
            deleteServerRisk(toServerId(deleteTarget, 'risk'))
              .then(() => {
                setServerRisks((prev) => prev?.filter((risk) => risk.id !== deleteTarget) ?? prev);
                toast.success('위험 항목을 삭제했습니다.');
              })
              .catch(() => toast.error('서버 삭제에 실패했습니다.'));
          } else {
            actions.removeRisk(deleteTarget);
            toast.success('위험 항목을 삭제했습니다.');
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
