'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { 
  Upload, 
  FileText, 
  Server, 
  Shield,
  Loader2, 
  CheckCircle, 
  AlertTriangle,
  XCircle,
  RefreshCw,
  Download
} from 'lucide-react';

type UploadStatus = 'idle' | 'uploading' | 'parsing' | 'analyzing' | 'completed' | 'error';

interface DiagnosisResult {
  id: string;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  complianceScore: number;
  findings: Array<{
    id: string;
    title: string;
    severity: string;
    description: string;
    ismsControl: string;
    isoControl: string;
    remediation: string;
  }>;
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

  const userPlan = (session?.user as any)?.plan || 'FREE';
  const isFreeUser = userPlan === 'FREE';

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
      const validExtensions = ['.txt', '.log', '.sh'];
      const extension = uploadedFile.name.substring(uploadedFile.name.lastIndexOf('.')).toLowerCase();
      
      if (!validExtensions.includes(extension)) {
        setError('txt, log, sh 확장자만 허용됩니다.');
        return;
      }
      
      if (uploadedFile.size > 20 * 1024 * 1024) {
        setError('최대 20MB까지 업로드 가능합니다.');
        return;
      }

      setFile(uploadedFile);
    }
  }, []);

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
    if (!file) return;

    if (isFreeUser) {
      setError('무료 플랜은 월 1회 진단만 가능합니다. STANDARD 플랜으로 업그레이드하세요.');
      return;
    }

    setStatus('uploading');
    setProgress(10);

    const formData = new FormData();
    formData.append('file', file);

    try {
      setStatus('parsing');
      setProgress(30);

      const res = await fetch('/api/diagnose/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('파일 처리 중 오류가 발생했습니다.');
      }

      const data = await res.json();
      
      setStatus('analyzing');
      setProgress(60);

      if (data.analysisRequired) {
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
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : '진단 중 오류가 발생했습니다.');
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'uploading': return '파일 업로드 중...';
      case 'parsing': return '파일 파싱 중...';
      case 'analyzing': return 'AI 분석 중...';
      case 'completed': return '진단 완료';
      case 'error': return '오류 발생';
      default: return '';
    }
  };

  const resetDiagnosis = () => {
    setFile(null);
    setStatus('idle');
    setProgress(0);
    setResult(null);
    setError('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">서버 보안 진단</h1>
        <p className="mt-1 text-slate-400">서버 진단 결과를 업로드하여 취약점을 분석하세요</p>
      </div>

      {isFreeUser && (
        <div className="rounded-lg bg-yellow-950/30 border border-yellow-900 p-4">
          <p className="text-sm text-yellow-400">
            무료 플랜은 월 1회 진단만 가능합니다. 무제한 진단을 원하시면 STANDARD 플랜으로 업그레이드하세요.
          </p>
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
            진단 결과를 여기에 드래그하세요
          </p>
          <p className="mt-2 text-sm text-slate-400">
            또는 클릭하여 파일 선택
          </p>
          <p className="mt-4 text-xs text-slate-500">
            허용 확장자: .txt, .log, .sh (최대 20MB)
          </p>
          <input
            type="file"
            accept=".txt,.log,.sh"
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
                <p className="text-sm text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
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
          {/* Summary */}
          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-4">
              <div className="flex items-center gap-2 text-red-400 mb-2">
                <AlertTriangle className="h-5 w-5" />
                <span className="text-sm font-medium">CRITICAL</span>
              </div>
              <p className="text-2xl font-bold text-red-400">{result.criticalCount}</p>
            </div>
            <div className="rounded-xl border border-orange-900/50 bg-orange-950/20 p-4">
              <div className="flex items-center gap-2 text-orange-400 mb-2">
                <Server className="h-5 w-5" />
                <span className="text-sm font-medium">HIGH</span>
              </div>
              <p className="text-2xl font-bold text-orange-400">{result.highCount}</p>
            </div>
            <div className="rounded-xl border border-yellow-900/50 bg-yellow-950/20 p-4">
              <div className="flex items-center gap-2 text-yellow-400 mb-2">
                <Shield className="h-5 w-5" />
                <span className="text-sm font-medium">MEDIUM</span>
              </div>
              <p className="text-2xl font-bold text-yellow-400">{result.mediumCount}</p>
            </div>
            <div className="rounded-xl border border-green-900/50 bg-green-950/20 p-4">
              <div className="flex items-center gap-2 text-green-400 mb-2">
                <CheckCircle className="h-5 w-5" />
                <span className="text-sm font-medium">준수율</span>
              </div>
              <p className="text-2xl font-bold text-green-400">{result.complianceScore}%</p>
            </div>
          </div>

          {/* Findings */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <h2 className="text-lg font-semibold text-white mb-4">취약점 상세</h2>
            <div className="space-y-4">
              {result.findings.map((finding) => (
                <div 
                  key={finding.id}
                  className="rounded-lg border border-slate-700 bg-slate-800/30 p-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          finding.severity === 'CRITICAL' ? 'bg-red-900/50 text-red-400' :
                          finding.severity === 'HIGH' ? 'bg-orange-900/50 text-orange-400' :
                          'bg-yellow-900/50 text-yellow-400'
                        }`}>
                          {finding.severity}
                        </span>
                        <h3 className="font-medium text-white">{finding.title}</h3>
                      </div>
                      <p className="text-sm text-slate-400">{finding.description}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs">
                    <div className="text-slate-500">
                      <span className="text-cyan-400">ISMS-P:</span> {finding.ismsControl}
                    </div>
                    <div className="text-slate-500">
                      <span className="text-cyan-400">ISO 27001:</span> {finding.isoControl}
                    </div>
                  </div>
                  <div className="mt-3 rounded bg-slate-800/50 p-3">
                    <p className="text-xs text-slate-400">
                      <span className="text-cyan-400 font-medium">조치 방법:</span> {finding.remediation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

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
              className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Download className="h-4 w-4" />
              PDF 보고서 다운로드
            </button>
          </div>
        </div>
      )}
    </div>
  );
}