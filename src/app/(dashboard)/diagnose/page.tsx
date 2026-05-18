'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  Upload, FileText, Server, Monitor, Network, Shield, Cloud, Lock,
  Loader2, CheckCircle, AlertTriangle, XCircle, RefreshCw, Download,
  Cpu, Settings, FileCode, FileDown, Globe, ChevronRight,
  Copy, Terminal, BarChart2, List, Map as MapIcon, Activity
} from 'lucide-react';
import { ASSETS_DATA, SCRIPTS, scoreColor } from '@/data/mock-data';
import WebLogGuide from '@/components/diagnose/WebLogGuide';

// ─────────────────────────────────────────────
// 타입 정의
// ─────────────────────────────────────────────
type AssetType = 'SERVER_UNIX' | 'SERVER_WINDOWS' | 'WORKSTATION' | 'NETWORK_DEVICE' | 'SECURITY_DEVICE' | 'CLOUD_AWS' | 'CLOUD_AZURE' | 'CLOUD_GCP' | 'WEB_LOG';
type UploadStatus = 'idle' | 'uploading' | 'parsing' | 'analyzing' | 'completed' | 'error';
type WizardStep = 0 | 1 | 2 | 3 | 4;

interface OsOption {
  value: string;
  label: string;
  extensions: string[];
}

interface AssetTypeOption {
  value: AssetType;
  label: string;
  icon: React.ReactNode;
  description: string;
  osOptions: OsOption[];
  scriptType: 'linux' | 'windows' | 'network';
}

interface PastReport {
  id: string;
  title: string;
  status: string;
  riskLevel: string;
  score: number;
  createdAt: string;
}

interface DiagnosisResult {
  id?: string;
  assetType?: string;
  osType?: string;
  criticalCount?: number;
  highCount?: number;
  mediumCount?: number;
  lowCount?: number;
  zeroDayCount?: number;
  complianceScore?: number;
  findings?: Array<any>;
  metadata?: {
    reportId: string;
    generatedAt: string;
    scanDuration: string;
    assetType: string;
    osType: string;
    totalChecks: number;
    toolVersion: string;
    scanPolicy: string;
  };
  executiveSummary?: {
    totalVulns: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    complianceScore: number;
    riskLevel: string;
    trend?: string;
    topRisk?: string;
  };
  vulnerabilities?: Array<any>;
  zeroDayVulns?: Array<any>;
  recommendations?: Array<{
    priority: string;
    category: string;
    action: string;
    impact: string;
    affectedSystems?: string[];
    estimatedEffort?: string;
  }>;
}

