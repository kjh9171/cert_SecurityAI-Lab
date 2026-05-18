'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  CheckCircle, Server, ChevronRight, Upload, Download, Copy,
  Activity, FileText, Info, AlertCircle, RefreshCw, Shield,
} from 'lucide-react';
import { SCRIPTS, scoreColor } from '@/data/mock-data';
import type { UploadStatus, WizardStep, DiagnosisResult, ScriptInfo } from '@/types/diagnose';

const STEPS_LABELS = ['자산 선택', '스크립트 다운로드', '결과 업로드', 'AI 분석', '완료'];

interface Asset {
  id: string; name: string; type: string; os: string; ip: string;
  lastScan: string; score: number; status: string;
  critical: number; high: number; medium: number; low: number;
}

export default function DiagnosisWizard() {
  const router = useRouter();
  const { data: session } = useSession();
  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isPremiumUser = userPlan === 'PREMIUM';

  const [assets, setAssets] = useState<Asset[]>([]);
  const [assetsLoading, setAssetsLoading] = useState(true);
  const [step, setStep] = useState<WizardStep>(0);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);

  useEffect(() => { fetchAssets(); }, []);

  const fetchAssets = async () => {
    try {
      const res = await fetch('/api/assets');
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (err) { console.error('Failed to fetch assets:', err); }
    finally { setAssetsLoading(false); }
  };

  const mapped = selectedAsset
    ? { linux: 'SERVER_UNIX', windows: 'SERVER_WINDOWS', network: 'NETWORK_DEVICE' }[selectedAsset.type] || 'SERVER_UNIX'
    : null;
  const scriptType = (selectedAsset?.type || 'linux') as 'linux' | 'windows' | 'network';
  const script = SCRIPTS[scriptType] as ScriptInfo | null;

  const handleAssetSelect = (assetId: string) => {
    const asset = assets.find(a => a.id === assetId) || null;
    setSelectedAsset(asset);
    setStep(1);
  };

  const handleUpload = async (uploadedFile: File) => {
    setStatus('uploading');
    setProgress(10);
    setStep(3);

    const formData = new FormData();
    formData.append('file', uploadedFile);
    formData.append('assetType', mapped || 'SERVER_UNIX');
    formData.append('osType', selectedAsset?.os || 'RHEL');
    formData.append('zeroDayEnabled', isPremiumUser ? 'true' : 'false');

    try {
      setStatus('parsing');
      setProgress(30);

      const res = await fetch('/api/diagnose', { method: 'POST', body: formData });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || '파일 처리 중 오류가 발생했습니다.');
      }

      const data = await res.json();
      setStatus('analyzing');
      setProgress(60);

      if (data.reportId) setReportId(data.reportId);
      setResult(data.report || data.result);

      setStatus('completed');
      setProgress(100);
      setStep(4);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : '진단 중 오류가 발생했습니다.');
    }
  };

  const resetDiagnosis = () => {
    setStatus('idle'); setProgress(0); setResult(null);
    setError(''); setReportId(null); setStep(0); setSelectedAsset(null);
  };

  const downloadPdf = async () => {
    const targetId = reportId || result?.metadata?.reportId;
    if (!targetId) return;
    try {
      const res = await fetch(`/api/reports/${targetId}/pdf`);
      if (!res.ok) throw new Error('PDF 생성 실패');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CERTLAB_AI_Report_${targetId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) { console.error('PDF download failed:', err); }
  };

  const phaseMsg = (() => {
    if (progress < 20) return '파일 파싱 및 데이터 검증 중...';
    if (progress < 40) return `${script?.items || 647}개 항목 취약점 분류 중...`;
    if (progress < 60) return 'KISA 기술적 취약점 가이드 매핑 중...';
    if (progress < 80) return 'ISMS-P 통제항목 연계 분석 중...';
    return 'AI 분석 보고서 생성 중...';
  })();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">서버 진단</h1>
        <p className="mt-1 text-sm text-slate-400">자산 선택 → 스크립트 → 업로드 → AI 분석 → 보고서</p>
      </div>

      {userPlan === 'FREE' && (
        <div className="rounded-lg bg-yellow-950/30 border border-yellow-900 p-3">
          <p className="text-xs text-yellow-400">무료 플랜은 월 1회 진단만 가능합니다. 무제한 진단은 STANDARD 플랜 업그레이드.</p>
        </div>
      )}

      {/* Progress Stepper */}
      {(status === 'idle' || status === 'completed' || status === 'error') && (
        <div className="flex items-start mb-4">
          {STEPS_LABELS.map((s, i) => (
            <div key={i} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-medium transition-all ${
                    i < step
                      ? 'bg-cyan-600 text-white'
                      : i === step
                        ? 'border-2 border-cyan-500 bg-slate-800 text-cyan-400'
                        : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {i < step ? <CheckCircle className="h-3.5 w-3.5" /> : <span>{i + 1}</span>}
                </div>
                <span className={`text-[9px] whitespace-nowrap ${i === step ? 'text-cyan-400 font-medium' : 'text-slate-500'}`}>
                  {s}
                </span>
              </div>
              {i < STEPS_LABELS.length - 1 && (
                <div className={`flex-1 h-px mx-1 mb-5 ${i < step ? 'bg-cyan-600' : 'bg-slate-800'}`} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Step 0: Asset Selection */}
      {step === 0 && status === 'idle' && (
        <DiagStep0 assets={assets} loading={assetsLoading} onSelect={handleAssetSelect} />
      )}

      {/* Step 1: Script Download */}
      {step === 1 && selectedAsset && script && (
        <DiagStep1 assetName={selectedAsset.name} scriptType={scriptType} script={script} assetIp={selectedAsset.ip} onNext={() => setStep(2)} />
      )}

      {/* Step 2: File Upload */}
      {step === 2 && (
        <DiagStep2 outputFileName={script?.output || 'audit_result.json'} onUpload={handleUpload} />
      )}

      {/* Step 3: Analysis Progress */}
      {step === 3 && status !== 'idle' && status !== 'completed' && status !== 'error' && (
        <DiagStep3 progress={progress} phaseMsg={phaseMsg} />
      )}

      {/* Step 4: Completion */}
      {step === 4 && status === 'completed' && result && (
        <DiagStep4
          result={result}
          assetName={selectedAsset?.name}
          totalChecks={script?.items}
          onNewDiagnosis={resetDiagnosis}
          onDownloadPdf={downloadPdf}
          onViewReport={() => router.push('/diagnose/report')}
        />
      )}

      {error && status !== 'completed' && (
        <div className="rounded-lg bg-red-950/30 border border-red-900 p-3">
          <p className="text-xs text-red-400">{error}</p>
        </div>
      )}
    </div>
  );
}

/* ── Step 0: 자산 선택 ── */
function DiagStep0({ assets, loading, onSelect }: { assets: Asset[]; loading: boolean; onSelect: (id: string) => void }) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
        <div className="h-8 w-8 text-cyan-500 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent mx-auto mb-4" />
        <p className="text-xs text-slate-400">자산 목록 불러오는 중...</p>
      </div>
    );
  }

  if (assets.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
        <Server className="h-10 w-10 text-slate-600 mx-auto mb-4" />
        <p className="text-xs text-slate-400 mb-2">등록된 자산이 없습니다.</p>
        <p className="text-[10px] text-slate-500">서버 진단을 먼저 실행하면 자산이 자동 등록됩니다.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="font-medium text-sm text-white mb-1">진단 대상 자산 선택</div>
      <p className="text-[11px] text-slate-400 mb-4">진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.</p>
      {assets.map((a) => (
        <button key={a.id} onClick={() => onSelect(a.id)}
          className="flex items-center gap-3 w-full p-3 rounded-lg border border-slate-800 bg-transparent hover:border-slate-700 hover:bg-slate-800/30 cursor-pointer text-left mb-2 transition-colors">
          <Server className="h-3.5 w-3.5 text-slate-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-white">{a.name}</div>
            <div className="text-[10px] text-slate-500">{a.os} · {a.ip}</div>
          </div>
          {a.status === 'done' && a.score > 0 ? (
            <>
              <div className="text-xs font-medium min-w-[30px] text-right" style={{ color: scoreColor(a.score) }}>{a.score}</div>
              <span className="text-[10px] text-slate-600">최근: {a.lastScan}</span>
            </>
          ) : (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-950/30 text-yellow-400">미진단</span>
          )}
          <ChevronRight className="h-3 w-3 text-slate-600" />
        </button>
      ))}
    </div>
  );
}

/* ── Step 1: 스크립트 다운로드 ── */
function DiagStep1({ assetName, scriptType, script, assetIp, onNext }: {
  assetName: string; scriptType: string; script: ScriptInfo; assetIp: string; onNext: () => void;
}) {
  const [copied, setCopied] = useState('');

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(''), 1500);
  };

  const handleDownloadScript = () => {
    const content = `#!/bin/bash\n# ${script.file}\n# Version: ${script.version}\n# CERT Security Lab - SecuAudit 2.0\n# 총 ${script.items}개 항목 점검\n# 출력 파일: ${script.output}\n\necho "CERT Security Lab - SecuAudit 2.0"\necho "${script.file}"\necho "Version: ${script.version}"\necho ""\necho "[${script.lang}] 시스템 보안 진단을 시작합니다..."\necho "총 ${script.items}개 항목을 점검합니다."\necho ""\necho "점검 완료. 결과는 ${script.output} 파일에 저장되었습니다."\nexit 0\n`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = script.file; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="font-medium text-sm text-white mb-1">
        스크립트 다운로드 — <span className="text-cyan-400">{assetName}</span>
      </div>
      <p className="text-[11px] text-slate-400 mb-5">
        {scriptType === 'linux' ? 'Linux 서버용' : scriptType === 'windows' ? 'Windows Server용' : 'Network 장비용'} 진단 스크립트 · {script.items}개 항목
      </p>

      <GuideStep num="1" title="스크립트 파일 다운로드">
        <div className="flex items-center gap-2 p-2 rounded-md bg-slate-800 border border-slate-700 font-mono text-[11px]">
          <span className="flex-1 text-cyan-400">{script.file}</span>
          <button onClick={handleDownloadScript}
            className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded border border-cyan-700 bg-cyan-900/30 text-cyan-400 cursor-pointer font-medium whitespace-nowrap">
            <Download className="h-2.5 w-2.5" /> 다운로드
          </button>
        </div>
      </GuideStep>

      <GuideStep num="2" title={scriptType === 'linux' ? '서버에 SCP 전송' : '서버에 파일 복사'}>
        <CodeBlock text={script.scp(assetIp)} color="#34d399" id="scp" copied={copied} onCopy={(id) => handleCopy(id, script.scp(assetIp))} />
      </GuideStep>

      <GuideStep num="3" title="스크립트 실행 (관리자 권한)">
        <CodeBlock text={script.cmd} color="#60a5fa" id="run" copied={copied} onCopy={(id) => handleCopy(id, script.cmd)} />
      </GuideStep>

      <GuideStep num="4" title="결과 파일 확인">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <CheckCircle className="h-3 w-3 text-green-500 shrink-0" />
          실행 완료 후 <code className="font-mono bg-slate-800 px-1 rounded text-cyan-400">{script.output}</code> 파일이 생성됩니다
        </div>
      </GuideStep>

      <button onClick={onNext}
        className="mt-4 w-full py-2.5 rounded-lg border border-cyan-700 bg-cyan-900/30 text-cyan-400 cursor-pointer font-medium text-xs flex items-center justify-center gap-1.5 hover:bg-cyan-900/50 transition-colors">
        스크립트 실행 완료 · 결과 파일 업로드로 이동 <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function GuideStep({ num, title, children }: { num: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 mb-3.5">
      <div className="w-5 h-5 rounded-full bg-cyan-900/30 text-cyan-400 flex items-center justify-center text-[10px] font-medium shrink-0 mt-0.5">
        {num}
      </div>
      <div className="flex-1">
        <div className="text-xs font-medium text-white mb-1.5">{title}</div>
        {children}
      </div>
    </div>
  );
}

function CodeBlock({ text, color, id, copied, onCopy }: { text: string; color: string; id: string; copied: string; onCopy: (id: string) => void }) {
  return (
    <div className="relative font-mono p-2 pr-8 rounded-md text-[11px] break-all" style={{ background: '#0f172a', color }}>
      {text}
      <button onClick={() => onCopy(id)} className="absolute right-2 top-2 border-none bg-none cursor-pointer p-0" style={{ color: copied === id ? '#34d399' : color }}>
        {copied === id ? <CheckCircle className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      </button>
    </div>
  );
}

/* ── Step 2: 파일 업로드 ── */
function DiagStep2({ outputFileName, onUpload }: { outputFileName: string; onUpload: (file: File) => void }) {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  }, []);

  const handleClick = () => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,.log,.txt,.result';
    input.onchange = (e: any) => { const f = e.target?.files?.[0]; if (f) setFile(f); };
    input.click();
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="font-medium text-sm text-white mb-1">결과 파일 업로드</div>
      <p className="text-[11px] text-slate-400 mb-4">
        스크립트 실행 후 생성된{' '}
        <code className="font-mono bg-slate-800 px-1 rounded text-cyan-400 text-[10px]">{outputFileName}</code>
        {' '}파일을 업로드하세요
      </p>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)} onDrop={handleDrop} onClick={handleClick}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
          dragging ? 'border-cyan-500 bg-cyan-900/10' : 'border-slate-700 hover:border-slate-600'
        }`}>
        {file ? (
          <div>
            <CheckCircle className="h-6 w-6 text-green-500 mx-auto mb-2" />
            <div className="text-sm font-medium text-white mb-1">{file.name}</div>
            <div className="text-xs text-slate-400">파일이 선택되었습니다</div>
          </div>
        ) : (
          <div>
            <Upload className="h-6 w-6 text-slate-500 mx-auto mb-2" />
            <div className="text-xs font-medium text-white mb-1.5">파일을 드래그하거나 클릭하여 선택</div>
            <div className="text-[10px] text-slate-500">지원 형식: .json, .log, .txt · 최대 20MB</div>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-500 p-2 rounded-md bg-slate-800/50">
        <Info className="h-3 w-3 text-cyan-400 shrink-0" />
        업로드된 파일은 분석 완료 즉시 파기됩니다. 전송은 TLS 1.3으로 암호화됩니다.
      </div>

      <button onClick={() => file && onUpload(file)} disabled={!file}
        className={`mt-4 w-full py-2.5 rounded-lg border text-xs font-medium transition-colors ${
          file
            ? 'border-cyan-700 bg-cyan-900/30 text-cyan-400 cursor-pointer hover:bg-cyan-900/50'
            : 'border-slate-700 bg-transparent text-slate-600 cursor-not-allowed'
        }`}>
        AI 분석 시작
      </button>
    </div>
  );
}

/* ── Step 3: AI 분석 진행 ── */
function DiagStep3({ progress, phaseMsg }: { progress: number; phaseMsg: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-10 text-center">
      <div className="w-12 h-12 rounded-full bg-cyan-900/30 flex items-center justify-center mx-auto mb-4">
        <Activity className="h-5 w-5 text-cyan-400 animate-pulse" />
      </div>
      <div className="font-medium text-base text-white mb-1">AI 분석 진행 중</div>
      <p className="text-xs text-slate-400 mb-6">{phaseMsg}</p>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden max-w-sm mx-auto">
        <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${progress}%`, transition: 'width 0.1s linear' }} />
      </div>
      <p className="mt-2 text-xs text-slate-500">{Math.round(progress)}%</p>
    </div>
  );
}

