'use client';
import { useState, useEffect, useRef } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';
import { getAllItems, getChecklistByCategory, getStats } from '@/data/unix-security-checklist';
import type { SecurityCheckItem, CheckResult } from '@/data/unix-security-checklist';
import { CENTOS_SCAN_ACTUAL_RESULTS, toCheckResult, CENTOS_SERVER_INFO, CENTOS_SCAN_DETAILS } from '@/data/centos-scan-result';
import PaywallModal from '@/components/plan/PaywallModal';
import { usePolling } from '@/hooks/usePolling';
import toast from 'react-hot-toast';

interface Asset {
  id: string;
  name: string;
  type: string;
  address: string;
  description: string | null;
  location: string | null;
  os: string | null;
  status: string;
  tags: string | null;
  managerName: string | null;
  responsiblePerson: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { scanUploads: number };
}

interface ScanResult {
  id: string;
  fileName: string;
  originalName: string;
  status: string;
  score: number | null;
  critical: number;
  high: number;
  medium: number;
  low: number;
  findings: unknown[];
  createdAt: string;
}

// ============================================================
// 자산 유형별 스크립트 메타데이터 조회
// DB(ScanScript 모델)에서 해당 자산 유형의 진단 스크립트 정보를 조회합니다.
// 기존 하드코딩된 SCRIPTS 객체를 대체하는 동적 방식입니다.
// ============================================================
const ASSET_TYPES = ['SERVER', 'NETWORK', 'DATABASE', 'WEB', 'CLOUD', 'ENDPOINT'] as const;
type AssetTypeLabel = typeof ASSET_TYPES[number];

/** 자산 유형별 한글 레이블 매핑 */
const ASSET_TYPE_LABELS: Record<string, string> = {
  SERVER: '서버 (OS)',
  NETWORK: '네트워크',
  DATABASE: '데이터베이스',
  WEB: '웹/WAS',
  CLOUD: '클라우드',
  ENDPOINT: '엔드포인트',
};

/** 자산 유형별 아이콘 매핑 */
const ASSET_TYPE_ICONS: Record<string, string> = {
  SERVER: '🖥️',
  NETWORK: '🌐',
  DATABASE: '🗄️',
  WEB: '🌍',
  CLOUD: '☁️',
  ENDPOINT: '💻',
};

const STEPS = ['자산 선택', '스크립트 다운로드', '결과 업로드', 'AI 분석', '결과 & 보고서'];

