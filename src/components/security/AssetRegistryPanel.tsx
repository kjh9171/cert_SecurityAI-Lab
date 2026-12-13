'use client';

import { useMemo, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { FileSpreadsheet, Plus, Server, Trash2, Upload } from 'lucide-react';
import { useSecurityStore } from '@/store/useSecurityStore';
import {
  formatDateTime,
  parseAssetCsv,
  validateAssetInput,
  type CsvParseResult,
} from '@/lib/security-utils';
import type { AssetEnvironment, AssetInput, AssetOs } from '@/types/security';
import {
  Alert,
  ConfirmDialog,
  EmptyWorkspace,
  Modal,
  Panel,
  PrimaryButton,
  ScoreBar,
  SecondaryButton,
  SectionHeader,
  SelectField,
  TextField,
} from './ui';

const EMPTY_FORM: AssetInput = {
  hostname: '',
  ip: '',
  osType: 'Linux',
  osVersion: '',
  environment: 'PRODUCTION',
  tags: [],
};

const OS_OPTIONS: Array<{ value: AssetOs; label: string }> = [
  { value: 'Linux', label: 'Linux' },
  { value: 'Windows', label: 'Windows' },
  { value: 'Kubernetes', label: 'Kubernetes' },
];

const ENV_OPTIONS: Array<{ value: AssetEnvironment; label: string }> = [
  { value: 'PRODUCTION', label: '운영 (Production)' },
  { value: 'STAGING', label: '스테이징 (Staging)' },
  { value: 'DEVELOPMENT', label: '개발 (Development)' },
  { value: 'DR', label: '재해복구 (DR)' },
];

export function AssetRegistryPanel() {
  const { state, actions } = useSecurityStore();
  const [addOpen, setAddOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [form, setForm] = useState<AssetInput>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [csvText, setCsvText] = useState('');
  const [csvResult, setCsvResult] = useState<CsvParseResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const assets = useMemo(
    () =>
      state.assets.filter(
        (asset) =>
          asset.tenantId === state.tenant.tenantId &&
          asset.organizationId === state.tenant.organizationId,
      ),
    [state.assets, state.tenant.organizationId, state.tenant.tenantId],
  );

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormErrors([]);
    setAddOpen(true);
  };

  const submitAsset = () => {
    const validation = validateAssetInput(form);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }
    if (assets.some((asset) => asset.hostname.toLowerCase() === form.hostname.trim().toLowerCase())) {
      setFormErrors(['이미 등록된 호스트명입니다.']);
      return;
    }
    actions.addAsset(form);
    setAddOpen(false);
    toast.success(`${form.hostname} 자산을 등록했습니다.`);
  };

  const handleCsvFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast.error('.csv 파일만 업로드할 수 있습니다.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('CSV 파일은 최대 2MB까지 지원합니다.');
      return;
    }
    const text = await file.text();
    setCsvText(text);
    setCsvResult(parseAssetCsv(text));
  };

  const applyCsv = () => {
    const result = csvResult ?? parseAssetCsv(csvText);
    if (result.rows.length === 0) {
      toast.error('등록 가능한 행이 없습니다. 형식을 확인하세요.');
      return;
    }
    const duplicates = result.rows.filter((row) =>
      assets.some((asset) => asset.hostname.toLowerCase() === row.hostname.toLowerCase()),
    );
    const uniqueRows = result.rows.filter(
      (row) => !assets.some((asset) => asset.hostname.toLowerCase() === row.hostname.toLowerCase()),
    );
    if (uniqueRows.length > 0) {
      actions.addAssets(uniqueRows.map(({ line: _line, ...input }) => input));
    }
    setCsvOpen(false);
    setCsvText('');
    setCsvResult(null);
    toast.success(
      `${uniqueRows.length}건을 등록했습니다.${duplicates.length > 0 ? ` 중복 ${duplicates.length}건 제외` : ''}`,
    );
  };

  return (
    <>
      <Panel>
        <SectionHeader
          eyebrow="ASSET REGISTRY"
          title={`자산관리 (${assets.length}대)`}
          description="서버·네트워크·쿠버네티스 자산을 등록합니다. 등록된 자산만 진단 결과와 매핑됩니다."
          actions={
            <>
              <SecondaryButton onClick={() => setCsvOpen(true)}>
                <FileSpreadsheet className="h-3.5 w-3.5" />
                CSV 일괄 등록
              </SecondaryButton>
              <PrimaryButton onClick={openAdd}>
                <Plus className="h-3.5 w-3.5" />
                자산 등록
              </PrimaryButton>
            </>
          }
        />

        {assets.length === 0 ? (
          <EmptyWorkspace
            icon={<Server className="h-6 w-6" />}
            title="등록된 자산이 없습니다"
            description="진단 대상 서버를 먼저 등록하세요. 호스트명과 IP만 있으면 즉시 시작할 수 있습니다."
            action={
              <>
                <PrimaryButton onClick={openAdd}>
                  <Plus className="h-3.5 w-3.5" />
                  첫 자산 등록
                </PrimaryButton>
                <SecondaryButton onClick={() => setCsvOpen(true)}>
                  <Upload className="h-3.5 w-3.5" />
                  CSV로 일괄 등록
                </SecondaryButton>
              </>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-[12px]">
              <thead className="bg-[#f8fafc] font-mono text-[12px] uppercase tracking-[0.1em] text-[#64748b]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">호스트명</th>
                  <th className="px-3 py-2.5 font-medium">IP / CIDR</th>
                  <th className="px-3 py-2.5 font-medium">OS</th>
                  <th className="px-3 py-2.5 font-medium">환경</th>
                  <th className="px-3 py-2.5 font-medium">태그</th>
                  <th className="px-3 py-2.5 font-medium">보안 점수</th>
                  <th className="px-3 py-2.5 font-medium">최근 진단</th>
                  <th className="px-4 py-2.5 text-right font-medium">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-[#f8fafc]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0f172a]">{asset.hostname}</p>
                      <p className="font-mono text-[12px] text-[#94a3b8]">{asset.id.slice(0, 22)}</p>
                    </td>
                    <td className="px-3 py-3 font-mono text-[12px] text-[#475569]">{asset.ip}</td>
                    <td className="px-3 py-3">
                      <p className="text-[12px] text-[#334155]">{asset.osType}</p>
                      <p className="text-[12px] text-[#94a3b8]">{asset.osVersion || '-'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded border border-[#e2e8f0] bg-[#f8fafc] px-1.5 py-0.5 font-mono text-[12px] text-[#475569]">
                        {asset.environment}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex max-w-[180px] flex-wrap gap-1">
                        {asset.tags.length === 0 ? (
                          <span className="text-[12px] text-[#cbd5e1]">-</span>
                        ) : (
                          asset.tags.map((tag) => (
                            <span key={tag} className="rounded bg-emerald-50 px-1.5 py-0.5 text-[12px] text-emerald-700">
                              {tag}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="w-32 px-3 py-3">
                      <ScoreBar
                        score={asset.securityScore}
                        label=""
                        tone={asset.securityScore < 60 ? 'red' : asset.securityScore < 80 ? 'amber' : 'emerald'}
                      />
                    </td>
                    <td className="px-3 py-3 text-[12px] text-[#94a3b8]">{formatDateTime(asset.lastScanAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(asset.id)}
                        aria-label={`${asset.hostname} 삭제`}
                        className="rounded-md p-1.5 text-[#94a3b8] transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal
        open={addOpen}
        title="자산 등록"
        description="진단 대상 서버 정보를 입력하세요. IP는 IPv4 또는 CIDR 형식을 지원합니다."
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <SecondaryButton onClick={() => setAddOpen(false)}>취소</SecondaryButton>
            <PrimaryButton onClick={submitAsset}>등록</PrimaryButton>
          </>
        }
      >
        <div className="space-y-3">
          {formErrors.length > 0 && (
            <Alert tone="danger">
              <ul className="list-inside list-disc space-y-0.5">
                {formErrors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </Alert>
          )}
          <TextField
            label="호스트명 *"
            value={form.hostname}
            onChange={(value) => setForm((prev) => ({ ...prev, hostname: value }))}
            placeholder="prod-web-01"
          />
          <TextField
            label="IP / CIDR *"
            value={form.ip}
            onChange={(value) => setForm((prev) => ({ ...prev, ip: value }))}
            placeholder="10.0.12.45 또는 10.0.12.0/24"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectField
              label="OS 유형"
              value={form.osType}
              onChange={(value) => setForm((prev) => ({ ...prev, osType: value as AssetOs }))}
              options={OS_OPTIONS}
            />
            <TextField
              label="OS 버전"
              value={form.osVersion ?? ''}
              onChange={(value) => setForm((prev) => ({ ...prev, osVersion: value }))}
              placeholder="Ubuntu 24.04 LTS"
            />
          </div>
          <SelectField
            label="환경 구분"
            value={form.environment}
            onChange={(value) => setForm((prev) => ({ ...prev, environment: value as AssetEnvironment }))}
            options={ENV_OPTIONS}
          />
          <TextField
            label="용도 태그 (쉼표 구분)"
            value={form.tags.join(', ')}
            onChange={(value) =>
              setForm((prev) => ({
                ...prev,
                tags: value
                  .split(',')
                  .map((tag) => tag.trim())
                  .filter(Boolean),
              }))
            }
            placeholder="web, nginx, public"
          />
        </div>
      </Modal>

      <Modal
        open={csvOpen}
        title="자산 CSV 일괄 등록"
        description="hostname,ip,os,environment,tags 순서로 입력하세요. 헤더가 있으면 자동 인식합니다."
        onClose={() => setCsvOpen(false)}
        width="max-w-2xl"
        footer={
          <>
            <SecondaryButton onClick={() => setCsvOpen(false)}>취소</SecondaryButton>
            <PrimaryButton onClick={applyCsv} disabled={(csvResult?.rows.length ?? 0) === 0 && csvText.trim().length === 0}>
              등록
            </PrimaryButton>
          </>
        }
      >
        <div className="space-y-3">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => void handleCsvFile(event.target.files?.[0])}
          />
          <SecondaryButton onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" />
            CSV 파일 선택
          </SecondaryButton>
          <textarea
            value={csvText}
            onChange={(event) => {
              setCsvText(event.target.value);
              setCsvResult(event.target.value.trim() ? parseAssetCsv(event.target.value) : null);
            }}
            rows={8}
            placeholder={'hostname,ip,os,environment,tags\nprod-web-01,10.0.12.45,Linux,PRODUCTION,web;nginx\nprod-db-01,10.0.12.46,Linux,PRODUCTION,db;postgres'}
            className="w-full rounded-md border border-[#e2e8f0] bg-white p-3 font-mono text-[12px] text-[#0f172a] outline-none focus:border-emerald-500"
          />
          {csvResult && (
            <div className="space-y-2">
              <Alert tone={csvResult.errors.length > 0 ? 'warning' : 'success'}>
                유효 {csvResult.rows.length}건 · 오류 {csvResult.errors.length}건
              </Alert>
              {csvResult.errors.length > 0 && (
                <ul className="max-h-24 overflow-y-auto rounded-md border border-amber-200 bg-amber-50 p-2 text-[12px] text-amber-800">
                  {csvResult.errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="자산을 삭제할까요?"
        description="해당 자산의 진단 결과와 위험분석 항목도 함께 삭제됩니다."
        confirmLabel="삭제"
        onConfirm={() => {
          if (deleteTarget) actions.removeAsset(deleteTarget);
          toast.success('자산을 삭제했습니다.');
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
