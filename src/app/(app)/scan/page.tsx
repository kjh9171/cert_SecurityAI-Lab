'use client';
import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface Finding {
  title: string;
  severity: string;
  description: string;
  recommendation: string;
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
  findings: Finding[];
  createdAt: string;
}

export default function Scan() {
  const [uploading, setUploading] = useState(false);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [selectedScan, setSelectedScan] = useState<ScanResult | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/scan');
      if (res.ok) {
        const data = await res.json();
        setHistory(data.scans);
      }
    } catch {
      // silently fail
    }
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
    setSelectedScan(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/scan/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess('✅ 파일이 업로드되고 분석이 완료되었습니다!');
        setSelectedScan(data.scan);
        loadHistory();
      } else {
        setError(data.message || '업로드에 실패했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다.');
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownloadScript = (type: 'bash' | 'python') => {
    const link = document.createElement('a');
    link.href = `/api/scan/script?type=${type}`;
    link.download = type === 'bash' ? 'secuaudit-scan.sh' : 'secuaudit-scan.py';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <h1 className="text-2xl font-bold text-brand-primary">서버 진단 스캔</h1>
      </div>

      {/* 스크립트 다운로드 */}
      <Card>
        <h3 className="text-lg font-medium mb-4 text-neutral-textPrimary">1️⃣ 진단 스크립트 다운로드</h3>
        <p className="text-sm text-neutral-textSecondary mb-4">
          아래 스크립트를 다운로드하여 대상 서버에서 실행하세요. 스크립트는 포트, SSL, HTTP 보안 헤더 등을 자동으로 진단합니다.
        </p>
        <div className="flex gap-3">
          <Button variant="primary" onClick={() => handleDownloadScript('bash')}>
            📥 Bash 스크립트 다운로드
          </Button>
          <Button variant="secondary" onClick={() => handleDownloadScript('python')}>
            📥 Python 스크립트 다운로드
          </Button>
        </div>
        <div className="mt-4 bg-gray-50 p-4 rounded-lg text-sm text-neutral-textSecondary">
          <p className="font-medium mb-2">실행 방법:</p>
          <code className="block bg-gray-800 text-green-400 p-3 rounded text-xs overflow-x-auto">
            # Bash<br/>
            chmod +x secuaudit-scan.sh<br/>
            ./secuaudit-scan.sh example.com<br/><br/>
            # Python<br/>
            python3 secuaudit-scan.py example.com
          </code>
        </div>
      </Card>

      {/* 결과 파일 업로드 */}
      <Card>
        <h3 className="text-lg font-medium mb-4 text-neutral-textPrimary">2️⃣ 결과 파일 업로드</h3>
        <p className="text-sm text-neutral-textSecondary mb-4">
          스크립트 실행 후 생성된 <code className="bg-gray-100 px-2 py-0.5 rounded">secuaudit-result-*.txt</code> 또는 <code className="bg-gray-100 px-2 py-0.5 rounded">.json</code> 파일을 업로드하세요.
        </p>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-brand-accent transition-colors">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.txt"
            onChange={handleFileUpload}
            className="hidden"
            id="scan-file-upload"
          />
          <label htmlFor="scan-file-upload" className="cursor-pointer">
            <div className="text-4xl mb-3">📤</div>
            <p className="text-sm text-neutral-textSecondary mb-2">
              클릭하여 JSON/TXT 파일을 선택하거나 드래그 앤 드롭
            </p>
            <Button variant="outline" isLoading={uploading} disabled={uploading}>
              파일 업로드
            </Button>
          </label>
        </div>
        {error && (
          <div className="mt-4 text-sm text-status-critical bg-red-50 p-3 rounded-lg">
            ❌ {error}
          </div>
        )}
        {success && (
          <div className="mt-4 text-sm text-status-low bg-green-50 p-3 rounded-lg">
            {success}
          </div>
        )}
      </Card>

      {/* 선택된 스캔 결과 */}
      {selectedScan && selectedScan.score !== null && (
        <Card className="text-center py-12 bg-white">
          <div className="relative w-32 h-32 mx-auto flex items-center justify-center rounded-full border-8 border-brand-accent bg-brand-accent/10 mb-6">
            <span className="text-4xl font-bold text-brand-primary">{selectedScan.score}</span>
          </div>
          <h2 className="text-2xl font-bold text-neutral-textPrimary mb-2">
            {selectedScan.originalName} 분석 완료
          </h2>
          <p className="text-neutral-textSecondary mb-6">
            {new Date(selectedScan.createdAt).toLocaleString('ko-KR')}
          </p>

          <div className="flex justify-center space-x-3 mb-8">
            <div className="text-center p-4 bg-red-50 rounded-lg border border-red-100">
              <Badge level="critical" className="mb-2">Critical</Badge>
              <div className="text-2xl font-bold text-status-critical">{selectedScan.critical}</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-100">
              <Badge level="high" className="mb-2">High</Badge>
              <div className="text-2xl font-bold text-status-high">{selectedScan.high}</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-100">
              <Badge level="medium" className="mb-2">Medium</Badge>
              <div className="text-2xl font-bold text-status-medium">{selectedScan.medium}</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-100">
              <Badge level="low" className="mb-2">Low</Badge>
              <div className="text-2xl font-bold text-status-low">{selectedScan.low}</div>
            </div>
          </div>
        </Card>
      )}

      {selectedScan && selectedScan.findings && selectedScan.findings.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-brand-primary">발견된 취약점</h2>
          {selectedScan.findings.map((f, i) => (
            <Card key={i}>
              <div className="flex items-start justify-between mb-3">
                <h4 className="font-medium text-lg text-neutral-textPrimary">{f.title}</h4>
                <Badge level={
                  f.severity === 'critical' ? 'critical' :
                  f.severity === 'high' ? 'high' :
                  f.severity === 'medium' ? 'medium' : 'low'
                }>
                  {f.severity}
                </Badge>
              </div>
              <p className="text-sm text-neutral-textSecondary mb-3">{f.description}</p>
              <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                <p className="text-sm font-medium text-green-800">권장사항: {f.recommendation}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 스캔 이력 */}
      <Card>
        <h3 className="text-lg font-medium mb-4 text-neutral-textPrimary">진단 이력</h3>
        {history.length > 0 ? (
          <div className="space-y-3">
            {history.map((scan) => (
              <div
                key={scan.id}
                className="flex items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => setSelectedScan(scan)}
              >
                <span className="text-xl mr-3">📊</span>
                <div className="flex-1">
                  <p className="font-medium text-sm text-neutral-textPrimary">{scan.originalName}</p>
                  <p className="text-xs text-neutral-textSecondary mt-0.5">
                    {new Date(scan.createdAt).toLocaleDateString('ko-KR')}
                  </p>
                </div>
                {scan.score !== null && (
                  <span className="text-sm font-bold text-brand-primary mr-3">{scan.score}점</span>
                )}
                <Badge level={scan.status === 'analyzed' ? 'low' : scan.status === 'failed' ? 'critical' : 'medium'}>
                  {scan.status === 'analyzed' ? '분석완료' : scan.status === 'failed' ? '실패' : '대기중'}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-neutral-textSecondary">
            아직 진단 이력이 없습니다. 스크립트를 다운로드하여 실행 후 결과 파일을 업로드하세요.
          </div>
        )}
      </Card>
    </div>
  );
}