export default function Scan() {
  const [step, setStep] = useState(0)
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedScan, setSelectedScan] = useState<ScanResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [showPaywall, setShowPaywall] = useState(false);
  const [showDlOptions, setShowDlOptions] = useState(false);
  const [dlDistro, setDlDistro] = useState<'ubuntu' | 'centos' | 'rocky' | 'debian' | 'rhel' | 'generic'>('generic');
  const [reportGenerated, setReportGenerated] = useState(false);
  
  // ============================================================
  // 비동기 진단 폴링 상태 (Area 3)
  // ============================================================
  const [diagnoseRunId, setDiagnoseRunId] = useState<string | null>(null);
  const [pollingStatus, setPollingStatus] = useState<'idle' | 'polling' | 'completed' | 'failed'>('idle');
  
  // usePolling 훅으로 비동기 진단 상태 폴링
  const { data: diagnoseData, error: pollingError, loading: pollingLoading, isComplete: pollingComplete, stop: stopPolling } = usePolling(
    async () => {
      if (!diagnoseRunId) throw new Error('Run ID 없음');
      const res = await fetch(`/api/diagnose/status/${diagnoseRunId}`);
      if (!res.ok) throw new Error('상태 조회 실패');
      return res.json();
    },
    {
      interval: 3000,
      stopCondition: (data) => data.status === 'COMPLETED' || data.status === 'FAILED',
      maxAttempts: 200,
    }
  );
   
  // ============================================================
  // 통합 보고서 연동 상태 (점검 항목별 결과)
  // AI 분석 완료 후 unified report에서 추출한 항목별 점검 결과
  // ============================================================
  const [checkItemResults, setCheckItemResults] = useState<Array<{
    code: string;
    category: string;
    checkName: string;
    severity: string;
    result: string;
    score: number;
    maxScore: number;
  }> | null>(null);
  
  // ============================================================
  // 스크립트 메타데이터 상태 (동적 로드)
  // ============================================================
  const [scriptInfoCache, setScriptInfoCache] = useState<Record<string, {
    fileName: string;
    version: string;
    checksumSha256?: string;
    description?: string;
    fileSize?: number;
    itemCount?: number;
    updatedAt?: string | null;
  }>>({});
  
  // 폴링 완료 시 처리
  useEffect(() => {
    if (pollingComplete && diagnoseData) {
      setPollingStatus('completed');
      if (diagnoseData.status === 'COMPLETED') {
        const aiReport = diagnoseData.aiReport;
        if (aiReport) {
          setSelectedScan({
            id: diagnoseRunId!,
            fileName: 'async-scan.json',
            originalName: '비동기 진단 결과',
            status: 'analyzed',
            score: aiReport.score,
            critical: aiReport.critical,
            high: aiReport.high,
            medium: aiReport.medium,
            low: aiReport.low,
            findings: aiReport.findings,
            createdAt: new Date().toISOString(),
          });
          toast.success('AI 분석이 완료되었습니다!');
          setStep(4);
        }
      } else {
        toast.error(diagnoseData.errorMsg || 'AI 분석에 실패했습니다.');
        setPollingStatus('failed');
      }
      stopPolling();
    }
  }, [pollingComplete, diagnoseData, diagnoseRunId, stopPolling]);

  useEffect(() => {
    loadAssets();
    loadHistory();
  }, []);

  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(timer);
          setAnalyzing(false);
          setStep(4);
          loadHistory();
          return 100;
        }
        return p + 3;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [analyzing]);

  // ============================================================
  // 분석 완료(Step 4) 시 점검 항목 결과 추출
  // ============================================================
  useEffect(() => {
    if (step === 4 && selectedScan && selectedAsset) {
      fetch('/api/checklist/auto-populate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scanUploadId: selectedScan.id,
          assetType: selectedAsset.type,
        }),
      }).then(res => res.json()).then(data => {
        if (data.success && data.items && data.items.length > 0) {
          const allItems = data.items.flatMap((cat: any) => cat.items);
          const results = allItems.map((item: any) => ({
            code: String(item.order),
            category: item.category,
            checkName: item.checkName,
            severity: item.severity,
            result: item.result === 'PASS' ? '양호' : item.result === 'FAIL' ? '취약' : 'N/A',
            score: item.result === 'PASS' ? 1 : 0,
            maxScore: 1,
          }));
          setCheckItemResults(results);
        }
      }).catch(() => {});
    }
  }, [step, selectedScan?.id]);

  // ============================================================
  // 자산 선택 시 스크립트 메타데이터 자동 로드
  // 사용자가 진단할 자산을 선택하면 해당 자산 유형의 스크립트 정보를
  // DB(ScanScript)에서 조회하여 화면에 표시합니다.
  // ============================================================
  useEffect(() => {
    if (selectedAsset) {
      loadScriptMeta(selectedAsset.type);
    }
  }, [selectedAsset]);

  const loadAssets = async () => {
    try {
      const res = await fetch('/api/assets');
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch { /* ignore */ }
  };

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/scan');
      if (res.ok) {
        const data = await res.json();
        setHistory(data.scans || []);
      }
    } catch { /* ignore */ }
  };

  // ============================================================
  // 스크립트 메타데이터 로드
  // 선택한 자산 유형의 진단 스크립트 정보를 API에서 조회합니다.
  // ============================================================
  const loadScriptMeta = async (assetType: string) => {
    if (scriptInfoCache[assetType]) return scriptInfoCache[assetType];
    try {
      const res = await fetch(`/api/scan/script?type=${assetType}&meta=true`);
      if (res.ok) {
        const meta = await res.json();
        const info = {
          fileName: meta.fileName || `${assetType.toLowerCase()}_security_check.sh`,
          version: meta.version || '1.0.0',
          checksumSha256: meta.checksumSha256,
          description: meta.description || `${ASSET_TYPE_LABELS[assetType] || assetType} 보안 진단 스크립트`,
          fileSize: meta.fileSize,
          itemCount: meta.itemCount || 0,
          updatedAt: typeof meta.updatedAt === 'string'
            ? new Date(meta.updatedAt).toLocaleDateString('ko-KR')
            : null,
        };
        setScriptInfoCache(prev => ({ ...prev, [assetType]: info }));
        return info;
      }
    } catch {
      console.error('[ScriptMeta] Failed to load for:', assetType);
    }
    return null;
  };

  // 비동기 진단 시작 (Area 3 - POST /api/diagnose + 폴링)
  const startAsyncDiagnose = async (file: File) => {
    if (!selectedAsset) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadProgressText('업로드 준비 중...');

    try {
      // 1) 파일 내용 읽기
      const content = await file.text();
      
      // 2) 업로드 진행 시뮬레이션 (실제로는 JSON 직렬화라 빠름)
      setUploadProgress(50);
      setUploadProgressText('진단 데이터 전송 중...');
      
      // 3) 비동기 진단 API 호출 (즉시 runId 반환)
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scanData: content,
          fileName: file.name,
          assetId: selectedAsset.id,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || '진단 요청 실패');
      }

      const { runId } = await res.json();
      setDiagnoseRunId(runId);
      setUploadProgress(100);
      setUploadProgressText('진단 요청 접수 완료! 분석 대기 중...');
      toast.success('진단 요청이 접수되었습니다. 분석을 기다리는 중...');
      
      // 4) Step 3 (AI 분석)로 이동 - 폴링 시작
      setPollingStatus('polling');
      setTimeout(() => {
        setStep(3);
        setUploading(false);
        setUploadProgress(0);
      }, 500);
      
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '서버 오류');
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json') && !file.name.endsWith('.txt')) {
      toast.error('JSON 또는 TXT 파일만 업로드 가능합니다.');
      return;
    }

    // 새로운 비동기 진단 흐름 사용
    await startAsyncDiagnose(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

const handleDownloadScript = async (assetType: string, options?: { distro?: string }) => {
    const meta = await loadScriptMeta(assetType);
    if (!meta) {
      alert(`[${ASSET_TYPE_LABELS[assetType] || assetType}] 자산 유형에 대한 스크립트 정보를 찾을 수 없습니다.`);
      return;
    }

    let url = `/api/scan/script?type=${assetType}`;
    if (options?.distro && options.distro !== 'generic') {
      url += `&distro=${options.distro}`;
    }

    const link = document.createElement('a');
    link.href = url;
    link.download = meta.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Show checksum notification
    if (meta.checksumSha256) {
      alert(`다운로드 완료!\n파일: ${meta.fileName}\nSHA256 체크섬: ${meta.checksumSha256}\n\n이 체크섬을 업로드 시 검증에 사용할 수 있습니다.`);
    }

    setShowDlOptions(false);
  };

const handleScanReport = async (scan: ScanResult) => {
  try {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scanUploadId: scan.id }),
    });
    if (res.ok) {
      setReportGenerated(true);
      setTimeout(() => setReportGenerated(false), 5000);
    } else {
      const data = await res.json();
      alert(data.message || '보고서 생성에 실패했습니다.');
    }
  } catch {
    alert('보고서 생성 중 오류가 발생했습니다.');
  }
};

  const startDiagnosis = (asset: Asset) => {
    setSelectedAsset(asset);
    setStep(1);
  };

  const resetScan = () => {
    setStep(0);
    setSelectedAsset(null);
    setSelectedScan(null);
    setProgress(0);
    setAnalyzing(false);
  };

  const analysisMessage = progress < 25 ? '점검 아카이브 파싱 및 정합성 검증 중...'
    : progress < 50 ? 'KISA 기술적 가이드라인 제어 통제점 대조 중...'
    : progress < 75 ? '도출 약점 기반 취약항목 자동 등급화 분류 중...'
    : '종합 진단 보고서 데이터 파이프라인 마운팅 중...';

  // Script builder functions
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-slate-700/50">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">서버 진단</h1>
          <p className="text-sm text-text-secondary mt-1">자산 선택 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서</p>
        </div>
        <div className="flex gap-2">
          {step > 0 && (
            <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={resetScan}>
              처음으로
            </Button>
          )}
        </div>
      </div>

      {/* Step indicator */}
      <div className="flex items-center justify-between gap-2 bg-bg-elevated border border-slate-700/50 rounded-xl p-4 shadow-card">
        {STEPS.map((s, idx) => {
          const isDone = idx < step;
          const isActive = idx === step;
          return (
            <div key={idx} className="flex-1 flex items-center gap-2">
              <div className="flex flex-col items-center sm:flex-row gap-1.5">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  isDone ? 'bg-green-500 text-white' : isActive ? 'bg-brand-accent text-white ring-4 ring-brand-accent/20' : 'bg-slate-700 text-slate-400'
                }`}>
                  {isDone ? '✓' : idx + 1}
                </div>
                <span className={`text-xs font-bold ${isActive ? 'text-brand-accent' : isDone ? 'text-green-400' : 'text-slate-400'} hidden lg:inline`}>
                  {s}
                </span>
              </div>
              {idx < STEPS.length - 1 && <div className={`flex-1 h-0.5 ${idx < step ? 'bg-green-400' : 'bg-slate-700'}`} />}
            </div>
          );
        })}
      </div>

      {/* Step 0: Asset selection */}
      {step === 0 && (
        <Card>
          <h3 className="text-lg font-medium mb-4 text-text-primary">진단 대상 자산 선택</h3>
          {assets.length > 0 ? (
            <div className="space-y-2">
              {assets.map((a) => (
                <button
                  key={a.id}
                  onClick={() => startDiagnosis(a)}
                  className="w-full flex items-center justify-between p-4 border border-slate-700/50 rounded-xl hover:border-brand-accent hover:bg-slate-800/50 transition text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🖥️</span>
                    <div>
                      <span className="text-sm font-bold text-text-primary">{a.name}</span>
                      <p className="text-xs text-text-secondary">{a.os || 'OS 미등록'} • {a.address}</p>
                    </div>
                  </div>
                  <span className="text-brand-accent">→</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-text-secondary mb-4">등록된 서버 자산이 없습니다. scan.sh 스크립트를 실행해 주세요.</p>
              <Link href="/assets">
                <Button variant="primary">자산 등록하러 가기</Button>
              </Link>
            </div>
          )}
        </Card>
      )}

      {/* ============================================================
           Step 1: 스크립트 다운로드
           자산 유형에 따라 동적으로 스크립트 정보를 표시하고 다운로드합니다.
           ============================================================ */}
      {step === 1 && selectedAsset && (
        <Card>
          <h3 className="text-lg font-medium mb-2 text-text-primary">스크립트 다운로드</h3>
          <p className="text-sm text-text-secondary mb-4">
            자산 <strong>{selectedAsset.name}</strong> ({selectedAsset.address})용 진단 스크립트를 다운로드하여 서버에서 실행하세요.
          </p>
          {/* 동적 스크립트 정보 표시 */}
          <div className="bg-slate-800 border border-slate-700/50 rounded-xl p-4 space-y-3 mb-4">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-text-secondary">자산 유형:</span>
              <span className="font-bold text-brand-accent">{ASSET_TYPE_LABELS[selectedAsset.type] || selectedAsset.type}</span>
            </div>
            {scriptInfoCache[selectedAsset.type] ? (
              <>
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-text-secondary">지정 파일:</span>
                  <span className="font-mono font-bold">{scriptInfoCache[selectedAsset.type].fileName}</span>
                </div>
                {scriptInfoCache[selectedAsset.type].itemCount !== undefined && (
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-text-secondary">점검 항목:</span>
                    <span className="bg-brand-accent/10 text-brand-accent px-2 py-0.5 rounded font-bold">{scriptInfoCache[selectedAsset.type].itemCount}개</span>
                  </div>
                )}
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-text-secondary">버전:</span>
                  <span className="font-mono">{scriptInfoCache[selectedAsset.type].version}</span>
                </div>
                {scriptInfoCache[selectedAsset.type].updatedAt && (
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-text-secondary">최종 업데이트:</span>
                    <span className="font-mono">
                      {scriptInfoCache[selectedAsset.type].updatedAt}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="text-xs text-text-secondary text-center py-2">스크립트 정보를 불러오는 중...</div>
            )}
          </div>
          <div className="flex gap-3 flex-wrap mb-4">
            <Button variant="primary" onClick={() => setShowDlOptions(!showDlOptions)}>
              📥 스크립트 다운로드
            </Button>
            {showDlOptions && (
              <div className="w-full bg-slate-800 border border-slate-700/60 rounded-xl p-4 mt-2 space-y-3 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">다운로드 옵션</span>
                  <button onClick={() => setShowDlOptions(false)} className="text-slate-500 hover:text-white text-sm">✕</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-text-secondary block mb-1.5">리눅스 배포판</label>
                    <select value={dlDistro} onChange={(e) => setDlDistro(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-accent">
                      <option value="ubuntu">Ubuntu (18.04/20.04/22.04/24.04)</option>
                      <option value="centos">CentOS (7/8/Stream)</option>
                      <option value="rocky">Rocky Linux (8/9)</option>
                      <option value="debian">Debian (10/11/12)</option>
                      <option value="rhel">RHEL (7/8/9)</option>
                      <option value="generic">범용 Linux (호환)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-text-secondary block mb-1.5">스크립트 형식</label>
                    <div className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white">
                      전체 진단 스크립트 (JSON + TXT)
                    </div>
                  </div>
                </div>
                <div className="text-[10px] text-text-secondary bg-slate-900/50 rounded-lg p-3">
                  <p className="font-semibold text-text-primary mb-1">출력 파일</p>
                  <p>• <span className="text-brand-accent">secuaudit_result.txt:</span> 진단 결과 보고서 (양호/취약 구분)</p>
                  <p className="mt-1">서버에서 실행 후 결과 파일을 대시보드에 업로드하세요.</p>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-700/50">
                  <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={() => setShowDlOptions(false)}>취소</Button>
                  <Button variant="primary" className="text-xs py-1.5 h-auto" onClick={() => handleDownloadScript(selectedAsset.type, { distro: dlDistro })}>
                    📥 다운로드
                  </Button>
                </div>
              </div>
            )}
            <Button variant="outline" onClick={() => setStep(2)}>
                결과 파일 업로드 →
              </Button>
            </div>
          </Card>
        )}

        {/* Step 2: Upload result */}
      {step === 2 && (
        <Card>
          <h3 className="text-lg font-medium mb-2 text-text-primary">진단 결과 파일 업로드</h3>
          <p className="text-sm text-text-secondary mb-4">
            스크립트 실행 후 생성된 결과 파일을 업로드하세요.
          </p>

          {/* Upload progress bar */}
          {uploading && uploadProgress > 0 && (
            <div className="mb-4 bg-slate-800/80 border border-slate-700/50 rounded-xl p-4 backdrop-blur-sm">
              <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                <span className="flex items-center gap-1.5">
                  {uploadProgress < 100 ? (
                    <svg className="w-3.5 h-3.5 text-cyan-400 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                  <span>{uploadProgressText}</span>
                </span>
                <span className={`font-mono font-bold ${uploadProgress >= 100 ? 'text-emerald-400' : 'text-cyan-400'}`}>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-700/50 rounded-full h-2.5 overflow-hidden">
                <div
                  className={`h-2.5 rounded-full transition-all duration-500 ease-out ${
                    uploadProgress >= 100
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-500'
                  }`}
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              {uploadProgress < 100 && (
                <div className="mt-1.5 w-full bg-slate-700/30 rounded-full h-1 overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent rounded-full animate-pulse"
                    style={{ width: `${Math.min(100, uploadProgress + 20)}%` }} />
                </div>
              )}
            </div>
          )}

          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
              uploading ? 'border-brand-accent/50 bg-brand-accent/5 pointer-events-none opacity-60' : 'border-slate-600 hover:border-brand-accent'
            }`}
            onClick={() => !uploading && fileInputRef.current?.click()}
            onDragOver={(e) => { if (!uploading) { e.preventDefault(); e.stopPropagation(); } }}
            onDrop={(e) => {
              if (uploading) return;
              e.preventDefault();
              e.stopPropagation();
              const file = e.dataTransfer.files[0];
              if (file) {
                const input = fileInputRef.current;
                if (input) {
                  const dt = new DataTransfer();
                  dt.items.add(file);
                  input.files = dt.files;
                  input.dispatchEvent(new Event('change', { bubbles: true }));
                }
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.txt"
              onChange={handleFileUpload}
              className="hidden"
              id="scan-file-upload"
              disabled={uploading}
            />
            <div className="text-4xl mb-3">{uploading ? '⏳' : '📤'}</div>
            <p className="text-sm text-text-secondary mb-2">
              {uploading ? '파일 업로드 중...' : '클릭하거나 파일을 드래그하여 JSON/TXT 파일 선택'}
            </p>
            <p className="text-xs text-text-secondary mb-3">
              지원 형식: JSON (진단 결과), TXT (SECUCHECK 체크리스트 결과)
            </p>
            <Button variant="outline" isLoading={uploading} disabled={uploading}>
              {uploading ? '업로드 중...' : '파일 업로드'}
            </Button>
          </div>
        </Card>
      )}

      {/* Step 3: AI Analysis */}
      {step === 3 && (
        <Card className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-brand-accent/10 text-brand-accent flex items-center justify-center mx-auto animate-spin mb-6">
            <span className="text-2xl">🔍</span>
          </div>
          <h3 className="text-lg font-bold text-text-primary mb-2">{analysisMessage}</h3>
          <p className="text-sm text-text-secondary mb-6">AI가 진단 결과를 분석하고 있습니다...</p>
          <div className="max-w-md mx-auto space-y-2">
            <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
              <div className="bg-brand-accent h-2 rounded-full transition-all duration-100" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs font-mono text-text-secondary text-right">{progress}%</p>
          </div>
        </Card>
      )}

      {/* ============================================================
         Step 4: Results & Report (통합 결과 및 보고서)
         AI 분석 결과를 한 화면에 통합하여 표시
         ============================================================ */}
      {step === 4 && selectedScan && (
        <div className="space-y-4">
          <Card className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-green-900/30 text-green-400 flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">✅</span>
            </div>
            <h3 className="text-xl font-bold text-text-primary mb-2">AI 분석 완료</h3>
            <p className="text-sm text-text-secondary mb-4 max-w-md mx-auto">
              자산 <strong>{selectedAsset?.name}</strong>에 대한 AI 보안 진단이 완료되었습니다.
              아래에 모든 분석 결과와 통합 보고서가 표시됩니다.
            </p>
            <p className="text-sm text-text-secondary mb-4">
              자산 <strong>{selectedAsset?.name}</strong> 분석이 완료되었습니다.
            </p>
            {selectedScan.score !== null && (
              <div className="text-center mb-3 relative group">
                <div className="inline-flex items-center cursor-help">
                  <span className="text-4xl font-bold" style={{ color: selectedScan.score >= 80 ? '#22C55E' : selectedScan.score >= 60 ? '#F59E0B' : '#EF4444' }}
                    onClick={() => {
                      const el = document.getElementById('score-popover');
                      if (el) el.classList.toggle('hidden');
                    }}
                  >
                    {selectedScan.score}
                  </span>
                  <span className="text-lg text-text-secondary ml-1">/ 100</span>
                  <span className="text-[10px] text-brand-accent ml-2 cursor-pointer hover:underline">ⓘ 산출근거</span>
                </div>
                <div id="score-popover" className="hidden absolute z-50 left-1/2 -translate-x-1/2 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-xl p-4 text-left shadow-xl">
                  <div className="text-[10px] font-bold text-brand-accent mb-2 uppercase tracking-wider">보안 점수 산출식</div>
                  <div className="text-xs text-text-secondary space-y-1">
                    <p>점수 = (취득점수 합계 ÷ N/A 제외 총 가중점수) × 100</p>
                    <div className="border-t border-slate-700 my-2" />
                    <p>항목별 점수 = 중요도 가중치 × 진단 결과</p>
                    <ul className="list-disc list-inside text-[10px]">
                      <li>중요도 상(3): 치명/높음 취약점</li>
                      <li>중요도 중(2): 보통 취약점</li>
                      <li>중요도 하(1): 낮음 취약점</li>
                      <li>N/A 항목: 분모/분자 모두 제외</li>
                    </ul>
                    <div className="border-t border-slate-700 my-2" />
                    <p className="text-[10px] text-text-muted">
                      양호: 가중치만큼 점수 취득<br />
                      취약: 0점<br />
                      N/A: 계산에서 제외
                    </p>
                  </div>
                </div>
              </div>
            )}
            <div className="bg-slate-800 border border-slate-700/50 rounded-xl p-4 grid grid-cols-4 gap-4 max-w-md mx-auto mb-4">
              <div className="text-center">
                <div className="text-xl font-bold text-red-400">{selectedScan.critical}</div>
                <span className="text-xs text-text-secondary">치명</span>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-orange-400">{selectedScan.high}</div>
                <span className="text-xs text-text-secondary">높음</span>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-blue-400">{selectedScan.medium}</div>
                <span className="text-xs text-text-secondary">보통</span>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-green-400">{selectedScan.low}</div>
                <span className="text-xs text-text-secondary">낮음</span>
              </div>
            </div>
            <div className="flex gap-3 justify-center flex-wrap items-center">
              <Button variant="outline" onClick={resetScan}>🔄 새 진단 시작</Button>
            </div>
            {checkItemResults && checkItemResults.length > 0 && (
              <div className="mt-3 text-xs text-green-400 bg-green-900/20 border border-green-900/50 rounded-lg p-3">
                ✅ {checkItemResults.filter(r => r.result === '양호').length}개 항목 양호, {checkItemResults.filter(r => r.result === '취약').length}개 항목 취약 —
                <Link href="/reports" className="text-brand-accent hover:underline ml-1">통합 보고서 확인</Link>
              </div>
            )}
            {reportGenerated && (
              <div className="mt-3 text-xs text-green-400 bg-green-900/20 border border-green-900/50 rounded-lg p-3">
                ✅ 보고서가 생성되었습니다. <Link href="/reports" className="text-brand-accent hover:underline">보고서 페이지에서 확인하세요.</Link>
              </div>
            )}
          </Card>

          {/* 점검 항목별 결과 테이블 */}
          {checkItemResults && checkItemResults.length > 0 && (
            <Card>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
                  <span>📋 점검 항목별 결과</span>
                  <span className="text-[10px] bg-slate-700 text-text-secondary px-2 py-0.5 rounded-full">
                    {checkItemResults.length}개 항목
                  </span>
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-800/60 text-text-secondary">
                      <th className="px-3 py-2 text-left">카테고리</th>
                      <th className="px-3 py-2 text-left">점검 항목</th>
                      <th className="px-3 py-2 text-center">중요도</th>
                      <th className="px-3 py-2 text-center">결과</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {checkItemResults.slice(0, 15).map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-700/30">
                        <td className="px-3 py-2 text-[10px] text-slate-400">{item.category}</td>
                        <td className="px-3 py-2 font-medium text-text-primary">{item.checkName}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                            item.severity === 'critical' || item.severity === 'high' ? 'bg-red-900/30 text-red-300' :
                            item.severity === 'medium' ? 'bg-amber-900/30 text-amber-300' : 'bg-blue-900/30 text-blue-300'
                          }`}>
                            {item.severity === 'critical' || item.severity === 'high' ? '상' : item.severity === 'medium' ? '중' : '하'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                            item.result === '양호' ? 'bg-green-900/30 text-green-400' :
                            item.result === '취약' ? 'bg-red-900/30 text-red-400' :
                            'bg-slate-700/50 text-slate-400'
                          }`}>
                            {item.result}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {checkItemResults.length > 15 && (
                  <div className="text-center py-2 text-[10px] text-text-secondary">
                    ... 외 {checkItemResults.length - 15}개 항목
                  </div>
                )}
              </div>
            </Card>
          )}

          {selectedScan.findings && (selectedScan.findings as Array<Record<string, unknown>>).length > 0 && (
            <Card>
              <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
                <span>발견된 취약점</span>
                <span className="text-[10px] bg-slate-700 text-text-secondary px-2 py-0.5 rounded-full">
                  {(selectedScan.findings as Array<Record<string, unknown>>).length}건
                </span>
              </h3>
              <div className="space-y-2">
                {(selectedScan.findings as Array<{
                  title?: string;
                  description?: string;
                  severity?: string;
                  recommendation?: string;
                  evidence?: string;
                }>).map((finding, idx) => {
                  const severityColor = finding.severity === 'critical' ? 'text-red-400 bg-red-900/30 border-red-900/50'
                    : finding.severity === 'high' ? 'text-orange-400 bg-orange-900/30 border-orange-900/50'
                    : finding.severity === 'medium' ? 'text-yellow-400 bg-yellow-900/30 border-yellow-900/50'
                    : 'text-green-400 bg-green-900/30 border-green-900/50';
                  const evidenceId = `evidence-${idx}`;
                  return (
                    <div key={idx} className={`border rounded-lg p-3 ${severityColor}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold uppercase">{finding.severity}</span>
                            <span className="text-xs font-bold">{finding.title || '미분류 취약점'}</span>
                          </div>
                          {finding.description && (
                            <p className="text-xs text-text-secondary">{finding.description}</p>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            const el = document.getElementById(evidenceId);
                            if (el) el.classList.toggle('hidden');
                          }}
                          className="text-[10px] text-brand-accent hover:underline shrink-0"
                        >
                          근거 보기
                        </button>
                      </div>
                      <div id={evidenceId} className="hidden mt-3 bg-gray-950 rounded-lg p-3">
                        <div className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap">
                          {finding.evidence || finding.recommendation || '점검 결과 정보가 없습니다.'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* History - grouped by asset */}
      {step === 0 && history.length > 0 && (
        <Card>
          <h3 className="text-lg font-medium text-text-primary mb-4">진단 이력</h3>
          <p className="text-xs text-text-secondary mb-4">자산별 진단 이력을 확인하고 클릭하면 상세 결과를 볼 수 있습니다.</p>
          <div className="space-y-4">
            {(() => {
              // Group history by asset (using originalName as proxy for asset)
              const grouped: Record<string, typeof history> = {};
              history.forEach((scan) => {
                const key = scan.originalName || '알 수 없는 자산';
                if (!grouped[key]) grouped[key] = [];
                grouped[key].push(scan);
              });
              return Object.entries(grouped).map(([assetName, scans]) => {
                // Sort by date descending (latest first)
                scans.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                return (
                  <div key={assetName} className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                      <span>🖥️</span>
                      <span>{assetName}</span>
                      <span className="text-slate-500 ml-2">({scans.length}건)</span>
                    </div>
                    <div className="space-y-2 ml-6 border-l border-slate-700/50 pl-3">
                      {scans.map((scan) => (
                        <div
                          key={scan.id}
                          className="flex items-center p-3 border border-slate-700/50 rounded-lg hover:border-brand-accent/50 hover:bg-slate-800/50 transition cursor-pointer"
                          onClick={() => window.location.href = `/scan/results?scanId=${scan.id}`}
                        >
                          <span className="text-xl mr-3">📊</span>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm text-text-primary truncate">{scan.originalName || '파일명 없음'}</p>
                            <p className="text-xs text-text-secondary">
                              {new Date(scan.createdAt).toLocaleDateString('ko-KR', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                          {scan.score !== null && <span className="text-sm font-bold text-brand-primary mr-3">{scan.score}점</span>}
                          <Badge variant={scan.status === 'analyzed' ? 'low' : 'medium'}>
                            {scan.status === 'analyzed' ? '분석완료' : '대기중'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </Card>
      )}

      {/* Empty state - no scan history */}
      {step === 0 && history.length === 0 && (
        <Card className="text-center py-12">
          <div className="text-4xl mb-3">📋</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">진단 내역이 없습니다</h3>
          <p className="text-sm text-text-secondary mb-4">자산을 선택하고 진단을 실행하면 결과가 여기에 표시됩니다.</p>
        </Card>
      )}
      <PaywallModal
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        feature="취약점 스캔"
        title="진단 횟수 제한"
        description="Free 플랜은 진단 1회까지 가능합니다. Pro 플랜으로 업그레이드하여 무제한 진단을 이용하세요."
      />
    </div>
  );
}
