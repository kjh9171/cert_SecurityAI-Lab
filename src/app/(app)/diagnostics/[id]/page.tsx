'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';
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
  vulnerabilities: any[];
  openPorts: any;
  services: any;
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
  CRITICAL: { label: '치명', color: '#DC2626', bg: 'bg-red-900/20 text-red-300' },
  HIGH: { label: '높음', color: '#F97316', bg: 'bg-orange-900/20 text-orange-300' },
  MEDIUM: { label: '보통', color: '#EAB308', bg: 'bg-yellow-900/20 text-yellow-300' },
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
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-900/20 text-green-400">양호</span>;
      case 'FAIL':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-900/20 text-red-400">취약</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900/20 text-slate-400">N/A</span>;
    }
  };

  // Detail views
  if (selectedRemediation) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto p-6">
        <button onClick={() => setSelectedRemediation(null)} className="text-sm text-brand-accent hover:underline">
          ← 조치 권고사항으로 돌아가기
        </button>
        <Card>
          <div className="flex items-center gap-3 mb-4">
            <Badge variant={selectedRemediation.severity.toLowerCase() as 'critical' | 'high' | 'medium' | 'low'}>
              {SEVERITY_CONFIG[selectedRemediation.severity]?.label || selectedRemediation.severity}
            </Badge>
            <span className="text-text-secondary text-sm">#{selectedRemediation.priority}</span>
            <h2 className="text-xl font-bold text-brand-primary">{selectedRemediation.checkItemName}</h2>
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[10px] text-brand-accent font-mono">{selectedRemediation.checkItemCode}</span>
            <span className="text-[10px] text-slate-500">카테고리: {selectedRemediation.category}</span>
          </div>
          <div className="mb-6 p-4 bg-[--accent-red]/10 border border-[--accent-red]/30 rounded-lg">
            <p className="text-sm font-bold text-red-400 mb-1">영향도</p>
            <p className="text-sm text-red-300">{selectedRemediation.impact}</p>
          </div>
          <h3 className="text-sm font-bold text-text-primary mb-3">취약점 설명</h3>
          <p className="text-sm text-text-secondary mb-6">{selectedRemediation.description}</p>
          <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
            <span className="text-green-500">✅</span> 조치 권고사항
          </h3>
          <div className="bg-[--accent-green]/10 border border-[--accent-green]/30 p-4 rounded-lg text-sm whitespace-pre-wrap text-text-primary">
            {selectedRemediation.remediation}
          </div>
        </Card>
      </div>
    );
  }

  // Main view
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-brand-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-text-secondary">진단 결과를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="text-center py-12 px-8">
          <div className="text-4xl mb-4">⚠️</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">오류</h3>
          <p className="text-sm text-text-secondary mb-6">{error}</p>
          <Link href="/scan">
            <Button variant="primary">진단 페이지로 이동</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (!diagnostic) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="text-center py-12 px-8">
          <div className="text-4xl mb-4">🔍</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">진단 결과 없음</h3>
          <p className="text-sm text-text-secondary mb-6">해당 진단 결과를 찾을 수 없습니다.</p>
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

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">통합 진단 결과</h1>
          <p className="text-sm text-text-secondary mt-1">취약점 진단결과(평가)보고서 상세</p>
        </div>
        <div className="flex gap-2">
          <Link href={diagnostic ? `/api/reports?diagnosticId=${diagnostic.id}` : '#'}>
            <Button variant="primary" className="text-xs py-1.5 h-auto">📄 보고서 생성</Button>
          </Link>
          <Link href="/scan">
            <Button variant="outline" className="text-xs py-1.5 h-auto">← 진단 페이지</Button>
          </Link>
        </div>
      </div>

      {/* Diagnostic Info Card */}
      <Card>
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={diagnostic.status === 'completed' ? 'low' : 'medium'}>
                {diagnostic.status === 'completed' ? '진단완료' : diagnostic.status === 'PENDING' ? '대기중' : diagnostic.status}
              </Badge>
              {diagnostic.asset && (
                <Badge variant="neutral">
                  {ASSET_TYPE_LABELS[diagnostic.asset.type] || diagnostic.asset.type}
                </Badge>
              )}
            </div>
            <h2 className="text-lg font-bold text-text-primary">
              {diagnostic.hostname || diagnostic.asset?.name || '알 수 없는 호스트'}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
              <div>
                <p className="text-[10px] text-text-secondary">IP 주소</p>
                <p className="text-sm font-mono text-brand-accent">{diagnostic.ipAddress}</p>
              </div>
              {diagnostic.osInfo && (
                <div>
                  <p className="text-[10px] text-text-secondary">OS 정보</p>
                  <p className="text-sm text-text-primary">
                    {typeof diagnostic.osInfo === 'string'
                      ? diagnostic.osInfo
                      : (diagnostic.osInfo as any).osName
                        ? `${(diagnostic.osInfo as any).osName}${(diagnostic.osInfo as any).osVersion ? ` / ${(diagnostic.osInfo as any).osVersion}` : ''}`
                        : JSON.stringify(diagnostic.osInfo)}
                  </p>
                </div>
              )}
              {diagnostic.asset?.address && (
                <div>
                  <p className="text-[10px] text-text-secondary">주소</p>
                  <p className="text-sm text-text-primary">{diagnostic.asset.address}</p>
                </div>
              )}
              <div>
                <p className="text-[10px] text-text-secondary">진단 일시</p>
                <p className="text-sm text-text-primary">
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
          <div className="grid grid-cols-5 gap-3">
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-text-primary">{summary.totalItems}</p>
              <p className="text-[10px] text-text-secondary">전체 항목</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-green-400">{summary.passedItems}</p>
              <p className="text-[10px] text-text-secondary">양호</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-red-400">{summary.failedItems}</p>
              <p className="text-[10px] text-text-secondary">취약</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-amber-400">{summary.naItems}</p>
              <p className="text-[10px] text-text-secondary">N/A</p>
            </div>
            <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-cyan-400">{summary.complianceRate}%</p>
              <p className="text-[10px] text-text-secondary">준수율</p>
            </div>
          </div>

          {/* Score + Severity */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="flex flex-col items-center justify-center py-8">
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">보안 점수</h3>
              <div
                className="w-28 h-28 rounded-full flex flex-col items-center justify-center"
                style={{ border: `6px solid ${scoreColor}`, backgroundColor: `${scoreColor}10` }}
              >
                <span className="text-3xl font-extrabold" style={{ color: scoreColor }}>{score}</span>
                <span className="text-xs text-text-secondary">/ 100</span>
              </div>
              <p className="mt-4 text-xs text-text-secondary">
                {score >= 80 ? '양호' : score >= 60 ? '주의' : '위험'}
              </p>
              <p className="mt-2 text-[10px] text-text-secondary">
                준수율: {summary.complianceRate}%
              </p>
            </Card>

            <Card className="col-span-2">
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">취약점 분포</h3>
              {vulnCount > 0 ? (
                <div className="grid grid-cols-4 gap-4 mb-4">
                  {severityData.map((d) => (
                    <div key={d.name} className="text-center p-3 rounded-lg" style={{ backgroundColor: `${d.color}10` }}>
                      <div className="text-2xl font-bold" style={{ color: d.color }}>{d.value}</div>
                      <span className="text-xs text-text-secondary">{d.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-text-secondary">
                  모든 항목이 양호합니다.
                </div>
              )}
              <div className="border-t border-[--border-default] pt-3 mt-2">
                <div className="flex items-center justify-between text-xs text-text-secondary">
                  <span>점검 항목: {summary.totalItems}개</span>
                  <span>획득 점수: {summary.passedItems}/{summary.totalItems}</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Check Results Table - 진단 결과 항목 표시 */}
          <Card>
            <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">점검 항목별 진단 결과</h3>
            <p className="text-xs text-text-secondary mb-4">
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
                <div className="flex flex-wrap gap-3 mb-4">
                  <span className="text-xs px-3 py-1 bg-slate-800 rounded-full">
                    전체: <strong className="text-text-primary">{totalItems}</strong>개
                  </span>
                  <span className="text-xs px-3 py-1 bg-green-900/30 text-green-400 rounded-full">
                    양호: <strong>{passedItems}</strong>개
                  </span>
                  <span className="text-xs px-3 py-1 bg-red-900/30 text-red-400 rounded-full">
                    취약: <strong>{failedItems}</strong>개
                  </span>
                  <span className="text-xs px-3 py-1 bg-slate-700/50 text-slate-400 rounded-full">
                    N/A: <strong>{naItems}</strong>개
                  </span>
                  {uncheckedItems > 0 && (
                    <span className="text-xs px-3 py-1 bg-slate-700/50 text-slate-400 rounded-full">
                      미점검: <strong>{uncheckedItems}</strong>개
                    </span>
                  )}
                </div>
              );
            })()}

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[--bg-elevated] text-text-secondary">
                    <th className="px-3 py-2 text-left w-16">코드</th>
                    <th className="px-3 py-2 text-left">점검 항목</th>
                    <th className="px-3 py-2 text-center w-14">중요도</th>
                    <th className="px-3 py-2 text-center w-14">점수</th>
                    <th className="px-3 py-2 text-center w-20">진단 결과</th>
                    <th className="px-3 py-2 text-left">상세 설명 / 점검 기준</th>
                    <th className="px-3 py-2 text-center w-16">조치</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[--border-default]">
                  {(() => {
                    const kisaItems = getKisaItems();
                    const kisaMap = new Map<string, SecurityCheckItem>();
                    kisaItems.forEach((ki: SecurityCheckItem) => kisaMap.set(ki.id, ki));

                    const results = report.checkResults || [];
                    if (results.length === 0) {
                      return (
                        <tr>
                          <td colSpan={7} className="px-3 py-8 text-center text-text-secondary">
                            진단 결과 항목이 없습니다.
                          </td>
                        </tr>
                      );
                    }

                    return results.map((cr: CheckResult, idx: number) => {
                      const matchedKisa = kisaMap.get(cr.code);
                      const sev = (cr.severity || 'medium').toUpperCase();
                      const severityLabel = SEVERITY_CONFIG[sev]?.label || (sev === 'CRITICAL' || sev === 'HIGH' ? '높음' : sev === 'MEDIUM' ? '보통' : '낮음');
                      const severityBg = SEVERITY_CONFIG[cr.severity?.toUpperCase()]?.bg || 'bg-slate-900/20 text-slate-300';

                      return (
                        <tr key={cr.code || idx} className={`hover:bg-[--bg-hover] transition ${cr.result === 'PASS' ? 'bg-green-900/5' : cr.result === 'FAIL' ? 'bg-red-900/5' : ''}`}>
                          <td className="px-3 py-2 font-mono text-brand-accent text-[10px]">{cr.code}</td>
                          <td className="px-3 py-2">
                            <span className="font-medium text-text-primary">{cr.checkName}</span>
                            {cr.category && <span className="ml-1.5 text-[10px] text-slate-500">[{cr.category}]</span>}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${severityBg}`}>
                              {severityLabel}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-center font-mono text-text-secondary">{cr.score}/{cr.maxScore}</td>
                          <td className="px-3 py-2 text-center">
                            {getResultBadge(cr.result)}
                          </td>
                          <td className="px-3 py-2 text-text-secondary max-w-xs">
                            <p className="leading-relaxed line-clamp-2">
                              {cr.detail || (matchedKisa?.checkStandard || '')}
                            </p>
                            {cr.remediation && (
                              <details className="mt-1">
                                <summary className="text-[10px] text-brand-accent cursor-pointer hover:underline">조치 방법</summary>
                                <p className="text-[10px] text-text-secondary mt-1 font-mono bg-slate-800 p-2 rounded whitespace-pre-wrap">{cr.remediation}</p>
                              </details>
                            )}
                            {!cr.remediation && matchedKisa?.checkMethod && (
                              <details className="mt-1">
                                <summary className="text-[10px] text-brand-accent cursor-pointer hover:underline">점검 방법</summary>
                                <p className="text-[10px] text-text-secondary mt-1 font-mono bg-slate-800 p-2 rounded whitespace-pre-wrap">{matchedKisa.checkMethod}</p>
                              </details>
                            )}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {cr.remediation ? (
                              <span className="text-[10px] text-brand-accent cursor-help" title={cr.remediation}>📋</span>
                            ) : (
                              <span className="text-[10px] text-slate-600">-</span>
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
              <div className="mt-3 pt-3 border-t border-[--border-default] flex justify-between text-[10px] text-text-secondary">
                <span>준수율: {report.complianceRate}%</span>
                <span>보안 점수: {report.score}점 / 100점</span>
              </div>
            )}
          </Card>

          {/* Priority Remediations */}
          {report.remediationList && report.remediationList.length > 0 && (
            <Card>
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">우선 조치 권고사항</h3>
              <p className="text-xs text-text-secondary mb-4">
                취약 항목별 우선순위에 따라 정렬되었습니다. 항목을 클릭하면 상세 조치 방법을 확인할 수 있습니다.
              </p>
              <div className="space-y-3">
                {report.remediationList.map((item: RemediationItem) => (
                  <div
                    key={`${item.checkItemCode}-${item.priority}`}
                    className="flex items-start gap-3 p-3 border border-[--border-default] rounded-lg hover:bg-[--bg-hover] cursor-pointer transition"
                    onClick={() => setSelectedRemediation(item)}
                  >
                    <Badge variant={item.severity.toLowerCase() as 'critical' | 'high' | 'medium' | 'low'}>
                      {SEVERITY_CONFIG[item.severity]?.label || item.severity}
                    </Badge>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-text-secondary text-xs">#{item.priority}</span>
                        <span className="text-[10px] text-brand-accent font-mono">{item.checkItemCode}</span>
                        <p className="text-sm font-bold text-text-primary truncate">{item.checkItemName}</p>
                      </div>
                      <p className="text-xs text-text-secondary mt-1 line-clamp-2">{item.description}</p>
                      {item.category && (
                        <span className="text-[10px] text-slate-500 mt-1 inline-block">
                          카테고리: {item.category}
                        </span>
                      )}
                    </div>
                    <span className="text-brand-accent text-sm shrink-0">→</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {/* Fallback when no unified report */}
      {!report && (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">📋</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">통합 보고서 없음</h3>
          <p className="text-sm text-text-secondary mb-4">
            이 진단 결과에 대한 통합 취약점 진단 보고서가 아직 생성되지 않았습니다.
          </p>
          <p className="text-xs text-text-secondary mb-6">
            진단 상태: {diagnostic.status} | 취약점 데이터: {Array.isArray(diagnostic.vulnerabilities) ? diagnostic.vulnerabilities.length : 0}건
          </p>
          <Link href={`/reports`}>
            <Button variant="primary">보고서 페이지로 이동</Button>
          </Link>
        </Card>
      )}

      {/* Footer */}
      <div className="text-center text-[10px] text-text-secondary pb-8">
        <p>© 2026 CERT SecurityAI Lab - AI 기반 보안 자동 진단 플랫폼</p>
        <p>본 보고서는 자동 생성된 것이며, 최종 판단은 보안 전문가의 검토를 권장합니다.</p>
      </div>
    </div>
  );
}