// ─────────────────────────────────────────────
// 자산 유형 정의 (스크립트 타입 매핑 포함)
// ─────────────────────────────────────────────
const ASSET_TYPES: AssetTypeOption[] = [
  {
    value: 'SERVER_UNIX',
    label: 'UNIX 서버',
    icon: <Server className="h-5 w-5" />,
    description: 'Linux, AIX, HP-UX, Solaris 서버',
    osOptions: [
      { value: 'RHEL', label: 'RHEL (Red Hat Enterprise Linux)', extensions: ['.txt', '.log', '.sh', '.result'] },
      { value: 'UBUNTU', label: 'Ubuntu Server', extensions: ['.txt', '.log', '.sh', '.result'] },
      { value: 'CENTOS', label: 'CentOS', extensions: ['.txt', '.log', '.sh', '.result'] },
      { value: 'AIX', label: 'IBM AIX', extensions: ['.txt', '.log'] },
      { value: 'HP_UX', label: 'HP-UX', extensions: ['.txt', '.log'] },
      { value: 'SOLARIS', label: 'Oracle Solaris', extensions: ['.txt', '.log'] },
    ],
    scriptType: 'linux',
  },
  {
    value: 'SERVER_WINDOWS',
    label: 'Windows 서버',
    icon: <Server className="h-5 w-5" />,
    description: 'Windows Server 2016/2019/2022',
    osOptions: [
      { value: 'WINDOWS_SERVER_2016', label: 'Windows Server 2016', extensions: ['.txt', '.log', '.csv'] },
      { value: 'WINDOWS_SERVER_2019', label: 'Windows Server 2019', extensions: ['.txt', '.log', '.csv'] },
      { value: 'WINDOWS_SERVER_2022', label: 'Windows Server 2022', extensions: ['.txt', '.log', '.csv'] },
    ],
    scriptType: 'windows',
  },
  {
    value: 'WORKSTATION',
    label: 'PC/워크스테이션',
    icon: <Monitor className="h-5 w-5" />,
    description: 'Windows 10/11 기업용 PC',
    osOptions: [
      { value: 'WINDOWS_10', label: 'Windows 10', extensions: ['.txt', '.log', '.csv'] },
      { value: 'WINDOWS_11', label: 'Windows 11', extensions: ['.txt', '.log', '.csv'] },
    ],
    scriptType: 'windows',
  },
  {
    value: 'NETWORK_DEVICE',
    label: '네트워크 장비',
    icon: <Network className="h-5 w-5" />,
    description: '스위치, 라우터, 방화벽 설정',
    osOptions: [
      { value: 'CISCO_IOS', label: 'Cisco IOS/IOS-XE', extensions: ['.txt', '.conf', '.cfg'] },
      { value: 'HUAWEI_VRP', label: 'Huawei VRP', extensions: ['.txt', '.conf'] },
      { value: 'JUNIPER_JUNOS', label: 'Juniper Junos', extensions: ['.txt', '.conf'] },
    ],
    scriptType: 'network',
  },
  {
    value: 'SECURITY_DEVICE',
    label: '보안장비',
    icon: <Shield className="h-5 w-5" />,
    description: 'IPS, IDS, WAF, 방화벽',
    osOptions: [
      { value: 'FORTIGATE', label: 'Fortinet FortiGate', extensions: ['.txt', '.conf'] },
      { value: 'PALO_ALTO', label: 'Palo Alto Networks', extensions: ['.txt', '.conf'] },
      { value: 'CISCO_ASA', label: 'Cisco ASA', extensions: ['.txt', '.conf'] },
    ],
    scriptType: 'network',
  },
  {
    value: 'CLOUD_AWS',
    label: 'AWS 클라우드',
    icon: <Cloud className="h-5 w-5" />,
    description: 'EC2, S3, RDS, IAM 보안 설정',
    osOptions: [
      { value: 'AWS_CLOUD', label: 'AWS 공통', extensions: ['.json', '.tf', '.txt'] },
    ],
    scriptType: 'linux',
  },
  {
    value: 'CLOUD_AZURE',
    label: 'Azure 클라우드',
    icon: <Cloud className="h-5 w-5" />,
    description: 'VM, Storage, SQL 보안 설정',
    osOptions: [
      { value: 'AZURE_CLOUD', label: 'Azure 공통', extensions: ['.json', '.tf', '.txt'] },
    ],
    scriptType: 'windows',
  },
  {
    value: 'CLOUD_GCP',
    label: 'GCP 클라우드',
    icon: <Cloud className="h-5 w-5" />,
    description: 'Compute, Storage, SQL 보안 설정',
    osOptions: [
      { value: 'GCP_CLOUD', label: 'GCP 공통', extensions: ['.json', '.tf', '.txt'] },
    ],
    scriptType: 'linux',
  },
  {
    value: 'WEB_LOG',
    label: '웹 로그 분석',
    icon: <FileCode className="h-5 w-5" />,
    description: 'Nginx, Apache 액세스 로그 분석',
    osOptions: [
      { value: 'NGINX', label: 'Nginx Access Log', extensions: ['.log', '.txt', '.gz'] },
      { value: 'APACHE', label: 'Apache Access Log', extensions: ['.log', '.txt', '.gz'] },
    ],
    scriptType: 'linux',
  },
];

