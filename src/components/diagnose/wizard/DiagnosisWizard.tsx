'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Server, Download, Upload, Activity, CheckCircle
} from 'lucide-react';
import { SCRIPTS, ASSETS_DATA } from '@/data/mock-data';
import type {
  AssetType, AssetTag, UploadStatus, WizardStep,
  PastReport, DiagnosisResult, ScriptInfo
} from '@/types/diagnose';
import StepAssetSelection, { ASSET_TYPES } from '../StepAssetSelection';
import StepScriptDownload from '../StepScriptDownload';
import StepFileUpload from '../StepFileUpload';
import StepAnalysisProgress from '../StepAnalysisProgress';
import StepCompletion from '../StepCompletion';
import WebLogGuide from '../WebLogGuide';

const ASSET_TYPE_LABELS: Record<string, string> = {
  'SERVER_UNIX': 'UNIX 서버', 'SERVER_WINDOWS': 'Windows 서버',
  'WORKSTATION': 'PC/워크스테이션', 'NETWORK_DEVICE': '네트워크 장비',
  'SECURITY_DEVICE': '보안장비', 'CLOUD_AWS': 'AWS 클라우드',
  'CLOUD_AZURE': 'Azure 클라우드', 'CLOUD_GCP': 'GCP 클라우드',
};

const WIZARD_STEPS = [
  { id: 0, label: '자산 선택', Icon: Server },
  { id: 1, label: '스크립트 다운로드', Icon: Download },
  { id: 2, label: '결과 업로드', Icon: Upload },
  { id: 3, label: 'AI 분석', Icon: Activity },
  { id: 4, label: '완료', Icon: CheckCircle },
];

