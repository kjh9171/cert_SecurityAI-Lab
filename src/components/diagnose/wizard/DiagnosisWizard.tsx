'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { CheckCircle } from 'lucide-react';
import { SCRIPTS } from '@/data/mock-data';
import type { AssetType, UploadStatus, WizardStep, DiagnosisResult, ScriptInfo } from '@/types/diagnose';
import StepAssetSelection from '../StepAssetSelection';
import StepScriptDownload from '../StepScriptDownload';
import StepFileUpload from '../StepFileUpload';
import StepAnalysisProgress from '../StepAnalysisProgress';
import StepCompletion from '../StepCompletion';

const STEPS = ['자산 선택', '스크립트 다운로드', '결과 업로드', 'AI 분석', '완료'];

interface Asset {
  id: string;
  name: string;
  type: string;
  os: string;
  ip: string;
  lastScan: string;
  score: number;
  status: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

const typeToAssetMap: Record<string, { assetType: AssetType; osType: string; scriptType: 'linux' | 'windows' | 'network' }> = {
  linux:   { assetType: 'SERVER_UNIX',     osType: 'RHEL',               scriptType: 'linux' },
  windows: { assetType: 'SERVER_WINDOWS',  osType: 'WINDOWS_SERVER_2019', scriptType: 'windows' },
  network: { assetType: 'NETWORK_DEVICE',  osType: 'CISCO_IOS',          scriptType: 'network' },
};

const ASSET_EXTENSIONS: Record<string, string[]> = {
  SERVER_UNIX: ['.txt', '.log', '.sh', '.result'],
  SERVER_WINDOWS: ['.txt', '.log', '.csv', '.result'],
  WORKSTATION: ['.txt', '.log', '.csv', '.result'],
  NETWORK_DEVICE: ['.txt', '.conf', '.cfg'],
  SECURITY_DEVICE: ['.txt', '.conf'],
  CLOUD_AWS: ['.json', '.tf', '.txt'],
  CLOUD_AZURE: ['.json', '.tf', '.txt'],
  CLOUD_GCP: ['.json', '.tf', '.txt'],
  WEB_LOG: ['.log', '.txt', '.gz'],
};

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

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const res = await fetch('/api/assets');
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch (err) {
      console.error('Failed to fetch assets:', err);
    } finally {
      setAssetsLoading(false);
    }
  };

  const mapped = selectedAsset ? typeToAssetMap[selectedAsset.type] || typeToAssetMap.linux : null;
  const scriptType = mapped?.scriptType || 'linux';
  const script = (SCRIPTS[scriptType] as ScriptInfo) || null;
  const allowedExtensions = ASSET_EXTENSIONS[mapped?.assetType || 'SERVER_UNIX'] || ['.txt', '.log'];

  const handleAssetSelect = (assetId: string) => {
    const asset = assets.find(a => a.id === assetId) || null;
    setSelectedAsset(asset);
    setStep(1);
  };

  const handleUpload = async (uploadedFile: File) => {
    if (!mapped) return;
    setStatus('uploading');
    setProgress(10);
    setStep(3);

    const formData = new FormData();
    formData.append('file', uploadedFile);
    formData.append('assetType', mapped.assetType);
    formData.append('osType', mapped.osType);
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
    setStatus('idle');
    setProgress(0);
    setResult(null);
    setError('');
    setReportId(null);
    setStep(0);
    setSelectedAsset(null);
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
    } catch (err) {
      console.error('PDF download failed:', err);
    }
  };

  const phaseMsg = (() => {
    if (progress < 20) return '파일 파싱 및 데이터 검증 중...';
    if (progress < 40) return `${script?.items || 647}개 항목 취약점 분류 중...`;
    if (progress < 60) return 'KISA 기술적 취약점 가이드 매핑 중...';
    if (progress < 80) return 'ISMS-P 통제항목 연계 분석 중...';
    return 'AI 분석 보고서 생성 중...';
  })();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">서버 진단</h1>
        <p className="mt-1 text-slate-400">자산 선택 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서</p>
      </div>

      {userPlan === 'FREE' && (
        <div className="rounded-lg bg-yellow-950/30 border border-yellow-900 p-4">
          <p className="text-sm text-yellow-400">
            무료 플랜은 월 1회 진단만 가능합니다. 무제한 진단을 원하시면 STANDARD 플랜으로 업그레이드하세요.
          </p>
        </div>
      )}

      {/* Progress Stepper */}
      {(status === 'idle' || status === 'completed' || status === 'error') && (
        <div className="flex items-center mb-6">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all ${
                    i < step
                      ? 'bg-cyan-600 text-white'
                      : i === step
                        ? 'bg-slate-800 border-2 border-cyan-500 text-cyan-400'
                        : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {i < step ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    <span>{i + 1}</span>
                  )}
                </div>
                <span className={`text-[10px] whitespace-nowrap ${i === step ? 'text-cyan-400 font-medium' : 'text-slate-500'}`}>
                  {s}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-px mx-1 mb-4 ${i < step ? 'bg-cyan-600' : 'bg-slate-800'}`} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Step 0: Asset Selection */}
      {step === 0 && status === 'idle' && (
        <StepAssetSelection
          assets={assets}
          loading={assetsLoading}
          onSelect={handleAssetSelect}
        />
      )}

      {/* Step 1: Script Download */}
      {step === 1 && selectedAsset && (
        <StepScriptDownload
          selectedAssetType={mapped?.assetType || 'SERVER_UNIX'}
          selectedOsType={mapped?.osType || ''}
          scriptType={scriptType}
          script={script}
          assetName={selectedAsset.name}
          onNext={() => setStep(2)}
        />
      )}

      {/* Step 2: File Upload */}
      {step === 2 && (
        <StepFileUpload
          outputFileName={script?.output || 'audit_result.json'}
          allowedExtensions={allowedExtensions}
          onUpload={handleUpload}
        />
      )}

      {/* Step 3: Analysis Progress */}
      {step === 3 && status !== 'idle' && status !== 'completed' && status !== 'error' && (
        <StepAnalysisProgress progress={progress} phaseMsg={phaseMsg} />
      )}

      {/* Step 4: Completion */}
      {step === 4 && status === 'completed' && result && selectedAsset && (
        <StepCompletion
          result={result}
          assetName={selectedAsset.name}
          totalChecks={script?.items}
          onNewDiagnosis={resetDiagnosis}
          onDownloadPdf={downloadPdf}
          onViewReport={() => router.push('/diagnose/report')}
        />
      )}

      {error && status !== 'completed' && (
        <div className="rounded-lg bg-red-950/30 border border-red-900 p-4">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}
    </div>
  );
}
