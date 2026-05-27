'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';

interface ScanUpload {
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

interface SavedEval {
  itemId: string;
  result: 'PASS' | 'FAIL' | 'NA';
}

interface EvalSummary {
  total: number;
  passed: number;
  failed: number;
  na: number;
}

export default function ScanResults() {
  const [scans, setScans] = useState<ScanUpload[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedScan, setSelectedScan] = useState<ScanUpload | null>(null);
  const [evalItems, setEvalItems] = useState<SavedEval[]>([]);
  const [evalLoading, setEvalLoading] = useState(false);

  useEffect(() => {
    loadScans();
  }, []);

  const loadScans = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/scan');
      if (res.ok) {
        const data = await res.json();
        setScans(data.scans || []);
      }
    } catch {
      console.error('Failed to load scans');
    }
    setLoading(false);
  };

  const loadEvaluations = async () => {
    setEvalLoading(true);
    try {
      const res = await fetch('/api/checklist/save-evaluations');
      if (res.ok) {
        const data = await res.json();
        setEvalItems(data.items || []);
      }
    } catch {
      console.error('Failed to load evaluations');
    }
    setEvalLoading(false);
  };

  const handleViewDetails = async (scan: ScanUpload) => {
    setSelectedScan(scan);
    await loadEvaluations();
  };

  const getEvalSummary = (): EvalSummary => {
    const total = evalItems.length;
    const passed = evalItems.filter((e) => e.result === 'PASS').length;
    const failed = evalItems.filter((e) => e.result === 'FAIL').length;
    const na = evalItems.filter((e) => e.result === 'NA').length;
    return { total, passed, failed, na };
  };

  // Summary stats
  const totalScans = scans.length;
  const avgScore =
    totalScans > 0
      ? Math.round(
          scans.reduce((sum, s) => sum + (s.score || 0), 0) / totalScans
        )
      : 0;
  const totalCritical = scans.reduce((sum, s) => sum + s.critical, 0);
  const totalHigh = scans.reduce((sum, s) => sum + s.high, 0);
  const totalMedium = scans.reduce((sum, s) => sum + s.medium, 0);
  const totalLow = scans.reduce((sum, s) => sum + s.low, 0);

  if (selectedScan) {
    const evalSummary = getEvalSummary();
    const scoreColor =
      (selectedScan.score ?? 0) >= 80
        ? 'text-green-400'
        : (selectedScan.score ?? 0) >= 60
          ? 'text-amber-400'
          : 'text-red-400';

    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <button
          onClick={() => setSelectedScan(null)}
          className="text-sm text-brand-accent hover:underline"
        >
          ← 결과 내역으로 돌아가기
        </button>

        {/* Scan summary */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-brand-primary">
                {selectedScan.originalName}
              </h2>
              <p className="text-xs text-text-secondary mt-1">
                {new Date(selectedScan.createdAt).toLocaleDateString('ko-KR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/reports">
                <Button variant="outline" className="text-xs py-1.5 h-auto">
                  📄 보고서 보기
                </Button>
              </Link>
              <Link href="/scan">
                <Button variant="primary" className="text-xs py-1.5 h-auto">
                  🔄 새 진단
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-3">
            <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
              <p className={`text-2xl font-bold ${scoreColor}`}>
                {selectedScan.score ?? '-'}
              </p>
              <p className="text-[10px] text-text-secondary">보안 점수</p>
            </div>
            <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-red-400">
                {selectedScan.critical}
              </p>
              <p className="text-[10px] text-text-secondary">치명</p>
            </div>
            <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-orange-400">
                {selectedScan.high}
              </p>
              <p className="text-[10px] text-text-secondary">높음</p>
            </div>
            <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-yellow-400">
                {selectedScan.medium}
              </p>
              <p className="text-[10px] text-text-secondary">보통</p>
            </div>
            <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-blue-400">
                {selectedScan.low}
              </p>
              <p className="text-[10px] text-text-secondary">낮음</p>
            </div>
          </div>
        </Card>

        {/* Evaluated check items */}
        <Card>
          <h3 className="text-sm font-bold text-text-primary mb-3">
            보안 점검 항목 평가 결과
          </h3>
          {evalLoading ? (
            <div className="text-center py-8 text-text-secondary text-sm">
              평가 결과 로딩 중...
            </div>
          ) : evalItems.length > 0 ? (
            <div>
              <div className="grid grid-cols-4 gap-3 mb-4">
                <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-text-primary">
                    {evalSummary.total}
                  </p>
                  <p className="text-[10px] text-text-secondary">전체</p>
                </div>
                <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-green-400">
                    {evalSummary.passed}
                  </p>
                  <p className="text-[10px] text-text-secondary">양호</p>
                </div>
                <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-red-400">
                    {evalSummary.failed}
                  </p>
                  <p className="text-[10px] text-text-secondary">미흡</p>
                </div>
                <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-slate-400">
                    {evalSummary.na}
                  </p>
                  <p className="text-[10px] text-text-secondary">해당없음</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-800/60 text-text-secondary">
                      <th className="p-3 text-left">항목 ID</th>
                      <th className="p-3 text-center">결과</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {evalItems.map((item) => (
                      <tr
                        key={item.itemId}
                        className="hover:bg-slate-700/30 transition"
                      >
                        <td className="p-3 font-mono text-brand-accent text-[10px]">
                          {item.itemId}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              item.result === 'PASS'
                                ? 'bg-green-600 text-white'
                                : item.result === 'FAIL'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-slate-600 text-white'
                            }`}
                          >
                            {item.result === 'PASS'
                              ? '양호'
                              : item.result === 'FAIL'
                                ? '미흡'
                                : 'N/A'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-text-secondary mb-4">
                저장된 보안 점검 항목 평가 결과가 없습니다.
              </p>
              <p className="text-xs text-text-secondary">
                서버 진단 후 &apos;보안 점검 항목에 반영&apos;으로 평가 결과를
                저장하세요.
              </p>
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4 border-slate-700/50">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">결과 내역</h1>
          <p className="text-sm text-text-secondary mt-1">
            진단 결과와 보안 점검 항목 평가 결과를 확인합니다.
          </p>
        </div>
        <Link href="/scan">
          <Button variant="primary" className="text-xs py-1.5 h-auto">
            🔍 서버 진단
          </Button>
        </Link>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-text-primary">{totalScans}</p>
          <p className="text-[10px] text-text-secondary">총 진단</p>
        </div>
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-cyan-400">{avgScore}</p>
          <p className="text-[10px] text-text-secondary">평균 점수</p>
        </div>
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-red-400">{totalCritical}</p>
          <p className="text-[10px] text-text-secondary">총 치명</p>
        </div>
        <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-orange-400">{totalHigh}</p>
          <p className="text-[10px] text-text-secondary">총 높음</p>
        </div>
      </div>

      {/* Scan list */}
      {loading ? (
        <div className="text-center py-12 text-text-secondary">로딩 중...</div>
      ) : scans.length > 0 ? (
        <div className="space-y-3">
          {scans.map((scan) => {
            const scoreColor =
              (scan.score ?? 0) >= 80
                ? 'text-green-400 bg-green-900/20 border-green-900/30'
                : (scan.score ?? 0) >= 60
                  ? 'text-amber-400 bg-amber-900/20 border-amber-900/30'
                  : 'text-red-400 bg-red-900/20 border-red-900/30';

            return (
              <div
                key={scan.id}
                className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 hover:border-brand-accent/50 transition cursor-pointer"
                onClick={() => handleViewDetails(scan)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {/* Score circle */}
                    <div
                      className={`w-14 h-14 rounded-xl flex items-center justify-center border ${scoreColor}`}
                    >
                      <span className="text-lg font-bold">
                        {scan.score ?? '-'}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-sm text-text-primary">
                          {scan.originalName}
                        </h3>
                        <Badge
                          level={
                            scan.status === 'analyzed' ? 'low' : 'medium'
                          }
                        >
                          {scan.status === 'analyzed' ? '분석완료' : '대기중'}
                        </Badge>
                      </div>
                      <p className="text-xs text-text-secondary mt-1">
                        {new Date(scan.createdAt).toLocaleDateString(
                          'ko-KR',
                          {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          }
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {/* Severity mini bars */}
                    <div className="hidden sm:flex items-center gap-2 text-xs">
                      {scan.critical > 0 && (
                        <span className="text-red-400 font-bold">
                          C:{scan.critical}
                        </span>
                      )}
                      {scan.high > 0 && (
                        <span className="text-orange-400 font-bold">
                          H:{scan.high}
                        </span>
                      )}
                      {scan.medium > 0 && (
                        <span className="text-yellow-400 font-bold">
                          M:{scan.medium}
                        </span>
                      )}
                    </div>
                    <Link
                      href="/reports"
                      onClick={(e) => e.stopPropagation()}
                      className="text-brand-accent text-xs hover:underline"
                    >
                      보고서 →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">📋</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">
            진단 결과가 없습니다
          </h3>
          <p className="text-sm text-text-secondary mb-6">
            서버 진단을 수행하고 결과를 확인하세요.
          </p>
          <Link href="/scan">
            <Button variant="primary">서버 진단 하러가기</Button>
          </Link>
        </Card>
      )}
    </div>
  );
}