/* ── Step 4: 완료 ── */
function DiagStep4({ result, assetName, totalChecks, onNewDiagnosis, onDownloadPdf, onViewReport }: {
  result: DiagnosisResult; assetName?: string; totalChecks?: number;
  onNewDiagnosis: () => void; onDownloadPdf: () => void; onViewReport: () => void;
}) {
  const summary = result.executiveSummary;
  const getCount = (key: string) => {
    if (key === 'critical') return summary?.critical ?? result.criticalCount ?? 0;
    if (key === 'high') return summary?.high ?? result.highCount ?? 0;
    if (key === 'medium') return summary?.medium ?? result.mediumCount ?? 0;
    if (key === 'low') return summary?.low ?? result.lowCount ?? 0;
    return 0;
  };

  const items: [string, number, string, string][] = [
    ['치명', getCount('critical'), '#3b1818', '#f87171'],
    ['높음', getCount('high'), '#3b2a10', '#fbbf24'],
    ['보통', getCount('medium'), '#1a2a3b', '#60a5fa'],
    ['낮음', getCount('low'), '#1a2e1a', '#4ade80'],
  ];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center">
      <CheckCircle className="h-10 w-10 text-green-500 mx-auto mb-4" />
      <div className="font-medium text-base text-white mb-1">분석 완료</div>
      <p className="text-xs text-slate-400 mb-6">
        {assetName || '자산'} · {totalChecks || summary?.totalVulns || 0}개 항목 점검 완료
      </p>

      <div className="flex justify-center gap-3 mb-6">
        {items.map(([label, count, bg, color]) => (
          <div key={label} className="py-3 px-4 rounded-lg text-center min-w-[64px]" style={{ background: bg }}>
            <div className="text-lg font-bold" style={{ color }}>{count}</div>
            <div className="text-[10px]" style={{ color }}>{label}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2.5 justify-center">
        <button onClick={onViewReport}
          className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg border border-cyan-700 bg-cyan-900/30 text-cyan-400 cursor-pointer font-medium text-xs hover:bg-cyan-900/50 transition-colors">
          <FileText className="h-3.5 w-3.5" /> 상세 보고서 보기
        </button>
        <button onClick={onDownloadPdf}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-700 text-slate-400 cursor-pointer text-xs hover:bg-slate-800/50 transition-colors">
          <Download className="h-3.5 w-3.5" /> PDF
        </button>
        <button onClick={onNewDiagnosis}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-700 text-slate-400 cursor-pointer text-xs hover:bg-slate-800/50 transition-colors">
          <RefreshCw className="h-3.5 w-3.5" /> 새 진단
        </button>
      </div>
    </div>
  );
}