export default function DiagnosisWizard() {
  const router = useRouter();
  const { data: session } = useSession();

  const [wizardStep, setWizardStep] = useState<WizardStep>(0);
  const [selectedAssetType, setSelectedAssetType] = useState<AssetType>('SERVER_UNIX');
  const [selectedOsType, setSelectedOsType] = useState<string>('');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const [pastReports, setPastReports] = useState<PastReport[]>([]);
  const [loadingPast, setLoadingPast] = useState(true);
  const [reportsError, setReportsError] = useState(false);

  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isPremiumUser = userPlan === 'PREMIUM';

  const currentAssetType = ASSET_TYPES.find(a => a.value === selectedAssetType);
  const currentOsOptions = currentAssetType?.osOptions || [];
  const allowedExtensions = currentOsOptions.find(o => o.value === selectedOsType)?.extensions || ['.txt', '.log'];
  const scriptType: AssetTag = currentAssetType?.scriptType || 'linux';
  const script: ScriptInfo | null = (SCRIPTS[scriptType] as ScriptInfo) || null;

  useEffect(() => {
    if (!selectedOsType && currentOsOptions.length > 0) {
      setSelectedOsType(currentOsOptions[0].value);
    }
  }, [selectedAssetType]);

  useEffect(() => {
    const fetchPastReports = async () => {
      try {
        const res = await fetch('/api/reports');
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        if (data.reports && Array.isArray(data.reports)) {
          setPastReports(data.reports);
        }
      } catch (err) {
        setReportsError(true);
      } finally {
        setLoadingPast(false);
      }
    };
    fetchPastReports();
  }, []);

  const getAssetTypeLabel = (type: string) => ASSET_TYPE_LABELS[type] || type;

  const getOsTypeLabel = (type: string) => {
    const allOs = ASSET_TYPES.flatMap(a => a.osOptions);
    const os = allOs.find(o => o.value === type);
    return os?.label || type;
  };

  const handleAssetTypeChange = (assetType: AssetType) => {
    setSelectedAssetType(assetType);
    const asset = ASSET_TYPES.find(a => a.value === assetType);
    if (asset && asset.osOptions.length > 0) {
      setSelectedOsType(asset.osOptions[0].value);
    }
    setFile(null);
    setError('');
  };

  const handleAssetSelect = (assetId: string) => {
    setSelectedAssetId(assetId);
    const asset = ASSETS_DATA.find((a: any) => a.id === assetId);
    if (asset) {
      const typeMap: Record<string, AssetType> = {
        linux: 'SERVER_UNIX',
        windows: 'SERVER_WINDOWS',
        network: 'NETWORK_DEVICE',
      };
      setSelectedAssetType(typeMap[asset.type] || 'SERVER_UNIX');
    }
    setWizardStep(1);
  };

  const handleUpload = async () => {
    if (!file || !selectedOsType) return;
    setStatus('uploading');
    setProgress(10);
    setWizardStep(3);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('assetType', selectedAssetType);
    formData.append('osType', selectedOsType);
    formData.append('zeroDayEnabled', isPremiumUser ? 'true' : 'false');

    try {
      setStatus('parsing');
      setProgress(30);

      const res = await fetch('/api/diagnose', { method: 'POST', body: formData });
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.error || '파일 처리 중 오류가 발생했습니다.');
      }

      const data = await res.json();
      setStatus('analyzing');
      setProgress(60);

      if (data.reportId) setReportId(data.reportId);
      if (data.report) {
        setResult(data.report);
      } else if (data.analysisRequired) {
        const analysisRes = await fetch('/api/ai/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reportId: data.reportId }),
        });
        if (analysisRes.ok) {
          const analysisData = await analysisRes.json();
          setResult(analysisData.result);
        }
      } else {
        setResult(data.result);
      }

      setStatus('completed');
      setProgress(100);
      setWizardStep(4);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : '진단 중 오류가 발생했습니다.');
    }
  };

  const resetDiagnosis = () => {
    setFile(null);
    setStatus('idle');
    setProgress(0);
    setResult(null);
    setError('');
    setReportId(null);
    setWizardStep(0);
    setSelectedAssetId(null);
  };

  const downloadPdf = async (id?: string) => {
    const targetId = id || reportId || result?.metadata?.reportId;
    if (!targetId) return;
    setDownloadingPdf(true);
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
    } finally {
      setDownloadingPdf(false);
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

      {(status === 'idle' || status === 'completed' || status === 'error') && (
        <div className="flex items-center justify-between mb-6">
          {WIZARD_STEPS.map((step, index) => {
            const isCompleted = index < wizardStep;
            const isCurrent = index === wizardStep;
            const IconComponent = step.Icon;
            return (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center gap-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isCompleted ? 'bg-cyan-600 text-white' :
                    isCurrent ? 'bg-slate-800 border-2 border-cyan-500 text-cyan-400' :
                    'bg-slate-800 text-slate-500'
                  }`}>
                    {isCompleted ? <CheckCircle className="h-5 w-5" /> : <IconComponent className="h-5 w-5" />}
                  </div>
                  <span className={`text-xs ${isCurrent ? 'text-cyan-400 font-medium' : 'text-slate-500'}`}>
                    {step.label}
                  </span>
                </div>
                {index < WIZARD_STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-2 mb-3 ${isCompleted ? 'bg-cyan-600' : 'bg-slate-800'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {wizardStep === 0 && status === 'idle' && (
        <StepAssetSelection
          selectedAssetType={selectedAssetType}
          pastReports={pastReports}
          loadingPast={loadingPast}
          reportsError={reportsError}
          onAssetSelect={handleAssetSelect}
          onTypeSelect={(type) => {
            handleAssetTypeChange(type);
            setWizardStep(1);
          }}
          onDownloadPdf={(id) => {
            setWizardStep(0);
            downloadPdf(id);
          }}
        />
      )}

      {wizardStep === 1 && (
        <StepScriptDownload
          selectedAssetType={selectedAssetType}
          selectedOsType={selectedOsType}
          scriptType={scriptType}
          script={script}
          getAssetTypeLabel={getAssetTypeLabel}
          getOsTypeLabel={getOsTypeLabel}
          onNext={() => setWizardStep(2)}
        />
      )}

      {wizardStep === 2 && status === 'idle' && (
        <StepFileUpload
          selectedAssetType={selectedAssetType}
          selectedOsType={selectedOsType}
          file={file}
          dragActive={dragActive}
          error={error}
          allowedExtensions={allowedExtensions}
          outputFileName={script?.output || 'audit_result.json'}
          osOptions={currentOsOptions}
          assetTypeOptions={ASSET_TYPES}
          onAssetTypeChange={handleAssetTypeChange}
          onOsTypeChange={setSelectedOsType}
          onFileChange={setFile}
          onDragStateChange={setDragActive}
          onUpload={handleUpload}
        />
      )}

      {wizardStep === 3 && status !== 'idle' && status !== 'completed' && status !== 'error' && (
        <StepAnalysisProgress progress={progress} phaseMsg={phaseMsg} />
      )}

      {wizardStep === 4 && status === 'completed' && result && (
        <StepCompletion
          result={result}
          assetTypeLabel={getAssetTypeLabel(result.assetType || selectedAssetType)}
          osTypeLabel={getOsTypeLabel(result.osType || selectedOsType)}
          onNewDiagnosis={resetDiagnosis}
          onDownloadPdf={() => downloadPdf()}
          onViewReport={() => router.push('/diagnose/report')}
        />
      )}

      {error && status !== 'completed' && (
        <div className="rounded-lg bg-red-950/30 border border-red-900 p-4">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {selectedAssetType === 'WEB_LOG' && wizardStep < 2 && <WebLogGuide />}
    </div>
  );
}
