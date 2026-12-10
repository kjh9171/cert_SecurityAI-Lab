'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from '@/lib/router-link';
import { toast } from 'react-hot-toast';
import {
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileJson,
  Loader2,
  PlayCircle,
  ShieldCheck,
  Terminal,
  UploadCloud,
} from 'lucide-react';
import { useSecurityStore } from '@/store/useSecurityStore';
import { buildSampleScanResults } from '@/data/demoSecurityData';
import { copyToClipboard, formatDateTime } from '@/lib/security-utils';
import type { ApiErrorBody, ParsedVulnerability, ScanMeta, ScanParseResult } from '@/types/security';
import {
  Alert,
  ConfirmDialog,
  Panel,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  SelectField,
  SeverityPill,
  VulnerabilityPill,
} from './ui';

type ScriptOs = 'linux' | 'windows' | 'kubernetes';

interface ScriptDefinition {
  key: ScriptOs;
  label: string;
  filename: string;
  language: string;
  description: string;
}

const SCRIPTS: ScriptDefinition[] = [
  {
    key: 'linux',
    label: 'Linux',
    filename: 'cert_kisa_linux_audit_2026.sh',
    language: 'bash',
    description: 'KISA 주요정보통신기반시설 기술적 취약점 분석·평가 (읽기 전용 Bash)',
  },
  {
    key: 'windows',
    label: 'Windows Server',
    filename: 'cert_kisa_win_audit_2026.ps1',
    language: 'powershell',
    description: 'Windows Server 보안 구성 점검 (읽기 전용 PowerShell)',
  },
  {
    key: 'kubernetes',
    label: 'Kubernetes',
    filename: 'cert_cis_k8s_audit_2026.sh',
    language: 'bash',
    description: 'CIS Kubernetes Benchmark 기반 클러스터 구성 점검 (읽기 전용)',
  },
];

const ALLOWED_MIME = ['application/json', 'text/json', 'text/plain', 'application/octet-stream', ''];

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(digest);
}

function isScanParseResult(value: unknown): value is ScanParseResult {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.meta !== 'object' || record.meta === null) return false;
  const meta = record.meta as Record<string, unknown>;
  return typeof meta.hostname === 'string' && Array.isArray(record.results);
}

