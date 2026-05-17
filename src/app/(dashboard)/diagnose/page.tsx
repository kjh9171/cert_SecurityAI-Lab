'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { 
  Upload, 
  FileText, 
  Server, 
  Monitor,
  Network,
  Shield,
  Cloud,
  Lock,
  Loader2, 
  CheckCircle, 
  AlertTriangle,
  XCircle,
  RefreshCw,
  Download,
  Cpu,
  Database,
  Settings,
  FileCode,
  FileDown,
  Globe
} from 'lucide-react';
import WebLogGuide from '@/components/diagnose/WebLogGuide';

interface PastReport {
  id: string;
  title: string;
  status: string;
  riskLevel: string;
  score: number;
  createdAt: string;
}

type UploadStatus = 'idle' | 'uploading' | 'parsing' | 'analyzing' | 'completed' | 'error';

type AssetType = 'SERVER_UNIX' | 'SERVER_WINDOWS' | 'WORKSTATION' | 'NETWORK_DEVICE' | 'SECURITY_DEVICE' | 'CLOUD_AWS' | 'CLOUD_AZURE' | 'CLOUD_GCP' | 'WEB_LOG';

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
}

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
    ]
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
    ]
  },
  {
    value: 'WORKSTATION',
    label: 'PC/워크스테이션',
    icon: <Monitor className="h-5 w-5" />,
    description: 'Windows 10/11 기업용 PC',
    osOptions: [
      { value: 'WINDOWS_10', label: 'Windows 10', extensions: ['.txt', '.log', '.csv'] },
      { value: 'WINDOWS_11', label: 'Windows 11', extensions: ['.txt', '.log', '.csv'] },
    ]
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
    ]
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
    ]
  },
  {
    value: 'CLOUD_AWS',
    label: 'AWS 클라우드',
    icon: <Cloud className="h-5 w-5" />,
    description: 'EC2, S3, RDS, IAM 보안 설정',
    osOptions: [
      { value: 'AWS_CLOUD', label: 'AWS 공통', extensions: ['.json', '.tf', '.txt'] },
    ]
  },
  {
    value: 'CLOUD_AZURE',
    label: 'Azure 클라우드',
    icon: <Cloud className="h-5 w-5" />,
    description: 'VM, Storage, SQL 보안 설정',
    osOptions: [
      { value: 'AZURE_CLOUD', label: 'Azure 공통', extensions: ['.json', '.tf', '.txt'] },
    ]
  },
  {
    value: 'CLOUD_GCP',
    label: 'GCP 클라우드',
    icon: <Cloud className="h-5 w-5" />,
    description: 'Compute, Storage, SQL 보안 설정',
    osOptions: [
      { value: 'GCP_CLOUD', label: 'GCP 공통', extensions: ['.json', '.tf', '.txt'] },
    ]
  },
  {
    value: 'WEB_LOG',
    label: '웹 로그 분석',
    icon: <FileCode className="h-5 w-5" />,
    description: 'Nginx, Apache 액세스 로그 분석',
    osOptions: [
      { value: 'NGINX', label: 'Nginx Access Log', extensions: ['.log', '.txt', '.gz'] },
      { value: 'APACHE', label: 'Apache Access Log', extensions: ['.log', '.txt', '.gz'] },
    ]
  },
];

interface DiagnosisResult {
  // 종합 보고서 형식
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
  
  // 새로운 종합 보고서 필드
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
  complianceDashboard?: {
    overallScore: number;
    ismsP: any;
    iso27001: any;
    byCategory: any[];
  };
}

