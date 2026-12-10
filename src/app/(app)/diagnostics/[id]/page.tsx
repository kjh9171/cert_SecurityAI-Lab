'use client';

import { useState, useEffect } from 'react';
import { useParams } from '@/lib/router-navigation';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from '@/lib/router-link';
import { getAllItems as getKisaItems } from '@/data/unix-security-checklist';
import type { SecurityCheckItem } from '@/data/unix-security-checklist';

interface Asset {
  name: string;
  type: string;
  address: string;
  os: string;
}

interface Diagnostic {
  id: string;
  ipAddress: string;
  hostname: string | null;
  osInfo: string | null;
  status: string;
  score: number | null;
  vulnerabilities: unknown[];
  openPorts: unknown;
  services: unknown;
  asset: Asset | null;
  createdAt: string;
  completedAt: string | null;
}

interface CheckResult {
  id: string;
  code: string;
  category: string;
  checkName: string;
  severity: string;
  result: string;
  score: number;
  maxScore: number;
  detail?: string;
  remediation?: string;
}

interface RemediationItem {
  priority: number;
  checkItemCode: string;
  checkItemName: string;
  severity: string;
  category: string;
  description: string;
  remediation: string;
  impact: string;
}

interface UnifiedReport {
  reportId: string;
  title: string;
  targetName: string;
  assetType: string;
  score: number;
  complianceRate: number;
  severityCounts: { critical: number; high: number; medium: number; low: number };
  checkResults: CheckResult[];
  remediationList: RemediationItem[];
  totalItems: number;
  passedItems: number;
  failedItems: number;
  naItems: number;
}

const ASSET_TYPE_LABELS: Record<string, string> = {
  SERVER: '서버 (OS)',
  NETWORK: '네트워크',
  DATABASE: '데이터베이스',
  WEB: '웹/WAS',
  CLOUD: '클라우드',
  ENDPOINT: '엔드포인트',
};

const SEVERITY_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  CRITICAL: { label: '치명', color: '#DC2626', bg: 'bg-red-900/20 text-red-600' },
  HIGH: { label: '높음', color: '#F97316', bg: 'bg-orange-900/20 text-orange-600' },
  MEDIUM: { label: '보통', color: '#EAB308', bg: 'bg-yellow-900/20 text-yellow-700' },
  LOW: { label: '낮음', color: '#22C55E', bg: 'bg-green-900/20 text-green-300' },
};

