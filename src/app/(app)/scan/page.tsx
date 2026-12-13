'use client';
import { useState, useEffect, useRef } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from '@/lib/router-link';
import PaywallModal from '@/components/plan/PaywallModal';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/ui/PageHeader';
import { StepProgress } from '@/components/ui/StepProgress';
import { ScanWorkspacePanel } from '@/components/security/ScanWorkspacePanel';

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
// ============================================================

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
  
  // (legacy async diagnose polling state removed)
   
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
  
  useEffect(() => {
    loadAssets();
    loadHistory();
  }, []);

  // 분석 진행 표시(시각적 효과) - 실제 완료는 업로드 응답으로 처리
  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      setProgress((p) => (p >= 85 ? 85 : p + 4));
    }, 300);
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
      }).then(res => res.json()).then((data: { success?: boolean; items?: Array<{ items: Array<Record<string, unknown>> }> }) => {
        if (data.success && data.items && data.items.length > 0) {
          const allItems = data.items.flatMap((cat) => cat.items);
          const results = allItems.map((item) => ({
            code: String(item.order ?? ''),
            category: String(item.category ?? ''),
            checkName: String(item.checkName ?? ''),
            severity: String(item.severity ?? ''),
            result: item.result === 'PASS' ? '양호' : item.result === 'FAIL' ? '취약' : 'N/A',
            score: item.result === 'PASS' ? 1 : 0,
            maxScore: 1,
          }));
          setCheckItemResults(results);
        }
      }).catch(() => {});
    }
    // selectedScan/selectedAsset objects are intentionally tracked by id/step transitions in this flow
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, selectedScan?.id]);

  // ============================================================
  // 자산 선택 시 스크립트 메타데이터 자동 로드
  // 사용자가 진단할 자산을 선택하면 해당 자산 유형의 스크립트 정보를
  // DB(ScanScript)에서 조회하여 화면에 표시합니다.
  // ============================================================
  useEffect(() => {
    if (selectedAsset) {
      void loadScriptMeta(selectedAsset.type);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // 진단 파일 업로드 및 분석 (동기 처리 - 안정적인 전체 파이프라인)
  const startScanUpload = async (file: File) => {
    if (!selectedAsset) return;

    setUploading(true);
    setUploadProgress(10);
    setUploadProgressText('파일 업로드 준비 중...');

    try {
      const form = new FormData();
      form.append('file', file);
      form.append('assetId', selectedAsset.id);

      setUploadProgress(30);
      setUploadProgressText('진단 결과 업로드 중...');
      setStep(3);
      setAnalyzing(true);
      setProgress(15);

      const res = await fetch('/api/scan', {
        method: 'POST',
        body: form,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 409 && data.existingUploadId) {
          toast.error(data.message || '이미 업로드된 파일입니다.');
          setStep(2);
        } else {
          toast.error(data.message || '진단 업로드/분석에 실패했습니다.');
          setStep(2);
        }
        return;
      }

      setProgress(90);
      setUploadProgress(100);
      setUploadProgressText('분석 완료');

      const scan = data.scan;
      if (scan) {
        setSelectedScan({
          id: scan.id,
          fileName: scan.fileName,
          originalName: scan.originalName,
          status: scan.status,
          score: scan.score,
          critical: scan.critical ?? 0,
          high: scan.high ?? 0,
          medium: scan.medium ?? 0,
          low: scan.low ?? 0,
          findings: scan.findings ?? [],
          createdAt: scan.createdAt,
        });
        toast.success('진단 및 AI 분석이 완료되었습니다.');
        setReportGenerated(false);
        setCheckItemResults(null);
        setStep(4);
        await loadHistory();
      } else {
        toast.error('분석 결과를 불러오지 못했습니다.');
        setStep(2);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '서버 오류가 발생했습니다.');
      setStep(2);
    } finally {
      setUploading(false);
      setAnalyzing(false);
      setProgress(0);
      setUploadProgress(0);
      setUploadProgressText('');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json') && !file.name.endsWith('.txt')) {
      toast.error('JSON 또는 TXT 파일만 업로드 가능합니다.');
      return;
    }

    await startScanUpload(file);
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

  // 보고서 생성은 결과/보고서 페이지에서 진행 (scan 결과 화면에서는 안내 링크 제공)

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
    <div className="space-y-6">
      <PageHeader
        eyebrow="SERVER DIAGNOSIS"
        title="취약점 진단"
        description="자산을 선택하고 진단 스크립트를 실행해 결과를 업로드하면, AI가 취약점을 분석하고 심각도를 산정합니다."
        actions={
          step > 0 ? (
            <Button variant="outline" size="sm" onClick={resetScan}>
              처음으로
            </Button>
          ) : undefined
        }
      />

      <ScanWorkspacePanel />

      {/* Step indicator */}
      <div className="border border-[#e2e8f0] bg-white px-4 py-4 sm:px-6">
        <StepProgress steps={STEPS} current={step} />
      </div>

      {/* Step 0: Asset selection */}
      {step === 0 && (
        <Card>
          <h3 className="mb-2 break-keep text-[14px] font-medium text-[#3a3a3a]">진단 대상 자산 선택</h3>
          <p className="mb-4 break-keep text-[12px] leading-relaxed text-[#737373]">서버, 네트워크, 웹/WAS, 데이터베이스, 클라우드, 엔드포인트 자산을 선택해 유형별 진단을 진행하세요.</p>
          {assets.length > 0 ? (
            <div className="grid gap-2">
              {assets.map((a) => (
                <button
                  key={a.id}
                  onClick={() => startDiagnosis(a)}
                  className="flex w-full items-center justify-between gap-3 border border-[#e2e8f0] p-4 text-left transition-colors duration-300 hover:border-[#10b981]/50 hover:bg-[#fafafa]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-xl">{ASSET_TYPE_ICONS[a.type] || '🖥️'}</span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[12px] font-medium text-[#3a3a3a]">{a.name}</span>
                        <span className="border border-[#d9dde3] px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.06em] text-[#737373]">
                          {ASSET_TYPE_LABELS[a.type] || a.type}
                        </span>
                      </div>
                      <p className="truncate font-mono text-[12px] text-[#888888]">{a.os || 'OS/플랫폼 미등록'} · {a.address || '주소 미등록'}</p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[12px] uppercase tracking-[0.08em] text-[#7d7d7d]">진단 시작 →</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <p className="mb-4 break-keep text-[12px] text-[#7d7d7d]">등록된 진단 대상 자산이 없습니다. 자산을 먼저 등록한 뒤 진단을 진행하세요.</p>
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
          <h3 className="mb-2 break-keep text-[14px] font-medium text-[#3a3a3a]">스크립트 다운로드</h3>
          <p className="mb-4 break-keep text-[12px] leading-relaxed text-[#737373]">
            자산 <strong className="font-medium text-[#4a4a4a]">{selectedAsset.name}</strong> ({selectedAsset.address})용 진단 스크립트를 다운로드하여 서버에서 실행하세요.
          </p>
          {/* 동적 스크립트 정보 표시 */}
          <div className="mb-4 space-y-3 border border-[#e2e8f0] p-4">
            <div className="flex justify-between gap-3 font-mono text-[12px] uppercase tracking-[0.06em]">
              <span className="text-[#888888]">자산 유형:</span>
              <span className="text-[#555555]">{ASSET_TYPE_LABELS[selectedAsset.type] || selectedAsset.type}</span>
            </div>
            {scriptInfoCache[selectedAsset.type] ? (
              <>
                <div className="flex justify-between gap-3 font-mono text-[12px] uppercase tracking-[0.06em]">
                  <span className="text-[#888888]">지정 파일:</span>
                  <span className="truncate text-[#555555]">{scriptInfoCache[selectedAsset.type].fileName}</span>
                </div>
                {scriptInfoCache[selectedAsset.type].itemCount !== undefined && (
                  <div className="flex justify-between gap-3 font-mono text-[12px] uppercase tracking-[0.06em]">
                    <span className="text-[#888888]">점검 항목:</span>
                    <span className="text-[#555555]">{scriptInfoCache[selectedAsset.type].itemCount}개</span>
                  </div>
                )}
                <div className="flex justify-between gap-3 font-mono text-[12px] uppercase tracking-[0.06em]">
                  <span className="text-[#888888]">버전:</span>
                  <span className="text-[#555555]">{scriptInfoCache[selectedAsset.type].version}</span>
                </div>
                {scriptInfoCache[selectedAsset.type].updatedAt && (
                  <div className="flex justify-between gap-3 font-mono text-[12px] uppercase tracking-[0.06em]">
                    <span className="text-[#888888]">최종 업데이트:</span>
                    <span className="text-[#555555]">
                      {scriptInfoCache[selectedAsset.type].updatedAt}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="py-2 text-center font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888]">스크립트 정보를 불러오는 중...</div>
            )}
          </div>
          <div className="mb-4 flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => setShowDlOptions(!showDlOptions)}>
              스크립트 다운로드
            </Button>
            {showDlOptions && (
              <div className="mt-2 w-full space-y-3 border border-[#e2e8f0] bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">다운로드 옵션</span>
                  <button onClick={() => setShowDlOptions(false)} aria-label="닫기" className="text-[#888888] transition-colors hover:text-[#10b981]">✕</button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">리눅스 배포판</label>
                    <select
                      value={dlDistro}
                      onChange={(e) => setDlDistro(e.target.value as 'ubuntu' | 'centos' | 'rocky' | 'debian' | 'rhel' | 'generic')}
                      className="w-full border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] text-[#4a4a4a] focus:border-[#10b981] focus:outline-none"
                    >
                      <option value="ubuntu">Ubuntu (18.04/20.04/22.04/24.04)</option>
                      <option value="centos">CentOS (7/8/Stream)</option>
                      <option value="rocky">Rocky Linux (8/9)</option>
                      <option value="debian">Debian (10/11/12)</option>
                      <option value="rhel">RHEL (7/8/9)</option>
                      <option value="generic">범용 Linux (호환)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">스크립트 형식</label>
                    <div className="w-full border border-[#e2e8f0] px-3 py-2 text-[12px] text-[#666666]">
                      전체 진단 스크립트 (JSON + TXT)
                    </div>
                  </div>
                </div>
                <div className="border border-[#e2e8f0] p-3 font-mono text-[12px] text-[#888888]">
                  <p className="mb-1 uppercase tracking-[0.08em] text-[#6b6b6b]">출력 파일</p>
                  <p>· <span className="text-[#555555]">secuaudit_result.txt:</span> 진단 결과 보고서 (양호/취약 구분)</p>
                  <p className="mt-1">서버에서 실행 후 결과 파일을 대시보드에 업로드하세요.</p>
                </div>
                <div className="flex justify-end gap-2 border-t border-[#e2e8f0] pt-2">
                  <Button variant="outline" size="sm" onClick={() => setShowDlOptions(false)}>취소</Button>
                  <Button variant="primary" size="sm" onClick={() => handleDownloadScript(selectedAsset.type, { distro: dlDistro })}>
                    다운로드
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
          <h3 className="mb-2 break-keep text-[14px] font-medium text-[#3a3a3a]">진단 결과 파일 업로드</h3>
          <p className="mb-4 break-keep text-[12px] leading-relaxed text-[#737373]">
            스크립트 실행 후 생성된 결과 파일을 업로드하세요.
          </p>

          {/* Upload progress bar */}
          {uploading && uploadProgress > 0 && (
            <div className="mb-4 border border-[#e2e8f0] p-4">
              <div className="mb-1.5 flex justify-between font-mono text-[12px] text-[#7d7d7d]">
                <span className="flex items-center gap-1.5">
                  {uploadProgress < 100 ? (
                    <svg className="h-3 w-3 animate-spin text-[#737373]" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <svg className="h-3 w-3 text-emerald-600/80" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                  <span>{uploadProgressText}</span>
                </span>
                <span className={uploadProgress >= 100 ? 'text-emerald-600/80' : 'text-[#666666]'}>{uploadProgress}%</span>
              </div>
              <div className="h-1 w-full overflow-hidden bg-[#f0f0f0]">
                <div
                  className={`h-1 transition-all duration-500 ease-out ${
                    uploadProgress >= 100 ? 'bg-emerald-500/70' : 'bg-[#acacac]'
                  }`}
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div
            className={`cursor-pointer border border-dashed p-8 text-center transition-colors duration-300 ${
              uploading ? 'pointer-events-none border-[#d9dde3] opacity-60' : 'border-[#d9dde3] hover:border-[#10b981]/60'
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
            <div className="mb-3 flex justify-center text-[#929292]">
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <p className="mb-2 break-keep text-[12px] text-[#737373]">
              {uploading ? '파일 업로드 중...' : '클릭하거나 파일을 드래그하여 JSON/TXT 파일 선택'}
            </p>
            <p className="mb-3 break-keep font-mono text-[12px] text-[#929292]">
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
        <Card className="py-12 text-center">
          <div className="mx-auto mb-6 flex h-12 w-12 animate-spin items-center justify-center border border-[#d1d5db] border-t-white text-[#737373]">
            <span className="text-lg">···</span>
          </div>
          <h3 className="mb-2 break-keep text-[14px] font-medium text-[#3a3a3a]">{analysisMessage}</h3>
          <p className="mb-6 break-keep text-[12px] text-[#7d7d7d]">AI가 진단 결과를 분석하고 있습니다...</p>
          <div className="mx-auto max-w-md space-y-2">
            <div className="h-1 w-full overflow-hidden bg-[#f0f0f0]">
              <div className="h-1 bg-[#acacac] transition-all duration-100" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-right font-mono text-[12px] text-[#888888]">{progress}%</p>
          </div>
        </Card>
      )}

      {/* ============================================================
         Step 4: Results & Report (통합 결과 및 보고서)
         AI 분석 결과를 한 화면에 통합하여 표시
         ============================================================ */}
      {step === 4 && selectedScan && (
        <div className="space-y-4">
          <Card className="py-8 text-center">
            <div className="mx-auto mb-6 flex h-10 w-10 items-center justify-center border border-emerald-500/30 text-emerald-600/80">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="mb-2 break-keep text-[15px] font-medium text-[#3a3a3a]">AI 분석 완료</h3>
            <p className="mx-auto mb-4 max-w-md break-keep text-[12px] leading-relaxed text-[#7d7d7d]">
              자산 <strong className="font-medium text-[#555555]">{selectedAsset?.name}</strong>에 대한 AI 보안 진단이 완료되었습니다.
              아래에 모든 분석 결과와 통합 보고서가 표시됩니다.
            </p>
            <p className="mb-4 break-keep text-[12px] text-[#7d7d7d]">
              자산 <strong className="font-medium text-[#555555]">{selectedAsset?.name}</strong> 분석이 완료되었습니다.
            </p>
            {selectedScan.score !== null && (
              <div className="group relative mb-3 text-center">
                <div className="inline-flex cursor-help items-baseline">
                  <span className="text-[2.5rem] font-medium leading-none tracking-[-0.04em]" style={{ color: selectedScan.score >= 80 ? '#10B981' : selectedScan.score >= 60 ? '#F59E0B' : '#E5484D' }}
                    onClick={() => {
                      const el = document.getElementById('score-popover');
                      if (el) el.classList.toggle('hidden');
                    }}
                  >
                    {selectedScan.score}
                  </span>
                  <span className="ml-1 font-mono text-[12px] text-[#888888]">/ 100</span>
                  <span className="ml-2 cursor-pointer font-mono text-[12px] uppercase tracking-[0.08em] text-[#7d7d7d] hover:text-[#10b981]/60">산출근거</span>
                </div>
                <div id="score-popover" className="absolute left-1/2 z-50 mt-2 hidden w-72 -translate-x-1/2 border border-[#e2e8f0] bg-white p-4 text-left">
                  <div className="mb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#737373]">보안 점수 산출식</div>
                  <div className="space-y-1 text-[12px] text-[#7d7d7d]">
                    <p>점수 = (취득점수 합계 ÷ N/A 제외 총 가중점수) × 100</p>
                    <div className="my-2 border-t border-[#e2e8f0]" />
                    <p>항목별 점수 = 중요도 가중치 × 진단 결과</p>
                    <ul className="list-inside list-disc text-[12px]">
                      <li>중요도 상(3): 치명/높음 취약점</li>
                      <li>중요도 중(2): 보통 취약점</li>
                      <li>중요도 하(1): 낮음 취약점</li>
                      <li>N/A 항목: 분모/분자 모두 제외</li>
                    </ul>
                    <div className="my-2 border-t border-[#e2e8f0]" />
                    <p className="text-[12px] text-[#929292]">
                      양호: 가중치만큼 점수 취득<br />
                      취약: 0점<br />
                      N/A: 계산에서 제외
                    </p>
                  </div>
                </div>
              </div>
            )}
            <div className="mx-auto mb-4 grid max-w-md grid-cols-4 gap-4 border border-[#e2e8f0] p-4">
              <div className="text-center">
                <div className="text-[1.1rem] font-medium text-[#dc2626]">{selectedScan.critical}</div>
                <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">치명</span>
              </div>
              <div className="text-center">
                <div className="text-[1.1rem] font-medium text-amber-600/90">{selectedScan.high}</div>
                <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">높음</span>
              </div>
              <div className="text-center">
                <div className="text-[1.1rem] font-medium text-[#666666]">{selectedScan.medium}</div>
                <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">보통</span>
              </div>
              <div className="text-center">
                <div className="text-[1.1rem] font-medium text-emerald-600/90">{selectedScan.low}</div>
                <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">낮음</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button variant="outline" onClick={resetScan}>새 진단 시작</Button>
            </div>
            {checkItemResults && checkItemResults.length > 0 && (
              <div className="mt-3 border border-emerald-500/25 p-3 text-[12px] text-emerald-600/80">
                {checkItemResults.filter(r => r.result === '양호').length}개 항목 양호, {checkItemResults.filter(r => r.result === '취약').length}개 항목 취약 —
                <Link href="/reports" className="ml-1 text-[#666666] underline-offset-2 hover:text-[#10b981] hover:underline">통합 보고서 확인</Link>
              </div>
            )}
            {reportGenerated && (
              <div className="mt-3 border border-emerald-500/25 p-3 text-[12px] text-emerald-600/80">
                보고서가 생성되었습니다. <Link href="/reports" className="text-[#666666] underline-offset-2 hover:text-[#10b981] hover:underline">보고서 페이지에서 확인하세요.</Link>
              </div>
            )}
          </Card>

          {/* 점검 항목별 결과 테이블 */}
          {checkItemResults && checkItemResults.length > 0 && (
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#6b6b6b]">
                  <span>점검 항목별 결과</span>
                  <span className="border border-[#d9dde3] px-2 py-0.5 text-[12px] text-[#888888]">
                    {checkItemResults.length}개 항목
                  </span>
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.08em] text-[#7d7d7d]">
                      <th className="px-3 py-2 text-left font-normal">카테고리</th>
                      <th className="px-3 py-2 text-left font-normal">점검 항목</th>
                      <th className="px-3 py-2 text-center font-normal">중요도</th>
                      <th className="px-3 py-2 text-center font-normal">결과</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f0f0]">
                    {checkItemResults.slice(0, 15).map((item, idx) => (
                      <tr key={idx} className="transition-colors hover:bg-[#fafafa]">
                        <td className="px-3 py-2 font-mono text-[12px] text-[#888888]">{item.category}</td>
                        <td className="px-3 py-2 text-[#555555]">{item.checkName}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`border px-1.5 py-0.5 font-mono text-[12px] uppercase ${
                            item.severity === 'critical' || item.severity === 'high' ? 'border-[#dc2626]/40 text-[#dc2626]' :
                            item.severity === 'medium' ? 'border-amber-500/30 text-amber-600/80' : 'border-[#d9dde3] text-[#737373]'
                          }`}>
                            {item.severity === 'critical' || item.severity === 'high' ? '상' : item.severity === 'medium' ? '중' : '하'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase ${
                            item.result === '양호' ? 'border-emerald-500/30 text-emerald-600/80' :
                            item.result === '취약' ? 'border-[#dc2626]/40 text-[#dc2626]' :
                            'border-[#d9dde3] text-[#888888]'
                          }`}>
                            {item.result}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {checkItemResults.length > 15 && (
                  <div className="py-2 text-center font-mono text-[12px] text-[#929292]">
                    ... 외 {checkItemResults.length - 15}개 항목
                  </div>
                )}
              </div>
            </Card>
          )}

          {selectedScan.findings && (selectedScan.findings as Array<Record<string, unknown>>).length > 0 && (
            <Card>
              <h3 className="mb-3 flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[#6b6b6b]">
                <span>발견된 취약점</span>
                <span className="border border-[#d9dde3] px-2 py-0.5 text-[12px] text-[#888888]">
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
                  const severityColor = finding.severity === 'critical' ? 'border-[#dc2626]/30'
                    : finding.severity === 'high' ? 'border-amber-500/30'
                    : finding.severity === 'medium' ? 'border-[#d1d5db]'
                    : 'border-emerald-500/30';
                  const severityText = finding.severity === 'critical' ? 'text-[#dc2626]'
                    : finding.severity === 'high' ? 'text-amber-600/90'
                    : finding.severity === 'medium' ? 'text-[#666666]'
                    : 'text-emerald-600/90';
                  const evidenceId = `evidence-${idx}`;
                  return (
                    <div key={idx} className={`border p-3 ${severityColor}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className={`font-mono text-[12px] uppercase tracking-[0.08em] ${severityText}`}>{finding.severity}</span>
                            <span className="break-keep text-[12px] font-medium text-[#4a4a4a]">{finding.title || '미분류 취약점'}</span>
                          </div>
                          {finding.description && (
                            <p className="break-keep text-[12px] leading-relaxed text-[#7d7d7d]">{finding.description}</p>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            const el = document.getElementById(evidenceId);
                            if (el) el.classList.toggle('hidden');
                          }}
                          className="shrink-0 font-mono text-[12px] uppercase tracking-[0.08em] text-[#7d7d7d] transition-colors hover:text-[#10b981]"
                        >
                          근거 보기
                        </button>
                      </div>
                      <div id={evidenceId} className="mt-3 hidden border border-[#e2e8f0] bg-black/30 p-3">
                        <div className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-[#7d7d7d]">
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
          <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.12em] text-[#6b6b6b]">진단 이력</h3>
          <p className="mb-4 break-keep text-[12px] text-[#888888]">자산별 진단 이력을 확인하고 클릭하면 상세 결과를 볼 수 있습니다.</p>
          <div className="space-y-4">
            {(() => {
              const grouped: Record<string, typeof history> = {};
              history.forEach((scan) => {
                const key = scan.originalName || '알 수 없는 자산';
                if (!grouped[key]) grouped[key] = [];
                grouped[key].push(scan);
              });
              return Object.entries(grouped).map(([assetName, scans]) => {
                scans.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                return (
                  <div key={assetName} className="space-y-2">
                    <div className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.08em] text-[#666666]">
                      <span className="break-keep">{assetName}</span>
                      <span className="ml-2 text-[#929292]">({scans.length}건)</span>
                    </div>
                    <div className="ml-2 space-y-2 border-l border-[#e2e8f0] pl-3">
                      {scans.map((scan) => (
                        <Link
                          key={scan.id}
                          href={`/scan/results?scanId=${scan.id}`}
                          className="flex items-center gap-3 border border-[#e2e8f0] p-3 transition-colors duration-300 hover:border-[#10b981]/50 hover:bg-[#fafafa]"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-medium text-[#4a4a4a]">{scan.fileName || scan.originalName || '파일명 없음'}</p>
                            <p className="font-mono text-[12px] text-[#929292]">
                              {new Date(scan.createdAt).toLocaleString('ko-KR')}
                            </p>
                          </div>
                          {scan.score !== null && <span className="mr-3 font-mono text-[12px] text-[#666666]">{scan.score}점</span>}
                          <Badge variant={scan.status === 'analyzed' ? 'low' : 'medium'}>
                            {scan.status === 'analyzed' ? '분석완료' : '대기중'}
                          </Badge>
                        </Link>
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
        <Card className="py-12 text-center">
          <h3 className="mb-2 break-keep text-[13px] font-medium text-[#555555]">진단 내역이 없습니다</h3>
          <p className="mb-4 break-keep text-[12px] text-[#888888]">자산을 선택하고 진단을 실행하면 결과가 여기에 표시됩니다.</p>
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