export function ScanWorkspacePanel() {
  const { state, actions } = useSecurityStore();
  const assets = state.assets;
  const [activeScript, setActiveScript] = useState<ScriptOs>('linux');
  const [scriptContent, setScriptContent] = useState('');
  const [scriptLoading, setScriptLoading] = useState(false);
  const [scriptHash, setScriptHash] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState(assets[0]?.id ?? '');
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [lastResult, setLastResult] = useState<{ meta: ScanMeta; results: ParsedVulnerability[] } | null>(null);
  const [unknownResult, setUnknownResult] = useState<ScanParseResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const script = SCRIPTS.find((item) => item.key === activeScript) ?? SCRIPTS[0];
  const selectedAsset = assets.find((asset) => asset.id === selectedAssetId) ?? null;

  useEffect(() => {
    if (assets.length === 0) {
      if (selectedAssetId) setSelectedAssetId('');
      return;
    }
    if (!assets.some((asset) => asset.id === selectedAssetId)) {
      setSelectedAssetId(assets[0].id);
    }
  }, [assets, selectedAssetId]);

  const assetVulnerabilities = useMemo(
    () => state.vulnerabilities.filter((item) => item.assetId === selectedAssetId),
    [selectedAssetId, state.vulnerabilities],
  );

  useEffect(() => {
    let cancelled = false;
    setScriptLoading(true);
    setScriptHash('');
    fetch(`/audit/${script.filename}`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then(async (text) => {
        if (cancelled) return;
        setScriptContent(text);
        setScriptHash(await sha256(text));
      })
      .catch(() => {
        if (cancelled) return;
        setScriptContent('');
        toast.error(`${script.label} 진단 스크립트를 불러오지 못했습니다.`);
      })
      .finally(() => {
        if (!cancelled) setScriptLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [script.filename, script.label]);

  const copyScript = async () => {
    if (!scriptContent) return;
    const copied = await copyToClipboard(scriptContent);
    toast[copied ? 'success' : 'error'](copied ? '스크립트를 복사했습니다.' : '복사에 실패했습니다.');
  };

  const ingest = (assetId: string, meta: ScanMeta, results: ParsedVulnerability[]) => {
    actions.ingestScan(assetId, { meta, results });
    setLastResult({ meta, results });
    const vulnerable = results.filter((item) => item.status === 'VULNERABLE').length;
    toast.success(`${meta.hostname} 결과 ${results.length}건 반영 (취약 ${vulnerable}건)`);
  };

  const simulateSample = () => {
    if (!selectedAsset) {
      toast.error('대상 자산을 먼저 선택하세요.');
      return;
    }
    const results = buildSampleScanResults();
    ingest(
      selectedAsset.id,
      {
        hostname: selectedAsset.hostname,
        ip: selectedAsset.ip,
        os: `${selectedAsset.osType} ${selectedAsset.osVersion}`.trim(),
        scannedAt: new Date().toISOString(),
        scriptVersion: 'CERT-KISA-2026.1',
      },
      results,
    );
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json')) {
      toast.error('.json 확장자만 업로드할 수 있습니다.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('진단 결과 파일은 최대 5MB까지 지원합니다.');
      return;
    }
    if (!ALLOWED_MIME.includes(file.type)) {
      toast.error(`지원하지 않는 MIME 타입입니다: ${file.type || 'unknown'}`);
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (selectedAssetId) formData.append('assetId', selectedAssetId);
      const response = await fetch('/api/scan/parse', { method: 'POST', body: formData });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const errorBody = (body ?? {}) as ApiErrorBody;
        const detail = errorBody.issues?.map((issue) => `${issue.path}: ${issue.message}`).join(', ');
        toast.error(errorBody.message || detail || `결과 파싱에 실패했습니다. (HTTP ${response.status})`);
        return;
      }
      if (!isScanParseResult(body)) {
        toast.error('서버 응답 형식이 올바르지 않습니다.');
        return;
      }
      const matched = assets.find(
        (asset) => asset.hostname.toLowerCase() === body.meta.hostname.toLowerCase(),
      );
      if (!matched) {
        setUnknownResult(body);
        return;
      }
      ingest(matched.id, body.meta, body.results);
    } catch (error) {
      toast.error(error instanceof Error ? `업로드 실패: ${error.message}` : '업로드에 실패했습니다.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const registerUnknownAndIngest = () => {
    if (!unknownResult) return;
    const asset = actions.addAsset({
      hostname: unknownResult.meta.hostname,
      ip: unknownResult.meta.ip || '0.0.0.0',
      osType: /win/i.test(unknownResult.meta.os) ? 'Windows' : /k8|kube/i.test(unknownResult.meta.os) ? 'Kubernetes' : 'Linux',
      osVersion: unknownResult.meta.os,
      environment: 'PRODUCTION',
      tags: ['auto-registered'],
    });
    ingest(asset.id, unknownResult.meta, unknownResult.results);
    setUnknownResult(null);
  };

  return (
    <>
      <Panel>
        <SectionHeader
          eyebrow="SERVER DIAGNOSTICS"
          title="KISA 진단 스크립트 · 결과 파싱"
          description="읽기 전용 스크립트를 내려받아 실행하고, 표준 JSON 결과를 업로드하면 취약점 데이터가 자동 반영됩니다."
          actions={
            <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700">
              <ShieldCheck className="h-3 w-3" />
              READ-ONLY
            </span>
          }
        />

        <div className="grid grid-cols-1 gap-4 p-4 xl:grid-cols-2">
          {/* Script distribution */}
          <div className="rounded-lg border border-[#e2e8f0]">
            <div className="flex flex-wrap items-center gap-1 border-b border-[#eef2f6] p-2">
              {SCRIPTS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveScript(item.key)}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    activeScript === item.key
                      ? 'bg-emerald-600 text-white'
                      : 'text-[#475569] hover:bg-[#f1f5f9]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="space-y-3 p-3">
              <p className="break-keep text-[11px] text-[#64748b]">{script.description}</p>
              <div className="flex flex-wrap items-center gap-2">
                <PrimaryButton onClick={() => void copyScript()} disabled={!scriptContent}>
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  코드 복사
                </PrimaryButton>
                <a href={`/audit/${script.filename}`} download={script.filename}>
                  <SecondaryButton>
                    <Download className="h-3.5 w-3.5" />
                    {script.filename.endsWith('.ps1') ? '.ps1' : '.sh'} 다운로드
                  </SecondaryButton>
                </a>
              </div>
              <div className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-2.5">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#64748b]">SHA-256</p>
                <p className="mt-1 break-all font-mono text-[10px] leading-4 text-[#334155]">
                  {scriptLoading ? '계산 중...' : scriptHash || '스크립트를 불러오지 못했습니다.'}
                </p>
              </div>
              <div className="max-h-[260px] overflow-auto rounded-md border border-[#e2e8f0] bg-[#0f172a] p-3">
                {scriptLoading ? (
                  <p className="flex items-center gap-2 text-[11px] text-slate-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> 스크립트 로딩 중...
                  </p>
                ) : scriptContent ? (
                  <pre className="whitespace-pre font-mono text-[10px] leading-4 text-slate-200">{scriptContent}</pre>
                ) : (
                  <p className="text-[11px] text-slate-400">스크립트를 사용할 수 없습니다.</p>
                )}
              </div>
            </div>
          </div>

          {/* Result upload */}
          <div className="rounded-lg border border-[#e2e8f0]">
            <div className="border-b border-[#eef2f6] px-3 py-2.5">
              <h3 className="text-[12px] font-semibold text-[#0f172a]">진단 결과 업로드</h3>
            </div>
            <div className="space-y-3 p-3">
              <SelectField
                label="대상 자산"
                value={selectedAssetId}
                onChange={setSelectedAssetId}
                options={
                  assets.length === 0
                    ? [{ value: '', label: '등록된 자산 없음' }]
                    : assets.map((asset) => ({
                        value: asset.id,
                        label: `${asset.hostname} (${asset.ip}) · ${asset.osType}`,
                      }))
                }
              />
              {assets.length === 0 && (
                <Alert tone="warning">
                  자산이 없습니다.{' '}
                  <Link href="/assets" className="font-semibold underline">
                    자산관리에서 먼저 등록
                  </Link>
                  하세요.
                </Alert>
              )}

              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                  void handleFile(event.dataTransfer.files?.[0]);
                }}
                className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-7 text-center transition-colors ${
                  dragActive ? 'border-emerald-400 bg-emerald-50' : 'border-[#e2e8f0] bg-[#f8fafc]'
                }`}
              >
                <UploadCloud className="h-7 w-7 text-emerald-500" />
                <p className="mt-2 break-keep text-[12px] font-medium text-[#0f172a]">
                  JSON 결과 파일을 드래그하거나 선택하세요
                </p>
                <p className="mt-1 text-[10px] text-[#94a3b8]">.json · 최대 5MB · 서버 스키마 검증</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,application/json"
                  aria-label="진단 결과 JSON 파일"
                  className="sr-only"
                  onChange={(event) => void handleFile(event.target.files?.[0])}
                />
                <SecondaryButton className="mt-3" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileJson className="h-3.5 w-3.5" />}
                  {uploading ? '검증 중...' : '파일 선택'}
                </SecondaryButton>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SecondaryButton onClick={simulateSample} disabled={!selectedAsset}>
                  <PlayCircle className="h-3.5 w-3.5" />
                  샘플 진단결과 즉시 파싱 시뮬레이션
                </SecondaryButton>
                <span className="text-[10px] text-[#94a3b8]">
                  등록 자산의 최근 결과 {assetVulnerabilities.length}건
                </span>
              </div>

              {lastResult && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {lastResult.meta.hostname} · {formatDateTime(lastResult.meta.scannedAt)}
                  </p>
                  <p className="mt-1 text-[10px] text-emerald-700">
                    {lastResult.results.length}건 파싱 · 취약 {lastResult.results.filter((item) => item.status === 'VULNERABLE').length}건
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {lastResult && (
          <div className="border-t border-[#eef2f6] p-4">
            <div className="mb-2 flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5 text-[#64748b]" />
              <h3 className="text-[12px] font-semibold text-[#0f172a]">최근 파싱 결과 미리보기</h3>
            </div>
            <div className="overflow-x-auto rounded-md border border-[#e2e8f0]">
              <table className="w-full min-w-[720px] text-left text-[11px]">
                <thead className="bg-[#f8fafc] font-mono text-[9px] uppercase tracking-[0.08em] text-[#64748b]">
                  <tr>
                    <th className="px-3 py-2 font-medium">코드</th>
                    <th className="px-3 py-2 font-medium">항목</th>
                    <th className="px-3 py-2 font-medium">심각도</th>
                    <th className="px-3 py-2 font-medium">상태</th>
                    <th className="px-3 py-2 font-medium">증적</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {lastResult.results.map((item) => (
                    <tr key={item.code}>
                      <td className="px-3 py-2 font-mono text-[10px] text-[#334155]">{item.code}</td>
                      <td className="px-3 py-2 text-[#0f172a]">{item.title}</td>
                      <td className="px-3 py-2"><SeverityPill severity={item.severity} /></td>
                      <td className="px-3 py-2"><VulnerabilityPill status={item.status} /></td>
                      <td className="max-w-[320px] truncate px-3 py-2 font-mono text-[10px] text-[#64748b]">{item.evidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Panel>

      <ConfirmDialog
        open={unknownResult !== null}
        title={`미등록 자산(${unknownResult?.meta.hostname ?? ''})을 신규 등록할까요?`}
        description="업로드된 진단 결과의 호스트명이 자산관리에 없습니다. 확인하면 자산을 자동 등록하고 결과를 즉시 반영합니다."
        confirmLabel="등록 후 반영"
        tone="primary"
        onConfirm={registerUnknownAndIngest}
        onClose={() => setUnknownResult(null)}
      />
    </>
  );
}