// ─────────────────────────────────────────────
// 메인 진단 페이지 (5단계 위저드 통합)
// ─────────────────────────────────────────────
export default function DiagnosePage() {
  const router = useRouter();
  const { data: session } = useSession();

  // 위저드 상태
  const [wizardStep, setWizardStep] = useState<WizardStep>(0);
  const [selectedAssetType, setSelectedAssetType] = useState<AssetType>('SERVER_UNIX');
  const [selectedOsType, setSelectedOsType] = useState<string>('');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  // 파일 업로드 상태
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  // 분석 결과
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // 과거 리포트
  const [pastReports, setPastReports] = useState<PastReport[]>([]);
  const [loadingPast, setLoadingPast] = useState(true);
  const [selectedPastReport, setSelectedPastReport] = useState<any>(null);
  const [loadingPastDetail, setLoadingPastDetail] = useState(false);
  const [reportsError, setReportsError] = useState(false);

  // 제로데이
  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isPremiumUser = userPlan === 'PREMIUM';
  const [zeroDayEnabled, setZeroDayEnabled] = useState(isPremiumUser);

  // 스크립트 다운로드 시 복사 상태
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  // ── 초기 데이터 로딩 ──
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
        console.error('Failed to fetch past reports:', err);
        setReportsError(true);
      } finally {
        setLoadingPast(false);
      }
    };
    fetchPastReports();
  }, []);

  // ── 파생 상태 ──
  const currentAssetType = ASSET_TYPES.find(a => a.value === selectedAssetType);
  const currentOsOptions = currentAssetType?.osOptions || [];
  const allowedExtensions = currentOsOptions.find(o => o.value === selectedOsType)?.extensions || ['.txt', '.log'];
  const scriptType = currentAssetType?.scriptType || 'linux';
  const script = SCRIPTS[scriptType as keyof typeof SCRIPTS];

  if (!selectedOsType && currentOsOptions.length > 0) {
    setSelectedOsType(currentOsOptions[0].value);
  }

  // ── 핸들러 ──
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
    const asset = ASSETS_DATA.find(a => a.id === assetId);
    if (asset) {
      // 자산 유형에 맞는 assetType 매핑
      const typeMap: Record<string, AssetType> = {
        linux: 'SERVER_UNIX',
        windows: 'SERVER_WINDOWS',
        network: 'NETWORK_DEVICE',
      };
      setSelectedAssetType(typeMap[asset.type] || 'SERVER_UNIX');
    }
    setWizardStep(1);
  };

  const handleDownloadScript = () => {
    if (!script) return;
    const blob = new Blob([`#!/bin/bash\n# ${script.file}\n# Version: ${script.version}\n# CERT Security Lab - SecuAudit 2.0`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = script.file;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyCmd = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(id);
    setTimeout(() => setCopiedCmd(null), 1500);
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setError('');
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      const uploadedFile = files[0];
      const extension = '.' + uploadedFile.name.split('.').pop()?.toLowerCase();
      if (!allowedExtensions.includes(extension)) {
        setError(`허용 확장자: ${allowedExtensions.join(', ')}`);
        return;
      }
      if (uploadedFile.size > 20 * 1024 * 1024) {
        setError('최대 20MB까지 업로드 가능합니다.');
        return;
      }
      setFile(uploadedFile);
    }
  }, [allowedExtensions]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    if (e.target.files && e.target.files[0]) {
      const uploadedFile = e.target.files[0];
      if (uploadedFile.size > 20 * 1024 * 1024) {
        setError('최대 20MB까지 업로드 가능합니다.');
        return;
      }
      setFile(uploadedFile);
    }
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
    formData.append('zeroDayEnabled', isPremiumUser ? zeroDayEnabled.toString() : 'false');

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

  const getAssetTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      'SERVER_UNIX': 'UNIX 서버', 'SERVER_WINDOWS': 'Windows 서버',
      'WORKSTATION': 'PC/워크스테이션', 'NETWORK_DEVICE': '네트워크 장비',
      'SECURITY_DEVICE': '보안장비', 'CLOUD_AWS': 'AWS 클라우드',
      'CLOUD_AZURE': 'Azure 클라우드', 'CLOUD_GCP': 'GCP 클라우드',
    };
    return labels[type] || type;
  };

  const getOsTypeLabel = (type: string) => {
    const allOs = ASSET_TYPES.flatMap(a => a.osOptions);
    const os = allOs.find(o => o.value === type);
    return os?.label || type;
  };

  // ── 위저드 단계 레이블 ──
  const WIZARD_STEPS = [
    { id: 0, label: '자산 선택', Icon: Server },
    { id: 1, label: '스크립트 다운로드', Icon: Download },
    { id: 2, label: '결과 업로드', Icon: Upload },
    { id: 3, label: 'AI 분석', Icon: Activity },
    { id: 4, label: '완료', Icon: CheckCircle },
  ];

  // ── 분석 진행 메시지 ──
  const phaseMsg = (() => {
    if (progress < 20) return '파일 파싱 및 데이터 검증 중...';
    if (progress < 40) return `${script?.items || 647}개 항목 취약점 분류 중...`;
    if (progress < 60) return 'KISA 기술적 취약점 가이드 매핑 중...';
    if (progress < 80) return 'ISMS-P 통제항목 연계 분석 중...';
    return 'AI 분석 보고서 생성 중...';
  })();

  // ─────────────────────────────────────────────
  // 렌더링
  // ─────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div>
        <h1 className="text-2xl font-bold text-white">서버 진단</h1>
        <p className="mt-1 text-slate-400">자산 선택 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서</p>
      </div>

      {/* 무료 플랜 안내 */}
      {userPlan === 'FREE' && (
        <div className="rounded-lg bg-yellow-950/30 border border-yellow-900 p-4">
          <p className="text-sm text-yellow-400">
            무료 플랜은 월 1회 진단만 가능합니다. 무제한 진단을 원하시면 STANDARD 플랜으로 업그레이드하세요.
          </p>
        </div>
      )}

      {/* 5단계 위저드 진행 표시 */}
      {status === 'idle' || status === 'completed' || status === 'error' ? (
        <div className="flex items-center justify-between mb-6">
          {WIZARD_STEPS.map((step, index) => {
            const isCompleted = index < wizardStep;
            const isCurrent = index === wizardStep;
            const IconComponent = step.Icon;
            return (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center gap-2">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                      isCompleted ? 'bg-cyan-600 text-white' :
                      isCurrent ? 'bg-slate-800 border-2 border-cyan-500 text-cyan-400' :
                      'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <CheckCircle className="h-5 w-5" /> : <IconComponent className="h-5 w-5" />}
                  </div>
                  <span className={`text-xs ${isCurrent ? 'text-cyan-400 font-medium' : 'text-slate-500'}`}>
                    {step.label}
                  </span>
                </div>
                {index < WIZARD_STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 mb-3 ${isCompleted ? 'bg-cyan-600' : 'bg-slate-800'}`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      ) : null}

      {/* 과거 진단 결과 */}
      {wizardStep === 0 && status === 'idle' && (
        loadingPast ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="text-center py-8 text-slate-500">진단 내역을 불러오는 중...</div>
          </div>
        ) : pastReports.length > 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-cyan-400" /> 이전 진단 결과
            </h2>
            <div className="space-y-3">
              {pastReports.map((report) => (
                <div key={report.id} className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/30 p-4 hover:border-cyan-700 transition-colors">
                  <div className="flex items-center gap-4 flex-1 text-left">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      report.riskLevel === 'CRITICAL' || report.riskLevel === 'HIGH' ? 'bg-red-900/30' : 'bg-green-900/30'
                    }`}>
                      {report.riskLevel === 'CRITICAL' || report.riskLevel === 'HIGH' ? (
                        <AlertTriangle className="h-5 w-5 text-red-400" />
                      ) : (
                        <CheckCircle className="h-5 w-5 text-green-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-white">{report.title}</p>
                      <p className="text-sm text-slate-500">
                        {new Date(report.createdAt).toLocaleDateString('ko-KR')} · 점수: {report.score}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => downloadPdf(report.id)}
                    disabled={downloadingPdf}
                    className="flex items-center gap-2 rounded-lg border border-slate-600 hover:border-cyan-500 px-3 py-2 text-sm text-slate-300 hover:text-white transition-colors"
                  >
                    <Download className="h-4 w-4" /> PDF
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-cyan-400" /> 이전 진단 결과
            </h2>
            <div className="text-center py-8 text-slate-500">
              {reportsError ? '진단 내역 로드 실패' : '진단 내역이 없습니다'}
            </div>
          </div>
        )
      )}

      {/* ═══════════════════════════════════════ */}
      {/* 단계 0: 자산 선택 */}
      {/* ═══════════════════════════════════════ */}
      {wizardStep === 0 && status === 'idle' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">진단 대상 자산 선택</h2>
          <p className="text-sm text-slate-400 mb-6">
            진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.
          </p>

          {/* 등록된 자산 목록 */}
          <div className="space-y-3 mb-6">
            {ASSETS_DATA.map((a) => {
              const typeStyle = {
                linux:   { bg: 'bg-emerald-900/30', color: 'text-emerald-400', label: 'Linux' },
                windows: { bg: 'bg-blue-900/30', color: 'text-blue-400', label: 'Windows' },
                network: { bg: 'bg-amber-900/30', color: 'text-amber-400', label: 'Network' },
              }[a.type];
              return (
                <button
                  key={a.id}
                  onClick={() => handleAssetSelect(a.id)}
                  className="w-full flex items-center gap-4 p-4 rounded-lg border border-slate-700 bg-slate-800/30 hover:border-cyan-700 transition-colors text-left"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${typeStyle.bg}`}>
                    <Server className={`h-5 w-5 ${typeStyle.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-white">{a.name}</p>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${typeStyle.bg} ${typeStyle.color}`}>
                        {typeStyle.label}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500">{a.os} · {a.ip}</p>
                  </div>
                  {a.status === 'done' ? (
                    <div className="text-right">
                      <span className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-400">
                        최근: {new Date(a.lastScan!).toLocaleDateString('ko-KR')}
                      </span>
                      <p className="text-sm font-medium mt-1" style={{ color: scoreColor(a.score) }}>{a.score}점</p>
                    </div>
                  ) : (
                    <span className="text-xs px-2 py-1 rounded bg-red-900/50 text-red-400">미진단</span>
                  )}
                  <ChevronRight className="h-5 w-5 text-slate-500" />
                </button>
              );
            })}
          </div>

          {/* 또는 자산 유형 직접 선택 */}
          <div className="border-t border-slate-800 pt-6">
            <h3 className="text-sm font-medium text-slate-400 mb-4">또는 자산 유형을 직접 선택하세요</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {ASSET_TYPES.map((asset) => (
                <button
                  key={asset.value}
                  onClick={() => {
                    handleAssetTypeChange(asset.value);
                    setWizardStep(1);
                  }}
                  className={`flex flex-col items-center p-4 rounded-lg border transition-all ${
                    selectedAssetType === asset.value
                      ? 'border-cyan-500 bg-cyan-950/30 text-cyan-400'
                      : 'border-slate-700 bg-slate-800/30 text-slate-400 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  <div className="mb-2">{asset.icon}</div>
                  <span className="font-medium text-sm">{asset.label}</span>
                  <span className="text-xs text-slate-500 mt-1 text-center line-clamp-1">{asset.description}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════ */}
      {/* 단계 1: 스크립트 다운로드 */}
      {/* ═══════════════════════════════════════ */}
      {wizardStep === 1 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-white mb-1">
                스크립트 다운로드 — {getAssetTypeLabel(selectedAssetType)}
              </h2>
              <p className="text-sm text-slate-400">
                {getOsTypeLabel(selectedOsType)}용 진단 스크립트 · {script?.items || 0}개 항목
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 rounded text-xs font-medium bg-cyan-900/30 text-cyan-400">
                v{script?.version}
              </span>
              <span className="text-xs text-slate-500">{script?.lastUpdated}</span>
            </div>
          </div>

          {/* 최신 버전 안내 */}
          <div className="mb-6 p-3 rounded-lg bg-cyan-900/20 border border-cyan-800/50">
            <div className="flex items-start gap-2">
              <RefreshCw className="h-4 w-4 text-cyan-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-cyan-300">최신 버전이 준비되었습니다</p>
                <p className="text-xs text-slate-400 mt-1">{script?.changelog}</p>
              </div>
            </div>
          </div>

          {/* 스텝 1: 스크립트 파일 다운로드 */}
          <GuideStep num={1} title="스크립트 파일 다운로드">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800">
              <span className="text-xs flex-1 font-mono text-cyan-400">{script?.file}</span>
              <button
                onClick={handleDownloadScript}
                className="flex items-center gap-1.5 rounded border border-cyan-700 bg-cyan-900/30 px-2 py-1 text-xs font-medium text-cyan-400 hover:bg-cyan-900/50 transition-colors"
              >
                <Download className="h-3 w-3" /> 다운로드
              </button>
            </div>
          </GuideStep>

          {/* 스텝 2: 서버에 파일 전송 */}
          <GuideStep num={2} title={scriptType === 'linux' ? 'SCP 로 서버에 전송' : scriptType === 'windows' ? '서버에 파일 복사' : 'File 전송'}>
            <CodeBlock
              text={script?.scp?.('192.168.1.100') || ''}
              onCopy={() => handleCopyCmd(script?.scp?.('192.168.1.100') || '', 'scp')}
              copied={copiedCmd === 'scp'}
              color="#34d399"
            />
          </GuideStep>

          {/* 스텝 3: 스크립트 실행 */}
          <GuideStep num={3} title="스크립트 실행 (관리자 권한)">
            <CodeBlock
              text={script?.cmd || ''}
              onCopy={() => handleCopyCmd(script?.cmd || '', 'cmd')}
              copied={copiedCmd === 'cmd'}
              color="#60a5fa"
            />
          </GuideStep>

          {/* 스텝 4: 결과 파일 확인 */}
          <GuideStep num={4} title="결과 파일 확인">
            <div className="flex items-center gap-2 text-sm text-slate-400 p-3 rounded-lg bg-slate-800">
              <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
              실행 완료 후 <code className="px-1 py-0.5 rounded bg-slate-700 font-mono text-cyan-400">{script?.output}</code> 파일이 생성됩니다
            </div>
          </GuideStep>

          {/* 버전 히스토리 */}
          <div className="mt-6 border-t border-slate-800 pt-4">
            <details className="text-sm text-slate-400">
              <summary className="cursor-pointer hover:text-white transition-colors flex items-center gap-2">
                버전 히스토리
              </summary>
              <div className="mt-3 space-y-2">
                {script?.versionHistory?.map((v: any) => (
                  <div key={v.version} className="p-3 rounded-lg bg-slate-800/50 border border-slate-700">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-cyan-400">v{v.version}</span>
                      <span className="text-xs text-slate-500">{v.date}</span>
                    </div>
                    <p className="text-xs text-slate-400">{v.changes}</p>
                  </div>
                ))}
              </div>
            </details>
          </div>

          {/* 다음 단계 버튼 */}
          <button
            onClick={() => setWizardStep(2)}
            className="w-full mt-6 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-4 py-3 text-sm font-medium text-white transition-colors flex items-center justify-center gap-2"
          >
            스크립트 실행 완료 · 결과 파일 업로드로 이동
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ═══════════════════════════════════════ */}
      {/* 단계 2: 결과 파일 업로드 */}
      {/* ═══════════════════════════════════════ */}
      {wizardStep === 2 && status === 'idle' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-1">결과 파일 업로드</h2>
          <p className="text-sm text-slate-400 mb-6">
            스크립트 실행 후 생성된 <code className="px-1 py-0.5 rounded bg-slate-700 font-mono text-cyan-400">{script?.output}</code> 파일을 업로드하세요
          </p>

          {/* 자산 유형 선택 (업로드 전 확인) */}
          <div className="mb-6 p-4 rounded-lg bg-slate-800/50 border border-slate-700">
            <h3 className="text-sm font-medium text-slate-300 mb-3">자산 유형 확인</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {ASSET_TYPES.map((asset) => (
                <button
                  key={asset.value}
                  onClick={() => handleAssetTypeChange(asset.value)}
                  className={`flex flex-col items-center p-3 rounded-lg border transition-all text-xs ${
                    selectedAssetType === asset.value
                      ? 'border-cyan-500 bg-cyan-950/30 text-cyan-400'
                      : 'border-slate-700 bg-slate-800/30 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <div className="mb-1">{asset.icon}</div>
                  <span className="font-medium">{asset.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* OS 유형 선택 */}
          <div className="mb-6">
            <label className="text-sm font-medium text-slate-300 mb-2 block">OS 유형</label>
            <select
              value={selectedOsType}
              onChange={(e) => setSelectedOsType(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-cyan-500 focus:outline-none"
            >
              {currentOsOptions.map((os) => (
                <option key={os.value} value={os.value}>{os.label}</option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-500">허용 확장자: {allowedExtensions.join(', ')}</p>
          </div>

          {/* 드래그 앤 드롭 */}
          <div
            className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 transition-colors ${
              dragActive ? 'border-cyan-500 bg-cyan-950/20' : 'border-slate-700 hover:border-slate-600'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            {file ? (
              <div className="text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="font-medium text-white mb-1">{file.name}</p>
                <p className="text-sm text-slate-400">{(file.size / 1024).toFixed(1)} KB · 파일이 선택되었습니다</p>
              </div>
            ) : (
              <div className="text-center">
                <Upload className="h-12 w-12 text-slate-500 mx-auto mb-3" />
                <p className="font-medium text-white mb-2">파일을 드래그하거나 클릭하여 선택</p>
                <p className="text-sm text-slate-400">지원 형식: {allowedExtensions.join(', ')} (최대 20MB)</p>
              </div>
            )}
            <input
              type="file"
              accept={allowedExtensions.join(',')}
              onChange={handleFileChange}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </div>

          {/* 개인정보 보호 안내 */}
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-400 p-3 rounded-lg bg-slate-800/50">
            <Shield className="h-4 w-4 text-cyan-400 flex-shrink-0" />
            업로드된 파일은 분석 완료 즉시 파기됩니다. 전송은 TLS 1.3으로 암호화됩니다.
          </div>

          {/* 분석 시작 버튼 */}
          <button
            onClick={handleUpload}
            disabled={!file}
            className={`w-full mt-4 rounded-lg px-4 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              file ? 'bg-cyan-600 hover:bg-cyan-500 text-white' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {file ? 'AI 분석 시작' : '파일을 선택해주세요'}
          </button>
        </div>
      )}

      {/* ═══════════════════════════════════════ */}
      {/* 단계 3: AI 분석 진행 중 */}
      {/* ═══════════════════════════════════════ */}
      {wizardStep === 3 && status !== 'idle' && status !== 'completed' && status !== 'error' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <div className="h-16 w-16 rounded-full mx-auto mb-4 flex items-center justify-center bg-cyan-900/30">
            <Loader2 className="h-8 w-8 text-cyan-500 animate-spin" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">AI 분석 진행 중</h2>
          <p className="text-sm text-slate-400 mb-8">{phaseMsg}</p>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden mx-auto" style={{ maxWidth: '380px' }}>
            <div
              className="h-full rounded-full transition-all duration-100 bg-cyan-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-slate-500">{Math.round(progress)}%</p>
        </div>
      )}

      {/* ═══════════════════════════════════════ */}
      {/* 단계 4: 분석 완료 */}
      {/* ═══════════════════════════════════════ */}
      {wizardStep === 4 && status === 'completed' && result && (
        <div className="space-y-6">
          {/* 결과 헤더 */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-900/30">
                <CheckCircle className="h-6 w-6 text-green-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">분석 완료</h2>
                <p className="text-sm text-slate-500">
                  {getAssetTypeLabel(result.assetType || selectedAssetType)} · {getOsTypeLabel(result.osType || selectedOsType)}
                </p>
              </div>
            </div>
          </div>

          {/* 요약 카드 */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="grid gap-4 md:grid-cols-5 mb-6">
              <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-4">
                <p className="text-sm font-medium text-red-400 mb-1">CRITICAL</p>
                <p className="text-2xl font-bold text-red-400">{result.executiveSummary?.critical || result.criticalCount || 0}</p>
              </div>
              <div className="rounded-xl border border-orange-900/50 bg-orange-950/20 p-4">
                <p className="text-sm font-medium text-orange-400 mb-1">HIGH</p>
                <p className="text-2xl font-bold text-orange-400">{result.executiveSummary?.high || result.highCount || 0}</p>
              </div>
              <div className="rounded-xl border border-yellow-900/50 bg-yellow-950/20 p-4">
                <p className="text-sm font-medium text-yellow-400 mb-1">MEDIUM</p>
                <p className="text-2xl font-bold text-yellow-400">{result.executiveSummary?.medium || result.mediumCount || 0}</p>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
                <p className="text-sm font-medium text-slate-400 mb-1">LOW</p>
                <p className="text-2xl font-bold text-slate-300">{result.executiveSummary?.low || result.lowCount || 0}</p>
              </div>
              <div className="rounded-xl border border-green-900/50 bg-green-950/20 p-4">
                <p className="text-sm font-medium text-green-400 mb-1">준수율</p>
                <p className="text-2xl font-bold text-green-400">{result.executiveSummary?.complianceScore || result.complianceScore || 0}%</p>
              </div>
            </div>
          </div>

          {/* 액션 버튼 */}
          <div className="flex gap-4">
            <button
              onClick={resetDiagnosis}
              className="flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 hover:text-white px-4 py-2 rounded-lg transition-colors"
            >
              <RefreshCw className="h-4 w-4" /> 새로운 진단
            </button>
            <button
              onClick={() => downloadPdf()}
              className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Download className="h-4 w-4" /> PDF 보고서 다운로드
            </button>
            <button
              onClick={() => router.push('/diagnose/report')}
              className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <FileText className="h-4 w-4" /> 상세 보고서 보기
            </button>
          </div>
        </div>
      )}

      {/* 에러 메시지 */}
      {error && (
        <div className="rounded-lg bg-red-950/30 border border-red-900 p-4">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* 웹 로그 가이드 */}
      {selectedAssetType === 'WEB_LOG' && wizardStep < 2 && <WebLogGuide />}
    </div>
  );
}

// ─────────────────────────────────────────────
// 하위 컴포넌트
// ─────────────────────────────────────────────
function GuideStep({ num, title, children }: { num: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 mb-4">
      <div className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium flex-shrink-0 mt-0.5 bg-cyan-900/30 text-cyan-400">
        {num}
      </div>
      <div className="flex-1">
        <div className="text-sm font-medium text-white mb-2">{title}</div>
        {children}
      </div>
    </div>
  );
}

function CodeBlock({ text, onCopy, copied, color }: { text: string; onCopy: () => void; copied: boolean; color: string }) {
  return (
    <div className="relative p-3 rounded-lg font-mono text-xs overflow-x-auto bg-slate-950" style={{ color }}>
      {text}
      <button
        onClick={onCopy}
        className="absolute right-2 top-2 p-1.5 rounded hover:bg-slate-700 transition-colors"
        style={{ color: copied ? '#22c55e' : color }}
      >
        {copied ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}