export default function DiagnosticDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [diagnostic, setDiagnostic] = useState<Diagnostic | null>(null);
  const [unifiedReport, setUnifiedReport] = useState<UnifiedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRemediation, setSelectedRemediation] = useState<RemediationItem | null>(null);

  useEffect(() => {
    if (!id) return;
    loadDiagnostic();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per id; loadDiagnostic is recreated each render
  }, [id]);

  const loadDiagnostic = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/diagnostics?id=${id}`);
      if (!res.ok) {
        if (res.status === 404) throw new Error('진단 결과를 찾을 수 없습니다.');
        throw new Error('조회 중 오류가 발생했습니다.');
      }
      const data = await res.json();
      setDiagnostic(data.diagnostic);
      if (data.unifiedReport) {
        setUnifiedReport(data.unifiedReport);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류');
    }
    setLoading(false);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#22C55E';
    if (score >= 60) return '#F59E0B';
    return '#EF4444';
  };

  const getResultBadge = (result: string) => {
    switch (result) {
      case 'PASS':
        return <span className="border border-emerald-500/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-emerald-600">양호</span>;
      case 'FAIL':
        return <span className="border border-red-500/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-red-600">취약</span>;
      default:
        return <span className="border border-[#d9dde3] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#7d7d7d]">N/A</span>;
    }
  };

  // Detail views
  if (selectedRemediation) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 p-6 break-keep">
        <button onClick={() => setSelectedRemediation(null)} className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d] transition-colors hover:text-[#10b981]">
          ← 조치 권고사항으로 돌아가기
        </button>
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Badge variant={selectedRemediation.severity.toLowerCase() as 'critical' | 'high' | 'medium' | 'low'}>
              {SEVERITY_CONFIG[selectedRemediation.severity]?.label || selectedRemediation.severity}
            </Badge>
            <span className="font-mono text-[10px] text-[#888888]">#{selectedRemediation.priority}</span>
            <h2 className="text-lg font-semibold tracking-tight text-[#333333]">{selectedRemediation.checkItemName}</h2>
          </div>
          <div className="mb-4 flex items-center gap-2">
            <span className="font-mono text-[10px] text-[#666666]">{selectedRemediation.checkItemCode}</span>
            <span className="font-mono text-[10px] text-[#929292]">카테고리: {selectedRemediation.category}</span>
          </div>
          <div className="mb-6 border border-red-500/25 bg-red-500/[0.05] p-4">
            <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-red-600">영향도</p>
            <p className="text-[12px] leading-relaxed text-red-600">{selectedRemediation.impact}</p>
          </div>
          <h3 className="mb-3 text-[13px] font-semibold text-[#333333]">취약점 설명</h3>
          <p className="mb-6 text-[12px] leading-relaxed text-[#6b6b6b]">{selectedRemediation.description}</p>
          <h3 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-[#333333]">
            조치 권고사항
          </h3>
          <div className="whitespace-pre-wrap border border-emerald-500/25 bg-emerald-500/[0.05] p-4 text-[12px] leading-relaxed text-[#4a4a4a]">
            {selectedRemediation.remediation}
          </div>
        </Card>
      </div>
    );
  }

  // Main view
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#888888]">진단 결과를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Card className="px-8 py-12 text-center">
          <div className="mx-auto mb-4 h-8 w-8 border border-red-500/30" />
          <h3 className="mb-2 text-[15px] font-semibold text-[#333333]">오류</h3>
          <p className="mb-6 text-[11px] text-[#6b6b6b]">{error}</p>
          <Link href="/scan">
            <Button variant="primary">진단 페이지로 이동</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (!diagnostic) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Card className="px-8 py-12 text-center">
          <div className="mx-auto mb-4 h-8 w-8 border border-[#d9dde3]" />
          <h3 className="mb-2 text-[15px] font-semibold text-[#333333]">진단 결과 없음</h3>
          <p className="mb-6 text-[11px] text-[#6b6b6b]">해당 진단 결과를 찾을 수 없습니다.</p>
          <Link href="/scan">
            <Button variant="primary">진단 페이지로 이동</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const report = unifiedReport;
  const summary = report ? {
    score: report.score,
    complianceRate: report.complianceRate,
    critical: report.severityCounts.critical,
    high: report.severityCounts.high,
    medium: report.severityCounts.medium,
    low: report.severityCounts.low,
    totalItems: report.totalItems || report.checkResults.length,
    passedItems: report.passedItems || report.checkResults.filter((c: CheckResult) => c.result === 'PASS').length,
    failedItems: report.failedItems || report.checkResults.filter((c: CheckResult) => c.result === 'FAIL').length,
    naItems: report.naItems || report.checkResults.filter((c: CheckResult) => c.result === 'N/A').length,
  } : null;

  const score = summary?.score || diagnostic.score || 0;
  const scoreColor = getScoreColor(score);

  const vulnCount = (summary?.critical || 0) + (summary?.high || 0) + (summary?.medium || 0) + (summary?.low || 0);

  const severityData = [
    { name: '치명', value: summary?.critical || 0, color: '#DC2626' },
    { name: '높음', value: summary?.high || 0, color: '#F97316' },
    { name: '보통', value: summary?.medium || 0, color: '#EAB308' },
    { name: '낮음', value: summary?.low || 0, color: '#22C55E' },
  ];

  const osInfoText = (() => {
    const info: unknown = diagnostic.osInfo;
    if (typeof info === 'string') return info;
    if (info && typeof info === 'object') {
      const { osName, osVersion } = info as { osName?: string; osVersion?: string };
      if (osName) return `${osName}${osVersion ? ` / ${osVersion}` : ''}`;
    }
    return JSON.stringify(info);
  })();

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6 break-keep">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#737373]">
            <span aria-hidden className="inline-block h-[3px] w-[3px] bg-[#acacac]" />
            DIAGNOSTIC REPORT
          </p>
          <h1 className="text-[1.35rem] font-semibold leading-tight tracking-[-0.02em] text-[#333333]">통합 진단 결과</h1>
          <p className="mt-1 text-[11px] text-[#7d7d7d]">취약점 진단결과(평가)보고서 상세</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={diagnostic ? `/api/reports?diagnosticId=${diagnostic.id}` : '#'}>
            <Button variant="primary" size="sm">보고서 생성</Button>
          </Link>
          <Link href="/scan">
            <Button variant="outline" size="sm">← 진단 페이지</Button>
          </Link>
        </div>
      </div>

      {/* Diagnostic Info Card */}
      <Card>
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant={diagnostic.status === 'completed' ? 'low' : 'medium'}>
                {diagnostic.status === 'completed' ? '진단완료' : diagnostic.status === 'PENDING' ? '대기중' : diagnostic.status}
              </Badge>
              {diagnostic.asset && (
                <Badge variant="neutral">
                  {ASSET_TYPE_LABELS[diagnostic.asset.type] || diagnostic.asset.type}
                </Badge>
              )}
            </div>
            <h2 className="text-[15px] font-semibold text-[#333333]">
              {diagnostic.hostname || diagnostic.asset?.name || '알 수 없는 호스트'}
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">IP 주소</p>
                <p className="font-mono text-[12px] text-[#4a4a4a]">{diagnostic.ipAddress}</p>
              </div>
              {diagnostic.osInfo && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">OS 정보</p>
                  <p className="text-[12px] text-[#4a4a4a]">
                    {osInfoText}
                  </p>
                </div>
              )}
              {diagnostic.asset?.address && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">주소</p>
                  <p className="text-[12px] text-[#4a4a4a]">{diagnostic.asset.address}</p>
                </div>
              )}
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">진단 일시</p>
                <p className="text-[12px] text-[#4a4a4a]">
                  {new Date(diagnostic.createdAt).toLocaleDateString('ko-KR', {
                    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Unified Report Section */}
      {report && summary && (
        <>
          {/* Quick Stats Row */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="border border-[#e2e8f0] bg-white p-4 text-center">
              <p className="text-xl font-semibold tabular-nums text-[#333333]">{summary.totalItems}</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">전체 항목</p>
            </div>
            <div className="border border-[#e2e8f0] bg-white p-4 text-center">
              <p className="text-xl font-semibold tabular-nums text-emerald-600">{summary.passedItems}</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">양호</p>
            </div>
            <div className="border border-[#e2e8f0] bg-white p-4 text-center">
              <p className="text-xl font-semibold tabular-nums text-red-600">{summary.failedItems}</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">취약</p>
            </div>
            <div className="border border-[#e2e8f0] bg-white p-4 text-center">
              <p className="text-xl font-semibold tabular-nums text-amber-600">{summary.naItems}</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">N/A</p>
            </div>
            <div className="border border-[#e2e8f0] bg-white p-4 text-center">
              <p className="text-xl font-semibold tabular-nums text-[#333333]">{summary.complianceRate}%</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">준수율</p>
            </div>
          </div>

          {/* Score + Severity */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card className="flex flex-col items-center justify-center py-8">
              <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">보안 점수</h3>
              <div
                className="flex h-28 w-28 flex-col items-center justify-center rounded-full"
                style={{ border: `4px solid ${scoreColor}`, backgroundColor: `${scoreColor}10` }}
              >
                <span className="text-3xl font-semibold tabular-nums" style={{ color: scoreColor }}>{score}</span>
                <span className="font-mono text-[10px] text-[#888888]">/ 100</span>
              </div>
              <p className="mt-4 text-[11px] text-[#6b6b6b]">
                {score >= 80 ? '양호' : score >= 60 ? '주의' : '위험'}
              </p>
              <p className="mt-2 font-mono text-[10px] text-[#929292]">
                준수율: {summary.complianceRate}%
              </p>
            </Card>

            <Card className="md:col-span-2">
              <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">취약점 분포</h3>
              {vulnCount > 0 ? (
                <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {severityData.map((d) => (
                    <div key={d.name} className="border border-[#e2e8f0] p-3 text-center" style={{ backgroundColor: `${d.color}08` }}>
                      <div className="text-xl font-semibold tabular-nums" style={{ color: d.color }}>{d.value}</div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">{d.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-[11px] text-[#7d7d7d]">
                  모든 항목이 양호합니다.
                </div>
              )}
              <div className="mt-2 border-t border-[#e2e8f0] pt-3">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#888888]">
                  <span>점검 항목: {summary.totalItems}개</span>
                  <span>획득 점수: {summary.passedItems}/{summary.totalItems}</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Check Results Table - 진단 결과 항목 표시 */}
          <div className="border border-[#e2e8f0] bg-white">
            <div className="border-b border-[#e2e8f0] p-5">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">점검 항목별 진단 결과</h3>
              <p className="mt-2 text-[11px] leading-relaxed text-[#7d7d7d]">
                진단 결과 항목별 상세 내역입니다. 양호/취약 상태와 심각도를 한눈에 확인할 수 있습니다.
                {report.assetType === 'SERVER' && ' ISMS-P/KISA 기준 30개 항목과 매핑되어 표시됩니다.'}
              </p>

              {/* 전체 통계 요약 */}
              {(() => {
                const totalItems = report.totalItems || report.checkResults.length;
                const passedItems = report.passedItems || report.checkResults.filter((c: CheckResult) => c.result === 'PASS').length;
                const failedItems = report.failedItems || report.checkResults.filter((c: CheckResult) => c.result === 'FAIL').length;
                const naItems = report.naItems || report.checkResults.filter((c: CheckResult) => c.result === 'N/A').length;
                const uncheckedItems = totalItems - passedItems - failedItems - naItems;
                return (
                  <div className="mt-3 flex flex-wrap gap-2 font-mono text-[10px] uppercase tracking-[0.06em]">
                    <span className="border border-[#d9dde3] px-3 py-1 text-[#6b6b6b]">
                      전체: <strong className="text-[#4a4a4a]">{totalItems}</strong>개
                    </span>
                    <span className="border border-emerald-500/25 px-3 py-1 text-emerald-600">
                      양호: <strong>{passedItems}</strong>개
                    </span>
                    <span className="border border-red-500/25 px-3 py-1 text-red-600">
                      취약: <strong>{failedItems}</strong>개
                    </span>
                    <span className="border border-[#d9dde3] px-3 py-1 text-[#7d7d7d]">
                      N/A: <strong>{naItems}</strong>개
                    </span>
                    {uncheckedItems > 0 && (
                      <span className="border border-[#d9dde3] px-3 py-1 text-[#7d7d7d]">
                        미점검: <strong>{uncheckedItems}</strong>개
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="border-b border-[#e2e8f0]">
                    <th className="w-16 px-3 py-2.5 text-left font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-[#7d7d7d]">코드</th>
                    <th className="px-3 py-2.5 text-left font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-[#7d7d7d]">점검 항목</th>
                    <th className="w-14 px-3 py-2.5 text-center font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-[#7d7d7d]">중요도</th>
                    <th className="w-14 px-3 py-2.5 text-center font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-[#7d7d7d]">점수</th>
                    <th className="w-20 px-3 py-2.5 text-center font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-[#7d7d7d]">진단 결과</th>
                    <th className="px-3 py-2.5 text-left font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-[#7d7d7d]">상세 설명 / 점검 기준</th>
                    <th className="w-16 px-3 py-2.5 text-center font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-[#7d7d7d]">조치</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e8f0]">
                  {(() => {
                    const kisaItems = getKisaItems();
                    const kisaMap = new Map<string, SecurityCheckItem>();
                    kisaItems.forEach((ki: SecurityCheckItem) => kisaMap.set(ki.id, ki));

                    const results = report.checkResults || [];
                    if (results.length === 0) {
                      return (
                        <tr>
                          <td colSpan={7} className="px-3 py-8 text-center text-[11px] text-[#7d7d7d]">
                            진단 결과 항목이 없습니다.
                          </td>
                        </tr>
                      );
                    }

                    return results.map((cr: CheckResult, idx: number) => {
                      const matchedKisa = kisaMap.get(cr.code);
                      const sev = (cr.severity || 'medium').toUpperCase();
                      const severityLabel = SEVERITY_CONFIG[sev]?.label || (sev === 'CRITICAL' || sev === 'HIGH' ? '높음' : sev === 'MEDIUM' ? '보통' : '낮음');
                      const severityBg = SEVERITY_CONFIG[cr.severity?.toUpperCase()]?.bg || 'bg-[#f7f7f7] text-[#6b6b6b]';

                      return (
                        <tr key={cr.code || idx} className="transition-colors hover:bg-[#fafafa]">
                          <td className="px-3 py-2 font-mono text-[10px] text-[#666666]">{cr.code}</td>
                          <td className="px-3 py-2">
                            <span className="font-medium text-[#333333]">{cr.checkName}</span>
                            {cr.category && <span className="ml-1.5 font-mono text-[10px] text-[#929292]">[{cr.category}]</span>}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span className={`border border-[#e2e8f0] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] ${severityBg}`}>
                              {severityLabel}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-center font-mono text-[10px] tabular-nums text-[#6b6b6b]">{cr.score}/{cr.maxScore}</td>
                          <td className="px-3 py-2 text-center">
                            {getResultBadge(cr.result)}
                          </td>
                          <td className="max-w-xs px-3 py-2 text-[#6b6b6b]">
                            <p className="line-clamp-2 leading-relaxed">
                              {cr.detail || (matchedKisa?.checkStandard || '')}
                            </p>
                            {cr.remediation && (
                              <details className="mt-1">
                                <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.06em] text-[#737373] hover:text-[#10b981]">조치 방법</summary>
                                <p className="mt-1 whitespace-pre-wrap border border-[#e2e8f0] bg-[#fafafa] p-2 font-mono text-[10px] text-[#737373]">{cr.remediation}</p>
                              </details>
                            )}
                            {!cr.remediation && matchedKisa?.checkMethod && (
                              <details className="mt-1">
                                <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.06em] text-[#737373] hover:text-[#10b981]">점검 방법</summary>
                                <p className="mt-1 whitespace-pre-wrap border border-[#e2e8f0] bg-[#fafafa] p-2 font-mono text-[10px] text-[#737373]">{matchedKisa.checkMethod}</p>
                              </details>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {cr.remediation ? (
                              <span className="cursor-help text-[10px] text-[#737373]" title={cr.remediation}>문서</span>
                            ) : (
                              <span className="text-[10px] text-[#a6a6a6]">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
            {report.checkResults && report.checkResults.length > 0 && (
              <div className="flex justify-between border-t border-[#e2e8f0] px-5 py-3 font-mono text-[10px] text-[#888888]">
                <span>준수율: {report.complianceRate}%</span>
                <span>보안 점수: {report.score}점 / 100점</span>
              </div>
            )}
          </div>

          {/* Priority Remediations */}
          {report.remediationList && report.remediationList.length > 0 && (
            <Card>
              <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">우선 조치 권고사항</h3>
              <p className="mb-4 text-[11px] text-[#7d7d7d]">
                취약 항목별 우선순위에 따라 정렬되었습니다. 항목을 클릭하면 상세 조치 방법을 확인할 수 있습니다.
              </p>
              <div className="space-y-3">
                {report.remediationList.map((item: RemediationItem) => (
                  <div
                    key={`${item.checkItemCode}-${item.priority}`}
                    className="flex cursor-pointer items-start gap-3 border border-[#e2e8f0] p-3 transition-colors hover:bg-[#fafafa]"
                    onClick={() => setSelectedRemediation(item)}
                  >
                    <Badge variant={item.severity.toLowerCase() as 'critical' | 'high' | 'medium' | 'low'}>
                      {SEVERITY_CONFIG[item.severity]?.label || item.severity}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-[#888888]">#{item.priority}</span>
                        <span className="font-mono text-[10px] text-[#737373]">{item.checkItemCode}</span>
                        <p className="truncate text-[12px] font-medium text-[#4a4a4a]">{item.checkItemName}</p>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[#7d7d7d]">{item.description}</p>
                      {item.category && (
                        <span className="mt-1 inline-block font-mono text-[10px] text-[#929292]">
                          카테고리: {item.category}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[#888888]">→</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {/* Fallback when no unified report */}
      {!report && (
        <Card className="py-12 text-center">
          <div className="mx-auto mb-4 h-8 w-8 border border-[#d9dde3]" />
          <h3 className="mb-2 text-[15px] font-semibold text-[#333333]">통합 보고서 없음</h3>
          <p className="mb-4 text-[11px] text-[#6b6b6b]">
            이 진단 결과에 대한 통합 취약점 진단 보고서가 아직 생성되지 않았습니다.
          </p>
          <p className="mb-6 font-mono text-[10px] text-[#929292]">
            진단 상태: {diagnostic.status} | 취약점 데이터: {Array.isArray(diagnostic.vulnerabilities) ? diagnostic.vulnerabilities.length : 0}건
          </p>
          <Link href={`/reports`}>
            <Button variant="primary">보고서 페이지로 이동</Button>
          </Link>
        </Card>
      )}

      {/* Footer */}
      <div className="pb-8 text-center font-mono text-[10px] leading-relaxed text-[#9c9c9c]">
        <p>© 2026 CERT SecurityAI Lab - AI 기반 보안 자동 진단 플랫폼</p>
        <p>본 보고서는 자동 생성된 것이며, 최종 판단은 보안 전문가의 검토를 권장합니다.</p>
      </div>
    </div>
  );
}
