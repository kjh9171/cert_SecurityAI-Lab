'use client';
import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import Link from 'next/link';

interface Asset {
  id: string;
  name: string;
  type: string;
  address: string;
  os: string | null;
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
  findings: Record<string, unknown>[];
  aiAnalysis: string | null;
  createdAt: string;
}

const SCRIPTS: Record<string, { label: string; file: string; items: number }> = {
  SERVER: { label: 'Linux Server', file: 'secuaudit-server.sh', items: 647 },
  NETWORK: { label: 'Network Device', file: 'secuaudit-network.sh', items: 203 },
  DATABASE: { label: 'Database', file: 'secuaudit-database.sh', items: 312 },
  WEB: { label: 'Web Server', file: 'secuaudit-web.sh', items: 421 },
  CLOUD: { label: 'Cloud', file: 'secuaudit-cloud.sh', items: 289 },
  ENDPOINT: { label: 'Endpoint', file: 'secuaudit-endpoint.sh', items: 156 },
};

const STEPS = ['자산 선택', '스크립트 다운로드', '결과 업로드', 'AI 분석', '보고서'];

export default function Scan() {
  const [step, setStep] = useState(0);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedScan, setSelectedScan] = useState<ScanResult | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json') && !file.name.endsWith('.txt')) {
      setError('JSON 또는 TXT 파일만 업로드 가능합니다.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (selectedAsset) formData.append('assetId', selectedAsset.id);

      const res = await fetch('/api/scan/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        setSuccess('✅ 파일이 업로드되었습니다!');
        setSelectedScan(data.scan);
        setStep(3);
        setProgress(0);
        setAnalyzing(true);
      } else {
        setError(data.message || '업로드 실패');
      }
    } catch {
      setError('서버 오류');
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownloadScript = (assetType: string) => {
    const link = document.createElement('a');
    link.href = `/api/scan/script?type=${assetType}`;
    link.download = SCRIPTS[assetType]?.file || 'secuaudit-scan.sh';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
    setError('');
    setSuccess('');
  };

  const analysisMessage = progress < 25 ? '점검 아카이브 파싱 및 정합성 검증 중...'
    : progress < 50 ? 'KISA 기술적 가이드라인 제어 통제점 대조 중...'
    : progress < 75 ? '도출 약점 기반 취약항목 자동 등급화 분류 중...'
    : '종합 진단 보고서 데이터 파이프라인 마운팅 중...';

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">서버 진단</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">자산 선택 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서</p>
        </div>
        {step > 0 && (
          <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={resetScan}>
            처음으로
          </Button>
        )}
      </div>

      {/* Step indicator */}
      <div className="flex items-center justify-between gap-2 bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
        {STEPS.map((s, idx) => {
          const isDone = idx < step;
          const isActive = idx === step;
          return (
            <div key={idx} className="flex-1 flex items-center gap-2">
              <div className="flex flex-col items-center sm:flex-row gap-1.5">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  isDone ? 'bg-green-500 text-white' : isActive ? 'bg-brand-accent text-white ring-4 ring-brand-accent/20' : 'bg-gray-100 text-gray-400'
                }`}>
                  {isDone ? '✓' : idx + 1}
                </div>
                <span className={`text-xs font-bold ${isActive ? 'text-brand-accent' : isDone ? 'text-green-600' : 'text-gray-400'} hidden lg:inline`}>
                  {s}
                </span>
              </div>
              {idx < STEPS.length - 1 && <div className={`flex-1 h-0.5 ${idx < step ? 'bg-green-400' : 'bg-gray-100'}`} />}
            </div>
          );
        })}
      </div>

      {/* Step 0: Asset selection */}
      {step === 0 && (
        <Card>
          <h3 className="text-lg font-medium mb-4 text-neutral-textPrimary">진단 대상 자산 선택</h3>
          {assets.length > 0 ? (
            <div className="space-y-2">
              {assets.map((a) => (
                <button
                  key={a.id}
                  onClick={() => startDiagnosis(a)}
                  className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-brand-accent hover:bg-slate-50/50 transition text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🖥️</span>
                    <div>
                      <span className="text-sm font-bold text-neutral-textPrimary">{a.name}</span>
                      <p className="text-xs text-neutral-textSecondary">{a.os || 'OS 미등록'} • {a.address}</p>
                    </div>
                  </div>
                  <span className="text-brand-accent">→</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-neutral-textSecondary mb-4">등록된 자산이 없습니다.</p>
              <Link href="/assets">
                <Button variant="primary">자산 등록하러 가기</Button>
              </Link>
            </div>
          )}
        </Card>
      )}

      {/* Step 1: Script download */}
      {step === 1 && selectedAsset && (
        <Card>
          <h3 className="text-lg font-medium mb-2 text-neutral-textPrimary">스크립트 다운로드</h3>
          <p className="text-sm text-neutral-textSecondary mb-4">
            자산 <strong>{selectedAsset.name}</strong> ({selectedAsset.address})용 진단 스크립트를 다운로드하여 서버에서 실행하세요.
          </p>
          {SCRIPTS[selectedAsset.type] && (
            <div className="bg-slate-50 border border-gray-200 rounded-xl p-4 space-y-3 mb-4">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-neutral-textSecondary">지정 파일:</span>
                <span className="font-mono font-bold">{SCRIPTS[selectedAsset.type].file}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-neutral-textSecondary">점검 항목:</span>
                <span className="bg-brand-accent/10 text-brand-accent px-2 py-0.5 rounded font-bold">{SCRIPTS[selectedAsset.type].items}개</span>
              </div>
            </div>
          )}
          <div className="flex gap-3 flex-wrap">
            <Button variant="primary" onClick={() => handleDownloadScript(selectedAsset.type)}>
              📥 스크립트 다운로드
            </Button>
            <Button variant="secondary" onClick={() => setStep(2)}>
              결과 파일 업로드 →
            </Button>
          </div>
        </Card>
      )}

      {/* Step 2: Upload result */}
      {step === 2 && (
        <Card>
          <h3 className="text-lg font-medium mb-2 text-neutral-textPrimary">진단 결과 파일 업로드</h3>
          <p className="text-sm text-neutral-textSecondary mb-4">
            스크립트 실행 후 생성된 결과 파일을 업로드하세요.
          </p>
          <div
            className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-brand-accent transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
            onDrop={(e) => {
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
            />
            <div className="text-4xl mb-3">📤</div>
            <p className="text-sm text-neutral-textSecondary mb-2">
              클릭하거나 파일을 드래그하여 JSON/TXT 파일 선택
            </p>
            <Button variant="outline" isLoading={uploading} disabled={uploading}>
              파일 업로드
            </Button>
          </div>
          {error && <div className="mt-4 text-sm text-red-600 bg-red-50 p-3 rounded-lg">❌ {error}</div>}
          {success && <div className="mt-4 text-sm text-green-600 bg-green-50 p-3 rounded-lg">{success}</div>}
        </Card>
      )}

      {/* Step 3: AI Analysis */}
      {step === 3 && (
        <Card className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-brand-accent/10 text-brand-accent flex items-center justify-center mx-auto animate-spin mb-6">
            <span className="text-2xl">🔍</span>
          </div>
          <h3 className="text-lg font-bold text-neutral-textPrimary mb-2">{analysisMessage}</h3>
          <p className="text-sm text-neutral-textSecondary mb-6">AI가 진단 결과를 분석하고 있습니다...</p>
          <div className="max-w-md mx-auto space-y-2">
            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div className="bg-brand-accent h-2 rounded-full transition-all duration-100" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs font-mono text-neutral-textSecondary text-right">{progress}%</p>
          </div>
        </Card>
      )}

      {/* Step 4: Report */}
      {step === 4 && selectedScan && (
        <Card className="text-center py-10">
          <div className="w-16 h-16 rounded-full bg-green-50 text-green-500 flex items-center justify-center mx-auto mb-6">
            <span className="text-3xl">✅</span>
          </div>
          <h3 className="text-xl font-bold text-neutral-textPrimary mb-2">AI 분석 완료</h3>
          <p className="text-sm text-neutral-textSecondary mb-6">
            자산 <strong>{selectedAsset?.name}</strong> 분석이 완료되었습니다.
          </p>
          <div className="bg-slate-50 border border-gray-200 rounded-xl p-4 grid grid-cols-4 gap-4 max-w-md mx-auto mb-6">
            <div className="text-center">
              <div className="text-xl font-bold text-red-500">{selectedScan.critical}</div>
              <span className="text-xs text-neutral-textSecondary">치명</span>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-orange-500">{selectedScan.high}</div>
              <span className="text-xs text-neutral-textSecondary">높음</span>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-blue-500">{selectedScan.medium}</div>
              <span className="text-xs text-neutral-textSecondary">보통</span>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-green-500">{selectedScan.low}</div>
              <span className="text-xs text-neutral-textSecondary">낮음</span>
            </div>
          </div>
          <div className="flex gap-3 justify-center">
            <Link href="/reports">
              <Button variant="primary">📄 보고서 보기</Button>
            </Link>
            <Button variant="outline" onClick={resetScan}>새 진단 시작</Button>
          </div>
        </Card>
      )}

      {/* History */}
      {step === 0 && history.length > 0 && (
        <Card>
          <h3 className="text-lg font-medium mb-4 text-neutral-textPrimary">진단 이력</h3>
          <div className="space-y-2">
            {history.slice(0, 5).map((scan) => (
              <div key={scan.id} className="flex items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50">
                <span className="text-xl mr-3">📊</span>
                <div className="flex-1">
                  <p className="font-medium text-sm text-neutral-textPrimary">{scan.originalName}</p>
                  <p className="text-xs text-neutral-textSecondary">
                    {new Date(scan.createdAt).toLocaleDateString('ko-KR')}
                  </p>
                </div>
                {scan.score !== null && <span className="text-sm font-bold text-brand-primary mr-3">{scan.score}점</span>}
                <Badge level={scan.status === 'analyzed' ? 'low' : 'medium'}>
                  {scan.status === 'analyzed' ? '분석완료' : '대기중'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
