'use client';
import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import Link from 'next/link';

interface VulnFinding {
  id: string;
  title: string;
  description: string;
  severity: string;
  recommendation: string;
}

interface DiagnosticData {
  id: string;
  ipAddress: string;
  hostname: string | null;
  osInfo: string | null;
  status: string;
  openPorts: string[] | null;
  services: string[] | null;
  vulnerabilities: VulnFinding[];
  asset: { name: string; type: string; address: string; os: string | null } | null;
  createdAt: string;
  updatedAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

interface EvalItem {
  id: string;
  checkId: string;
  originalSeverity: string;
  adjustedSeverity: string | null;
  complianceStatus: string | null;
  isCompleted: boolean;
  isVerified: boolean;
  remediationPlan: string | null;
  ownerName: string | null;
  dueDate: string | null;
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  COMPLETED: { label: '완료', color: 'text-green-400 bg-green-900/20 border-green-800/30' },
  RUNNING: { label: '진행중', color: 'text-yellow-400 bg-yellow-900/20 border-yellow-800/30' },
  FAILED: { label: '실패', color: 'text-red-400 bg-red-900/20 border-red-800/30' },
  PENDING: { label: '대기중', color: 'text-blue-400 bg-blue-900/20 border-blue-800/30' },
};

const SEVERITY_COLORS: Record<string, string> = {
  critical: '#DC2626',
  high: '#F97316',
  medium: '#EAB308',
  low: '#22C55E',
};

function SeverityBadge({ severity }: { severity: string }) {
  const s = severity.toLowerCase();
  const color = s === 'critical' ? 'text-red-400 bg-red-900/20 border-red-800/30'
    : s === 'high' ? 'text-orange-400 bg-orange-900/20 border-orange-800/30'
    : s === 'medium' ? 'text-yellow-400 bg-yellow-900/20 border-yellow-800/30'
    : 'text-green-400 bg-green-900/20 border-green-800/30';
  return <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${color}`}>{severity.toUpperCase()}</span>;
}

export default function DiagnosticDetail() {
  const params = useParams<{ id: string }>();
  const id = params?.id || '';
  const router = useRouter();
  const [diagnostic, setDiagnostic] = useState<DiagnosticData | null>(null);
  const [evaluations, setEvaluations] = useState<Record<string, EvalItem>>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'vulnerabilities' | 'ports'>('overview');
  const [expandedVulns, setExpandedVulns] = useState<Set<string>>(new Set());

  useEffect(() => {
    Promise.all([
      fetch(`/api/diagnostics?id=${id}`),
      fetch(`/api/evaluations?diagnosticId=${id}`),
    ]).then(async ([diagRes, evalRes]) => {
      if (diagRes.ok) {
        const data = await diagRes.json();
        setDiagnostic(data.diagnostic);
      }
      if (evalRes.ok) {
        const data = await evalRes.json();
        const evalMap: Record<string, EvalItem> = {};
        data.evaluations.forEach((ev: EvalItem) => { evalMap[ev.checkId] = ev; });
        setEvaluations(evalMap);
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  const vulns = diagnostic?.vulnerabilities || [];

  const severityStats = useMemo(() => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0 };
    vulns.forEach(v => {
      const s = v.severity.toLowerCase();
      if (s === 'critical') counts.critical++;
      else if (s === 'high') counts.high++;
      else if (s === 'medium') counts.medium++;
      else counts.low++;
    });
    return counts;
  }, [vulns]);

  const evalStats = useMemo(() => {
    let completed = 0, verified = 0;
    vulns.forEach(v => {
      const ev = evaluations[v.id];
      if (ev?.isCompleted) completed++;
      if (ev?.isVerified) verified++;
    });
    return { total: vulns.length, completed, verified, pending: vulns.length - completed };
  }, [vulns, evaluations]);

  const chartData = Object.entries(severityStats)
    .filter(([_, v]) => v > 0)
    .map(([key, value]) => ({
      name: key === 'critical' ? '치명' : key === 'high' ? '높음' : key === 'medium' ? '보통' : '낮음',
      value,
      color: SEVERITY_COLORS[key],
    }));

  const toggleVuln = (vid: string) => {
    setExpandedVulns(prev => {
      const next = new Set(prev);
      if (next.has(vid)) next.delete(vid);
      else next.add(vid);
      return next;
    });
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]"><p className="text-text-secondary">로딩 중...</p></div>;
  }

  if (!diagnostic) {
    return (
      <div className="text-center py-12">
        <p className="text-text-secondary mb-4">진단 정보를 찾을 수 없습니다.</p>
        <Button variant="primary" onClick={() => router.push('/dashboard/diagnostics')}>목록으로</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 rounded text-xs font-bold border ${STATUS_MAP[diagnostic.status]?.color || ''}`}>
              {STATUS_MAP[diagnostic.status]?.label || diagnostic.status}
            </span>
            <span className="text-xs text-text-secondary">생성: {new Date(diagnostic.createdAt).toLocaleString('ko-KR')}</span>
          </div>
          <h1 className="text-2xl font-bold text-[--text-primary]">
            {diagnostic.hostname || diagnostic.ipAddress}
          </h1>
          <p className="text-sm text-[--text-secondary] mt-1">
            IP: {diagnostic.ipAddress}
            {diagnostic.asset && ` · 자산: ${diagnostic.asset.name} (${diagnostic.asset.type})`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/dashboard/evaluations/${id}`}>
            <Button variant="primary">🔍 취약점 평가</Button>
          </Link>
          <Button variant="outline" onClick={() => router.push('/dashboard/diagnostics')}>목록</Button>
        </div>
      </div>

      {/* OS / Scan Info */}
      {diagnostic.osInfo && (
        <Card>
          <div className="flex items-center gap-6 text-sm">
            <div><span className="text-text-secondary">OS: </span><span className="text-text-primary">{diagnostic.osInfo}</span></div>
            {diagnostic.startedAt && <div><span className="text-text-secondary">시작: </span><span className="text-text-primary">{new Date(diagnostic.startedAt).toLocaleString('ko-KR')}</span></div>}
            {diagnostic.completedAt && <div><span className="text-text-secondary">완료: </span><span className="text-text-primary">{new Date(diagnostic.completedAt).toLocaleString('ko-KR')}</span></div>}
          </div>
        </Card>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">전체 취약점</p>
          <p className="text-3xl font-bold text-brand-primary">{vulns.length}</p>
        </Card>
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">치명</p>
          <p className="text-3xl font-bold text-[--accent-red]">{severityStats.critical}</p>
        </Card>
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">높음</p>
          <p className="text-3xl font-bold text-orange-400">{severityStats.high}</p>
        </Card>
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">평가완료</p>
          <p className="text-3xl font-bold text-[--accent-green]">{evalStats.completed}</p>
        </Card>
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">확인완료</p>
          <p className="text-3xl font-bold text-brand-accent">{evalStats.verified}</p>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {([
          { key: 'overview', label: '개요' },
          { key: 'vulnerabilities', label: `취약점 (${vulns.length})` },
          { key: 'ports', label: '포트/서비스' },
        ] as const).map(tab => (
          <Button
            key={tab.key}
            variant={activeTab === tab.key ? 'primary' : 'outline'}
            onClick={() => setActiveTab(tab.key)}
            className="text-xs"
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <h3 className="font-bold text-text-primary mb-4">심각도 분포</h3>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-text-secondary text-center py-8">취약점 데이터가 없습니다.</p>
            )}
            <div className="flex justify-center gap-4 mt-2">
              {chartData.map(d => (
                <div key={d.name} className="flex items-center gap-1 text-xs">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="text-text-secondary">{d.name} {d.value}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-bold text-text-primary mb-4">평가 현황</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">전체</span>
                <span className="text-sm font-bold text-text-primary">{evalStats.total}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">평가 완료</span>
                <span className="text-sm font-bold text-green-400">{evalStats.completed}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">미평가</span>
                <span className="text-sm font-bold text-red-400">{evalStats.pending}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">확인 완료</span>
                <span className="text-sm font-bold text-brand-accent">{evalStats.verified}</span>
              </div>
              <Link href={`/dashboard/evaluations/${id}`} className="block mt-4">
                <Button variant="primary" className="w-full">취약점 평가하기 →</Button>
              </Link>
            </div>
          </Card>
        </div>
      )}

      {/* Vulnerabilities Tab */}
      {activeTab === 'vulnerabilities' && (
        <div className="space-y-2">
          {vulns.length === 0 ? (
            <Card className="text-center py-8">
              <p className="text-text-secondary">취약점 데이터가 없습니다.</p>
            </Card>
          ) : (
            vulns.map((v, idx) => {
              const ev = evaluations[v.id];
              const isExpanded = expandedVulns.has(v.id);
              return (
                <Card key={v.id} className="overflow-hidden">
                  <button onClick={() => toggleVuln(v.id)} className="w-full text-left">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <span className="text-xs text-text-secondary w-6">{idx + 1}</span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-text-primary">{v.title}</span>
                            <SeverityBadge severity={v.severity} />
                            {ev?.isVerified && <Badge level="low">확인</Badge>}
                            {ev?.isCompleted && !ev?.isVerified && <Badge level="medium">평가</Badge>}
                          </div>
                          <p className="text-xs text-text-secondary mt-0.5 line-clamp-1">{v.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        {ev && (
                          <span className="text-[10px] text-text-secondary">
                            {ev.complianceStatus === 'compliant' ? '적합' :
                             ev.complianceStatus === 'partial' ? '부분' :
                             ev.complianceStatus === 'non_compliant' ? '부적합' : ''}
                          </span>
                        )}
                        <span className="text-text-secondary">{isExpanded ? '▲' : '▼'}</span>
                      </div>
                    </div>
                  </button>
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-[--border-default] space-y-3">
                      <div className="p-3 bg-[--bg-elevated] border border-[--border-default] rounded-lg">
                        <span className="text-[10px] font-bold text-text-secondary block mb-1">설명</span>
                        <p className="text-sm text-text-primary">{v.description}</p>
                      </div>
                      <div className="p-3 bg-[--bg-elevated] border border-[--border-default] rounded-lg">
                        <span className="text-[10px] font-bold text-text-secondary block mb-1">권장 조치</span>
                        <p className="text-sm text-text-primary">{v.recommendation}</p>
                      </div>
                      {ev && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          {ev.ownerName && (
                            <div className="p-2 bg-[--bg-elevated] rounded-lg text-center">
                              <span className="text-[10px] text-text-secondary block">담당자</span>
                              <span className="text-sm font-bold text-text-primary">{ev.ownerName}</span>
                            </div>
                          )}
                          {ev.dueDate && (
                            <div className="p-2 bg-[--bg-elevated] rounded-lg text-center">
                              <span className="text-[10px] text-text-secondary block">완료예정</span>
                              <span className="text-sm font-bold text-text-primary">{new Date(ev.dueDate).toLocaleDateString('ko-KR')}</span>
                            </div>
                          )}
                          <div className="p-2 bg-[--bg-elevated] rounded-lg text-center">
                            <span className="text-[10px] text-text-secondary block">조정심각도</span>
                            <span className="text-sm font-bold text-text-primary">{ev.adjustedSeverity || '없음'}</span>
                          </div>
                          <div className="p-2 bg-[--bg-elevated] rounded-lg text-center">
                            <span className="text-[10px] text-text-secondary block">준수상태</span>
                            <span className="text-sm font-bold text-text-primary">
                              {ev.complianceStatus === 'compliant' ? '적합' :
                               ev.complianceStatus === 'partial' ? '부분' :
                               ev.complianceStatus === 'non_compliant' ? '부적합' : '미평가'}
                            </span>
                          </div>
                        </div>
                      )}
                      <Link href={`/dashboard/evaluations/${id}`} className="text-brand-accent text-xs hover:underline">
                        평가 페이지로 이동 →
                      </Link>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Ports/Services Tab */}
      {activeTab === 'ports' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <h3 className="font-bold text-text-primary mb-4">열린 포트 ({diagnostic.openPorts?.length || 0})</h3>
            {diagnostic.openPorts && diagnostic.openPorts.length > 0 ? (
              <div className="space-y-1">
                {diagnostic.openPorts.map((port, idx) => (
                  <div key={idx} className="px-3 py-2 bg-[--bg-elevated] border border-[--border-default] rounded-lg text-sm text-text-primary font-mono">
                    {port}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-text-secondary text-sm">포트 정보가 없습니다.</p>
            )}
          </Card>
          <Card>
            <h3 className="font-bold text-text-primary mb-4">서비스 ({diagnostic.services?.length || 0})</h3>
            {diagnostic.services && diagnostic.services.length > 0 ? (
              <div className="space-y-1">
                {diagnostic.services.map((svc, idx) => (
                  <div key={idx} className="px-3 py-2 bg-[--bg-elevated] border border-[--border-default] rounded-lg text-sm text-text-primary">
                    {svc}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-text-secondary text-sm">서비스 정보가 없습니다.</p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
