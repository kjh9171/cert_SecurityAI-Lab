'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';

interface Finding {
  title: string;
  severity: string;
  description: string;
  recommendation: string;
}

interface ScanResult {
  id: string;
  target: string;
  status: string;
  score: number | null;
  critical: number;
  high: number;
  medium: number;
  low: number;
  createdAt: string;
}

export default function Scan() {
  const [target, setTarget] = useState('');
  const [scanning, setScanning] = useState(false);
  const [currentScan, setCurrentScan] = useState<ScanResult | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [error, setError] = useState('');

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

  const handleScan = async () => {
    if (!target.trim()) {
      setError('대상을 입력해주세요.');
      return;
    }

    setScanning(true);
    setError('');
    setCurrentScan(null);
    setFindings([]);

    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: target.trim() }),
      });

      const data = await res.json();

      if (res.ok) {
        setCurrentScan(data.scan);
        setFindings(data.findings || []);
        loadHistory();
      } else {
        setError(data.message || '스캔에 실패했습니다.');
      }
    } catch {
      setError('서버 오류가 발생했습니다.');
    }
    setScanning(false);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <h1 className="text-2xl font-bold text-brand-primary">취약점 스캔</h1>
      </div>

      <Card>
        <h3 className="text-lg font-medium mb-4 text-neutral-textPrimary">새 스캔 시작</h3>
        <div className="flex gap-3">
          <Input
            label="대상 (IP 또는 도메인)"
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="example.com 또는 192.168.1.1"
            className="flex-1"
          />
          <div className="flex items-end">
            <Button variant="primary" onClick={handleScan} isLoading={scanning} disabled={scanning}>
              스캔 시작
            </Button>
          </div>
        </div>
        {error && (
          <div className="mt-4 text-sm text-status-critical bg-red-50 p-3 rounded-lg">
            {error}
          </div>
        )}
      </Card>

      {currentScan && (
        <Card className="text-center py-12 bg-white">
          <div className="relative w-32 h-32 mx-auto flex items-center justify-center rounded-full border-8 border-brand-accent bg-brand-accent/10 mb-6">
            <span className="text-4xl font-bold text-brand-primary">{currentScan.score}</span>
          </div>
          <h2 className="text-2xl font-bold text-neutral-textPrimary mb-2">
            {currentScan.target} 스캔 완료
          </h2>
          <p className="text-neutral-textSecondary mb-6">
            {new Date(currentScan.createdAt).toLocaleString('ko-KR')}
          </p>

          <div className="flex justify-center space-x-3 mb-8">
            <div className="text-center p-4 bg-red-50 rounded-lg border border-red-100">
              <Badge level="critical" className="mb-2">Critical</Badge>
              <div className="text-2xl font-bold text-status-critical">{currentScan.critical}</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-100">
              <Badge level="high" className="mb-2">High</Badge>
              <div className="text-2xl font-bold text-status-high">{currentScan.high}</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-100">
              <Badge level="medium" className="mb-2">Medium</Badge>
              <div className="text-2xl font-bold text-status-medium">{currentScan.medium}</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-100">
              <Badge level="low" className="mb-2">Low</Badge>
              <div className="text-2xl font-bold text-status-low">{currentScan.low}</div>
            </div>
          </div>
        </Card>
      )}

      {findings.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-brand-primary">발견된 취약점</h2>
          {findings.map((f, i) => (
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

      <Card>
        <h3 className="text-lg font-medium mb-4 text-neutral-textPrimary">스캔 이력</h3>
        {history.length > 0 ? (
          <div className="space-y-3">
            {history.map((scan) => (
              <div key={scan.id} className="flex items-center p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
                <span className="text-xl mr-3">🔍</span>
                <div className="flex-1">
                  <p className="font-medium text-sm text-neutral-textPrimary">{scan.target}</p>
                  <p className="text-xs text-neutral-textSecondary mt-0.5">
                    {new Date(scan.createdAt).toLocaleDateString('ko-KR')}
                  </p>
                </div>
                {scan.score !== null && (
                  <span className="text-sm font-bold text-brand-primary mr-3">{scan.score}점</span>
                )}
                <Badge level={scan.status === 'COMPLETED' ? 'low' : scan.status === 'FAILED' ? 'critical' : 'medium'}>
                  {scan.status}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-neutral-textSecondary">
            아직 스캔 이력이 없습니다.
          </div>
        )}
      </Card>
    </div>
  );
}