export default function DiagnosePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [error, setError] = useState('');
  const [reportId, setReportId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // 자산/OS 선택 상태
  const [selectedAssetType, setSelectedAssetType] = useState<AssetType>('SERVER_UNIX');
  const [selectedOsType, setSelectedOsType] = useState<string>('');

  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isFreeUser = userPlan === 'FREE';
  const isPremiumUser = userPlan === 'PREMIUM';
  const [zeroDayEnabled, setZeroDayEnabled] = useState(isPremiumUser);
  const [pastReports, setPastReports] = useState<PastReport[]>([]);
  const [loadingPast, setLoadingPast] = useState(true);
  const [selectedPastReport, setSelectedPastReport] = useState<any>(null);
  const [loadingPastDetail, setLoadingPastDetail] = useState(false);

  const [reportsError, setReportsError] = useState(false);

  useEffect(() => {
    const fetchPastReports = async () => {
      try {
        const res = await fetch('/api/reports');
        if (!res.ok) {
          throw new Error('Failed to fetch');
        }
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

  // 선택된 자산 유형의 OS 옵션
  const currentAssetType = ASSET_TYPES.find(a => a.value === selectedAssetType);
  const currentOsOptions = currentAssetType?.osOptions || [];
  const allowedExtensions = currentOsOptions.find(o => o.value === selectedOsType)?.extensions || ['.txt', '.log'];

  // OS 미선택 시 기본값 설정
  if (!selectedOsType && currentOsOptions.length > 0) {
    setSelectedOsType(currentOsOptions[0].value);
  }

  const handleAssetTypeChange = (assetType: AssetType) => {
    setSelectedAssetType(assetType);
    const asset = ASSET_TYPES.find(a => a.value === assetType);
    if (asset && asset.osOptions.length > 0) {
      setSelectedOsType(asset.osOptions[0].value);
    }
    setFile(null);
    setError('');
  };

  const openPastReport = async (reportId: string) => {
    setLoadingPastDetail(true);
    try {
      const res = await fetch(`/api/reports?id=${reportId}`);
      if (res.ok) {
        const data = await res.json();
        const r = data.report;
        let results = null;
        if (typeof r.results === 'string') {
          try { results = JSON.parse(r.results); } catch { results = r.results; }
        } else {
          results = r.results;
        }
        setSelectedPastReport({
          id: r.id,
          title: r.title || '보안 진단',
          status: r.status,
          riskLevel: r.riskLevel || 'MEDIUM',
          score: r.score || 0,
          summary: r.summary,
          findings: r.findings,
          recommendations: r.recommendations,
          results,
          createdAt: r.createdAt,
        });
      }
    } catch (err) {
      console.error('Failed to fetch report detail:', err);
      alert('상세 결과를 불러올 수 없습니다');
    } finally {
      setLoadingPastDetail(false);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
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

    const formData = new FormData();
    formData.append('file', file);
    formData.append('assetType', selectedAssetType);
    formData.append('osType', selectedOsType);
    formData.append('zeroDayEnabled', isPremiumUser ? zeroDayEnabled.toString() : 'false');

    try {
      setStatus('parsing');
      setProgress(30);

      const res = await fetch('/api/diagnose', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.error || '파일 처리 중 오류가 발생했습니다.');
      }

      const data = await res.json();
      
      setStatus('analyzing');
      setProgress(60);

      // 새로운 종합 보고서 형식 사용
      if (data.reportId) {
        setReportId(data.reportId);
      }
      
      if (data.report) {
        setResult(data.report);
      } else if (data.analysisRequired) {
        // 기존 방식 (AI 분석 필요 시)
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
        // 기존 단순 결과
        setResult(data.result);
      }

      setStatus('completed');
      setProgress(100);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : '진단 중 오류가 발생했습니다.');
    }
  };

  const downloadExecutiveReport = async (lang: 'ko' | 'en' = 'ko') => {
    if (!result?.id) return;
    setDownloadingPdf(true);
    try {
      const response = await fetch(`/api/reports/${result.id}/pdf?lang=${lang}`);
      if (!response.ok) throw new Error('PDF generation failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AuditReport_${lang}_${result.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download executive report:', error);
      alert('보고서 다운로드 중 오류가 발생했습니다.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'uploading': return '파일 업로드 중...';
      case 'parsing': return '파일 파싱 중...';
      case 'analyzing': return zeroDayEnabled ? 'AI 분석 및 제로daya 취약점 탐지 중...' : 'AI 분석 중...';
      case 'completed': return '진단 완료';
      case 'error': return '오류 발생';
      default: return '';
    }
  };

  const getAssetTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      'SERVER_UNIX': 'UNIX 서버',
      'SERVER_WINDOWS': 'Windows 서버',
      'WORKSTATION': 'PC/워크스테이션',
      'NETWORK_DEVICE': '네트워크 장비',
      'SECURITY_DEVICE': '보안장비',
      'CLOUD_AWS': 'AWS 클라우드',
      'CLOUD_AZURE': 'Azure 클라우드',
      'CLOUD_GCP': 'GCP 클라우드',
    };
    return labels[type] || type;
  };

  const getOsTypeLabel = (type: string) => {
    const allOs = ASSET_TYPES.flatMap(a => a.osOptions);
    const os = allOs.find(o => o.value === type);
    return os?.label || type;
  };

  const resetDiagnosis = () => {
    setFile(null);
    setStatus('idle');
    setProgress(0);
    setResult(null);
    setError('');
    setReportId(null);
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Security Audit</h1>
        <p className="mt-1 text-slate-400">자산 유형을 선택하고 진단 결과를 업로드하세요</p>
      </div>

      {isFreeUser && (
        <div className="rounded-lg bg-yellow-950/30 border border-yellow-900 p-4">
          <p className="text-sm text-yellow-400">
            무료 플랜은 월 1회 진단만 가능합니다. 무제한 진단을 원하시면 STANDARD 플랜으로 업그레이드하세요.
          </p>
        </div>
      )}

      {/* Past Results */}
      {loadingPast ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="text-center py-8 text-slate-500">진단 내역을 불러오는 중...</div>
        </div>
      ) : pastReports.length > 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5 text-cyan-400" />
            이전 진단 결과
          </h2>
          <div className="space-y-3">
            {pastReports.map((report) => (
              <div key={report.id} className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/30 p-4 hover:border-cyan-700 transition-colors">
                <button
                  onClick={() => openPastReport(report.id)}
                  className="flex items-center gap-4 flex-1 text-left"
                >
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
                </button>
                <button
                  onClick={() => downloadPdf(report.id)}
                  disabled={downloadingPdf}
                  className="flex items-center gap-2 rounded-lg border border-slate-600 hover:border-cyan-500 px-3 py-2 text-sm text-slate-300 hover:text-white transition-colors"
                >
                  <Download className="h-4 w-4" />
                  PDF
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5 text-cyan-400" />
            이전 진단 결과
          </h2>
          <div className="text-center py-8 text-slate-500">
            {reportsError ? '진단 내역 로드 실패' : '진단 내역이 없습니다'}
          </div>
        </div>
      )}

      {/* 자산 유형 선택 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Cpu className="h-5 w-5 text-cyan-400" />
          자산 유형 선택
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {ASSET_TYPES.map((asset) => (
            <button
              key={asset.value}
              onClick={() => handleAssetTypeChange(asset.value)}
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

      {selectedAssetType === 'WEB_LOG' && <WebLogGuide />}

      {/* OS 유형 선택 + 제로daya 설정 */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* OS 유형 선택 */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Settings className="h-5 w-5 text-cyan-400" />
            OS 유형 선택
          </h2>
          <select
            value={selectedOsType}
            onChange={(e) => setSelectedOsType(e.target.value)}
            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-cyan-500 focus:outline-none"
          >
            {currentOsOptions.map((os) => (
              <option key={os.value} value={os.value}>
                {os.label}
              </option>
            ))}
          </select>
          <p className="mt-3 text-sm text-slate-500">
            허용 확장자: {allowedExtensions.join(', ')}
          </p>
        </div>

        {/* 제로daya 취약점 탐지 설정 */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Lock className="h-5 w-5 text-cyan-400" />
            제로daya 취약점 탐지
            {!isPremiumUser && <Lock className="h-4 w-4 text-yellow-500 ml-auto" />}
          </h2>
          <div className="space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">제로daya 탐지 활성화</span>
              <button
                onClick={() => isPremiumUser && setZeroDayEnabled(!zeroDayEnabled)}
                disabled={!isPremiumUser}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  zeroDayEnabled ? 'bg-cyan-600' : 'bg-slate-700'
                } ${!isPremiumUser ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  zeroDayEnabled ? 'left-7' : 'left-1'
                }`} />
              </button>
            </label>
            {isPremiumUser && zeroDayEnabled && (
              <div className="text-sm text-slate-500 bg-slate-800/50 p-3 rounded-lg">
                • CVE 데이터베이스 연동<br/>
                • 최신 취약점 탐지<br/>
                • 침해사고 IOC 패턴 스캐닝
              </div>
            )}
            {!isPremiumUser && (
              <div className="text-sm text-yellow-400 bg-yellow-950/30 p-3 rounded-lg border border-yellow-900">
                🔒 PREMIUM 플랜에서만 사용 가능합니다.<br/>
                <Link href="/billing" className="underline hover:text-yellow-300">플랜 업그레이드 →</Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Generate / Download Audit Script */}
      {status === 'idle' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Download className="h-5 w-5 text-cyan-400" />
                점검 스크립트 생성
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {getAssetTypeLabel(selectedAssetType)}({getOsTypeLabel(selectedOsType)})용 점검 스크립트를 다운로드하세요.
                서버에서 실행 후 결과 파일을 업로드하면 자동 진단합니다.
              </p>
            </div>
            <button
              onClick={async () => {
                try {
                  const res = await fetch(`/api/scripts/generate?assetType=${selectedAssetType}&osType=${selectedOsType}`);
                  if (!res.ok) throw new Error('스크립트 생성 실패');
                  const blob = await res.blob();
                  const disposition = res.headers.get('Content-Disposition');
                  const filename = disposition?.match(/filename="(.+)"/)?.[1] || 'audit_script.sh';
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = filename;
                  a.click();
                  URL.revokeObjectURL(url);
                } catch (err) {
                  console.error('Download failed:', err);
                }
              }}
              className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shrink-0"
            >
              <Download className="h-4 w-4" />
              스크립트 다운로드
            </button>
          </div>
          <div className="mt-4 grid md:grid-cols-3 gap-3 text-xs text-slate-500">
            <div className="flex items-start gap-2 p-3 bg-slate-800/30 rounded-lg">
              <span className="text-cyan-400 font-bold shrink-0">1</span>
              <span>스크립트를 다운로드하여 대상 시스템에서 실행</span>
            </div>
            <div className="flex items-start gap-2 p-3 bg-slate-800/30 rounded-lg">
              <span className="text-cyan-400 font-bold shrink-0">2</span>
              <span>실행 결과로 생성된 결과 파일을 아래에 업로드</span>
            </div>
            <div className="flex items-start gap-2 p-3 bg-slate-800/30 rounded-lg">
              <span className="text-cyan-400 font-bold shrink-0">3</span>
              <span>AI가 자동 분석하여 취약점 및 권고사항 제공</span>
            </div>
          </div>
        </div>
      )}

      {/* File Upload Area */}
      {status === 'idle' && (
        <div
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 transition-colors ${
            dragActive 
              ? 'border-cyan-500 bg-cyan-950/20' 
              : 'border-slate-700 hover:border-slate-600'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <Upload className="h-12 w-12 text-slate-500" />
          <p className="mt-4 text-lg font-medium text-white">
            {getAssetTypeLabel(selectedAssetType)} 진단 결과를 여기에 드래그하세요
          </p>
          <p className="mt-2 text-sm text-slate-400">
            또는 클릭하여 파일 선택
          </p>
          <p className="mt-4 text-xs text-slate-500">
            허용 확장자: {allowedExtensions.join(', ')} (최대 20MB)
          </p>
          <input
            type="file"
            accept={allowedExtensions.join(',')}
            onChange={handleFileChange}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </div>
      )}

      {/* File Selected */}
      {file && status === 'idle' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-900/30">
                <FileText className="h-6 w-6 text-cyan-400" />
              </div>
              <div>
                <p className="font-medium text-white">{file.name}</p>
                <p className="text-sm text-slate-500">
                  {(file.size / 1024).toFixed(1)} KB • {getAssetTypeLabel(selectedAssetType)} • {getOsTypeLabel(selectedOsType)}
                  {zeroDayEnabled && <span className="ml-2 text-cyan-400">• 제로daya 탐지 활성화</span>}
                </p>
              </div>
            </div>
            <button
              onClick={() => setFile(null)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <XCircle className="h-5 w-5" />
            </button>
          </div>
          <button
            onClick={handleUpload}
            className="mt-4 w-full bg-cyan-600 hover:bg-cyan-500 text-white py-3 rounded-lg font-medium transition-colors"
          >
            진단 시작하기
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="rounded-lg bg-red-950/30 border border-red-900 p-4">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Progress */}
      {status !== 'idle' && status !== 'completed' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center gap-4 mb-4">
            <Loader2 className="h-6 w-6 animate-spin text-cyan-500" />
            <span className="font-medium text-white">{getStatusText()}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800">
            <div 
              className="h-full rounded-full bg-cyan-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-slate-500">진행률: {progress}%</p>
        </div>
      )}

      {/* Result */}
      {status === 'completed' && result && (
        <div className="space-y-6">
          {/* Result Header */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-900/30">
                {(result.assetType || '').includes('CLOUD') ? (
                  <Cloud className="h-5 w-5 text-cyan-400" />
                ) : result.assetType === 'NETWORK_DEVICE' ? (
                  <Network className="h-5 w-5 text-cyan-400" />
                ) : result.assetType === 'SECURITY_DEVICE' ? (
                  <Shield className="h-5 w-5 text-cyan-400" />
                ) : result.assetType === 'WORKSTATION' ? (
                  <Monitor className="h-5 w-5 text-cyan-400" />
                ) : (
                  <Server className="h-5 w-5 text-cyan-400" />
                )}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {getAssetTypeLabel(result.assetType || '')} • {getOsTypeLabel(result.osType || '')}
                </h2>
                <p className="text-sm text-slate-500">진단 완료: {result.metadata?.reportId || result.id || 'Unknown'}</p>
              </div>
              {(result.zeroDayVulns?.length || result.zeroDayCount || 0) > 0 && (
                <span className="ml-auto px-3 py-1 rounded-full bg-red-900/50 text-red-400 text-sm font-medium">
                  제로daya {result.zeroDayVulns?.length || result.zeroDayCount}건 발견
                </span>
              )}
            </div>
          </div>

          {/* Executive Summary - 종합 보고서 형식 */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">진단 결과 요약</h2>
              <div className="flex items-center gap-2">
                {result.executiveSummary?.riskLevel && (
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    result.executiveSummary.riskLevel === 'CRITICAL' ? 'bg-red-900/50 text-red-400' :
                    result.executiveSummary.riskLevel === 'HIGH' ? 'bg-orange-900/50 text-orange-400' :
                    result.executiveSummary.riskLevel === 'MEDIUM' ? 'bg-yellow-900/50 text-yellow-400' :
                    'bg-green-900/50 text-green-400'
                  }`}>
                    위험도: {result.executiveSummary.riskLevel}
                  </span>
                )}
              </div>
            </div>
            
            {/* 요약 카드 */}
            <div className="grid gap-4 md:grid-cols-5 mb-6">
              <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-4">
                <div className="flex items-center gap-2 text-red-400 mb-2">
                  <AlertTriangle className="h-5 w-5" />
                  <span className="text-sm font-medium">CRITICAL</span>
                </div>
                <p className="text-2xl font-bold text-red-400">{result.executiveSummary?.critical || result.criticalCount || 0}</p>
              </div>
              <div className="rounded-xl border border-orange-900/50 bg-orange-950/20 p-4">
                <div className="flex items-center gap-2 text-orange-400 mb-2">
                  <Server className="h-5 w-5" />
                  <span className="text-sm font-medium">HIGH</span>
                </div>
                <p className="text-2xl font-bold text-orange-400">{result.executiveSummary?.high || result.highCount || 0}</p>
              </div>
              <div className="rounded-xl border border-yellow-900/50 bg-yellow-950/20 p-4">
                <div className="flex items-center gap-2 text-yellow-400 mb-2">
                  <Shield className="h-5 w-5" />
                  <span className="text-sm font-medium">MEDIUM</span>
                </div>
                <p className="text-2xl font-bold text-yellow-400">{result.executiveSummary?.medium || result.mediumCount || 0}</p>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <Lock className="h-5 w-5" />
                  <span className="text-sm font-medium">제로daya</span>
                </div>
                <p className="text-2xl font-bold text-slate-300">{result.zeroDayVulns?.length || result.zeroDayCount || 0}</p>
              </div>
              <div className="rounded-xl border border-green-900/50 bg-green-950/20 p-4">
                <div className="flex items-center gap-2 text-green-400 mb-2">
                  <CheckCircle className="h-5 w-5" />
                  <span className="text-sm font-medium">준수율</span>
                </div>
                <p className="text-2xl font-bold text-green-400">{result.executiveSummary?.complianceScore || result.complianceScore || 0}%</p>
              </div>
            </div>

            {/* Metadata */}
            {result.metadata && (
              <div className="flex flex-wrap gap-4 text-sm text-slate-500 mb-4">
                <span>체크 항목: {result.metadata.totalChecks}개</span>
                <span>진단 시간: {result.metadata.scanDuration}</span>
                <span>버전: {result.metadata.toolVersion}</span>
              </div>
            )}
          </div>

          {/* 권고사항 */}
          {result.recommendations && result.recommendations.length > 0 && (
            <div className="rounded-xl border border-cyan-900/30 bg-cyan-950/20 p-6">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Shield className="h-5 w-5 text-cyan-400" />
                우선 권고사항
              </h2>
              <div className="space-y-3">
                {result.recommendations.slice(0, 3).map((rec: any, idx: number) => (
                  <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-slate-800/50">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      rec.priority === '긴급' ? 'bg-red-900/50 text-red-400' :
                      rec.priority === '높음' ? 'bg-orange-900/50 text-orange-400' :
                      'bg-yellow-900/50 text-yellow-400'
                    }`}>
                      {rec.priority}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-white">{rec.action}</p>
                      <p className="text-xs text-slate-500">영향: {rec.impact}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 취약점 상세 - 종합 보고서 형식 */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">취약점 상세 분석</h2>
            <div className="space-y-4">
              {(result.vulnerabilities || result.findings || []).map((finding: any, idx: number) => (
                <div 
                  key={finding.id || idx}
                  className="rounded-lg border border-slate-700 bg-slate-800/30 p-4"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        finding.severity === 'CRITICAL' ? 'bg-red-900/50 text-red-400' :
                        finding.severity === 'HIGH' ? 'bg-orange-900/50 text-orange-400' :
                        finding.severity === 'MEDIUM' ? 'bg-yellow-900/50 text-yellow-400' :
                        'bg-slate-700 text-slate-400'
                      }`}>
                        {finding.severity}
                      </span>
                      {finding.cveId && (
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-purple-900/50 text-purple-400">
                          {finding.cveId}
                        </span>
                      )}
                      <span className="text-xs text-cyan-400">[{finding.category}]</span>
                    </div>
                    {finding.remediation?.priority && (
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        finding.remediation.priority === 'P1' ? 'bg-red-900/30 text-red-400' :
                        finding.remediation.priority === 'P2' ? 'bg-orange-900/30 text-orange-400' :
                        'bg-slate-700 text-slate-400'
                      }`}>
                        {finding.remediation.priority}
                      </span>
                    )}
                  </div>

                  <h3 className="font-medium text-white mb-2">{finding.title}</h3>
                  <p className="text-sm text-slate-400 mb-3">{finding.description}</p>

                  {/* Impact */}
                  {finding.impact && (
                    <div className="mb-3 p-2 rounded bg-slate-800/50">
                      <p className="text-xs text-slate-500">
                        <span className="text-orange-400 font-medium">영향:</span> {finding.impact}
                      </p>
                    </div>
                  )}

                  {/* Evidence */}
                  {finding.evidence && (
                    <div className="mb-3 font-mono text-xs text-slate-500 bg-slate-900 p-2 rounded">
                      Evidence: {finding.evidence.substring(0, 80)}...
                    </div>
                  )}

                  {/* Compliance Mapping */}
                  <div className="flex flex-wrap gap-4 mb-3 text-xs">
                    {finding.complianceMapping?.ismsP?.length > 0 && (
                      <div className="text-slate-500">
                        <span className="text-cyan-400">ISMS-P:</span> {finding.complianceMapping.ismsP.join(', ')}
                      </div>
                    )}
                    {finding.complianceMapping?.iso27001?.length > 0 && (
                      <div className="text-slate-500">
                        <span className="text-cyan-400">ISO 27001:</span> {finding.complianceMapping.iso27001.join(', ')}
                      </div>
                    )}
                  </div>

                  {/* Remediation */}
                  {finding.remediation && (
                    <div className="rounded bg-slate-800/50 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-cyan-400">조치 방법</span>
                        {finding.remediation.estimatedTime && (
                          <span className="text-xs text-slate-500">예상 시간: {finding.remediation.estimatedTime}</span>
                        )}
                      </div>
                      <p className="text-sm text-slate-300">{finding.remediation.action}</p>
                      {finding.remediation.steps && finding.remediation.steps.length > 0 && (
                        <ol className="mt-2 text-xs text-slate-400 space-y-1">
                          {finding.remediation.steps.slice(0, 3).map((step: string, sIdx: number) => (
                            <li key={sIdx}>• {step}</li>
                          ))}
                        </ol>
                      )}
                      {finding.remediation.references && finding.remediation.references.length > 0 && (
                        <div className="mt-2 text-xs text-slate-500">
                          참고: {finding.remediation.references.join(', ')}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 제로데이 취약점 */}
          {result.zeroDayVulns && result.zeroDayVulns.length > 0 && (
            <div className="rounded-xl border border-red-900/30 bg-red-950/10 p-6">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                제로데이 취약점 ({result.zeroDayVulns.length}건)
              </h2>
              <div className="space-y-4">
                {result.zeroDayVulns.map((vuln: any, idx: number) => (
                  <div key={idx} className="rounded-lg border border-red-800/50 bg-red-900/20 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        vuln.severity === 'CRITICAL' ? 'bg-red-900/50 text-red-400' : 'bg-orange-900/50 text-orange-400'
                      }`}>
                        {vuln.severity}
                      </span>
                      {vuln.cveId && (
                        <span className="text-sm font-mono text-purple-400">{vuln.cveId}</span>
                      )}
                      <span className="text-xs text-slate-500 ml-auto">{vuln.subCategory}</span>
                    </div>

                    <h3 className="font-medium text-white mb-2">{vuln.title}</h3>
                    <p className="text-sm text-slate-400 mb-3">{vuln.description}</p>

                    {/* 근거 자료 (Evidence) */}
                    {vuln.evidence && (
                      <div className="mb-3">
                        <p className="text-xs font-medium text-amber-400 mb-1">
                          🔍 판정 근거
                        </p>
                        <pre className="text-xs text-slate-300 bg-slate-900/80 p-3 rounded border border-slate-700 whitespace-pre-wrap font-mono">
                          {vuln.evidence}
                        </pre>
                      </div>
                    )}

                    {/* 권고 및 가이드 (Remediation) */}
                    {vuln.remediation && (
                      <div className="bg-slate-900/60 rounded-lg p-3 space-y-2">
                        <p className="text-xs font-medium text-emerald-400">
                          📋 권고 조치
                        </p>
                        <p className="text-sm text-slate-300">{vuln.remediation.action}</p>

                        {vuln.remediation.steps && vuln.remediation.steps.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-cyan-400 mt-2 mb-1">
                              가이드
                            </p>
                            <ol className="text-xs text-slate-400 space-y-1">
                              {vuln.remediation.steps.map((step: string, sIdx: number) => (
                                <li key={sIdx} className="flex gap-2">
                                  <span className="text-cyan-500 shrink-0">{sIdx + 1}.</span>
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}

                        <div className="flex gap-3 text-xs text-slate-500 pt-1">
                          {vuln.remediation.estimatedTime && (
                            <span>⏱ 예상 시간: {vuln.remediation.estimatedTime}</span>
                          )}
                          {vuln.cvssScore && (
                            <span>📊 CVSS: {vuln.cvssScore}</span>
                          )}
                        </div>

                        {vuln.remediation.references && vuln.remediation.references.length > 0 && (
                          <div className="text-xs text-slate-500 pt-1">
                            참고: {vuln.remediation.references.map((ref: string, rIdx: number) => (
                              ref.startsWith('http') 
                                ? <a key={rIdx} href={ref} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline mr-2">{ref}</a>
                                : <span key={rIdx} className="mr-2">{ref}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <button
              onClick={resetDiagnosis}
              className="flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 hover:text-white px-4 py-2 rounded-lg transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              새로운 진단
            </button>
            <button
              onClick={() => downloadPdf()}
              className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Download className="h-4 w-4" />
              PDF 보고서 다운로드
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => downloadExecutiveReport('ko')}
                disabled={downloadingPdf}
                className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 font-medium text-white transition-all hover:bg-slate-700 hover:border-cyan-500 disabled:opacity-50"
              >
                <FileDown className="h-5 w-5" />
                경영진 보고용 (KOR)
              </button>
              <button
                onClick={() => downloadExecutiveReport('en')}
                disabled={downloadingPdf}
                className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 font-medium text-white transition-all hover:bg-slate-700 hover:border-cyan-500 disabled:opacity-50"
              >
                <Globe className="h-5 w-5" />
                Executive (ENG)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Past Report Detail */}
      {selectedPastReport && (
        <div className="rounded-xl border border-cyan-800 bg-cyan-950/20 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-cyan-400" />
              이전 진단 상세 결과
            </h2>
            <button onClick={() => setSelectedPastReport(null)} className="text-slate-400 hover:text-white">
              ✕
            </button>
          </div>
          
          {loadingPastDetail ? (
            <div className="flex items-center gap-3 text-slate-400">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
              상세 조회 중...
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                  selectedPastReport.riskLevel === 'CRITICAL' ? 'bg-red-900/50 text-red-400' :
                  selectedPastReport.riskLevel === 'HIGH' ? 'bg-orange-900/50 text-orange-400' :
                  selectedPastReport.riskLevel === 'MEDIUM' ? 'bg-yellow-900/50 text-yellow-400' :
                  'bg-green-900/50 text-green-400'
                }`}>
                  위험도: {selectedPastReport.riskLevel}
                </div>
                <div className="text-slate-400">
                  점수: {selectedPastReport.score}점
                </div>
                <div className="text-slate-400">
                  {new Date(selectedPastReport.createdAt).toLocaleString('ko-KR')}
                </div>
              </div>

              {selectedPastReport.summary && (
                <div className="p-4 rounded-lg bg-slate-800/50">
                  <h3 className="text-sm font-medium text-cyan-400 mb-2">요약</h3>
                  <p className="text-slate-300">{selectedPastReport.summary}</p>
                </div>
              )}

              {selectedPastReport.findings && Array.isArray(selectedPastReport.findings) && selectedPastReport.findings.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-cyan-400 mb-3">취약점 ({selectedPastReport.findings.length}건)</h3>
                  <div className="space-y-3">
                    {selectedPastReport.findings.slice(0, 5).map((finding: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-lg border border-slate-700 bg-slate-800/30">
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            finding.severity === 'CRITICAL' ? 'bg-red-900/50 text-red-400' :
                            finding.severity === 'HIGH' ? 'bg-orange-900/50 text-orange-400' :
                            finding.severity === 'MEDIUM' ? 'bg-yellow-900/50 text-yellow-400' :
                            'bg-slate-700 text-slate-400'
                          }`}>
                            {finding.severity}
                          </span>
                          <span className="text-sm font-medium text-white">{finding.title}</span>
                        </div>
                        {finding.description && (
                          <p className="text-xs text-slate-400">{finding.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedPastReport.recommendations && selectedPastReport.recommendations.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-cyan-400 mb-3">권고사항</h3>
                  <ul className="space-y-2">
                    {selectedPastReport.recommendations.slice(0, 5).map((rec: string, idx: number) => (
                      <li key={idx} className="text-sm text-slate-300 flex items-start gap-2">
                        <span className="text-cyan-400">•</span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => downloadPdf(selectedPastReport.id)}
                  disabled={downloadingPdf}
                  className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  <Download className="h-4 w-4" />
                  PDF 다운로드
                </button>
                <button
                  onClick={() => setSelectedPastReport(null)}
                  className="flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 hover:text-white px-4 py-2 rounded-lg transition-colors"
                >
                  닫기
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}