'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { 
  Server, 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp,
  Clock,
  ArrowRight,
  FileText,
  X,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Download,
  Cpu,
  Lock
} from 'lucide-react';

interface DashboardStats {
  totalReports: number;
  criticalVulnerabilities: number;
  mediumVulnerabilities: number;
  complianceScore: number;
  recentReports: Array<{
    id: string;
    title: string;
    status: string;
    riskLevel: string;
    vulnCount: number;
    highCount: number;
    score: number;
    createdAt: string;
  }>;
}

interface ReportDetail {
  id: string;
  title: string;
  status: string;
  riskLevel: string;
  score: number;
  createdAt: string;
  results?: {
    executiveSummary?: {
      totalVulns: number;
      critical: number;
      high: number;
      medium: number;
      low: number;
      complianceScore: number;
      riskLevel: string;
    };
    vulnerabilities?: Array<{
      id: string;
      category: string;
      severity: string;
      title: string;
      description: string;
      remediation?: {
        priority: string;
        action: string;
      };
    }>;
    recommendations?: Array<{
      priority: string;
      action: string;
      impact: string;
    }>;
  };
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<DashboardStats>({
    totalReports: 0,
    criticalVulnerabilities: 0,
    mediumVulnerabilities: 0,
    complianceScore: 0,
    recentReports: [],
  });
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<ReportDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        setStats({
          totalReports: data.total || 0,
          criticalVulnerabilities: data.critical || 0,
          mediumVulnerabilities: data.medium || 0,
          complianceScore: data.complianceScore || 0,
          recentReports: data.reports || [],
        });
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const openReport = async (reportId: string) => {
    setDetailLoading(true);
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
        setSelectedReport({
          id: r.id,
          title: r.title || '보안 진단',
          status: r.status,
          riskLevel: r.riskLevel || 'MEDIUM',
          score: r.score || 0,
          createdAt: r.createdAt,
          results,
        });
      }
    } catch (err) {
      console.error('Failed to fetch report:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const userPlan = (session?.user as any)?.plan || 'FREE';
  const canUseAI = userPlan === 'STANDARD' || userPlan === 'PREMIUM';

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="grid gap-6 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            안녕하세요, {session?.user?.name || '사용자'}님
          </h1>
          <p className="mt-1 text-slate-400">보안 진단 현황을 확인하세요</p>
        </div>
        <div className="flex items-center gap-3">
          {(session?.user as any)?.role === 'ADMIN' || (session?.user as any)?.role === 'SUPER_ADMIN' ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              <Shield className="h-5 w-5" />
              관리자 페이지
            </Link>
          ) : null}
          <Link
            href="/diagnose"
            className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Server className="h-5 w-5" />
            새로운 진단 시작
          </Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">전체 진단 횟수</p>
              <p className="mt-2 text-3xl font-bold text-white">{stats.totalReports}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-900/30">
              <FileText className="h-6 w-6 text-cyan-400" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">crit 중요 취약점</p>
              <p className="mt-2 text-3xl font-bold text-red-500">{stats.criticalVulnerabilities}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-900/30">
              <AlertTriangle className="h-6 w-6 text-red-400" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">중간 취약점</p>
              <p className="mt-2 text-3xl font-bold text-yellow-500">{stats.mediumVulnerabilities}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-yellow-900/30">
              <Shield className="h-6 w-6 text-yellow-400" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">준수율</p>
              <p className="mt-2 text-3xl font-bold text-green-500">{stats.complianceScore}%</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-900/30">
              <TrendingUp className="h-6 w-6 text-green-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Link
          href="/diagnose"
          className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all hover:border-cyan-500"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-white">서버 진단 시작</h3>
              <p className="mt-1 text-sm text-slate-400">KISA 가이드 기반 보안 진단</p>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
          </div>
        </Link>

        {canUseAI ? (
          <Link
            href="/diagnose"
            className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all hover:border-cyan-500"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-white">AI 분석 보고서</h3>
                <p className="mt-1 text-sm text-slate-400">LLM 기반 취약점 해설</p>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
            </div>
          </Link>
        ) : (
          <Link
            href="/billing"
            className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all hover:border-cyan-500"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-white">STANDARD 업그레이드</h3>
                <p className="mt-1 text-sm text-slate-400">AI 분석 기능 이용하기</p>
              </div>
              <ArrowRight className="h-5 w-5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
            </div>
          </Link>
        )}

        <Link
          href="/documents"
          className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all hover:border-cyan-500"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-white">인증 문서</h3>
              <p className="mt-1 text-sm text-slate-400">ISMS-P 문서 작성</p>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
          </div>
        </Link>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">최근 진단 결과</h2>
          <Link href="/diagnose" className="text-sm text-cyan-400 hover:text-cyan-300">
            전체 보기
          </Link>
        </div>

        {stats.recentReports.length === 0 ? (
          <div className="py-12 text-center">
            <Server className="mx-auto h-12 w-12 text-slate-600" />
            <p className="mt-4 text-slate-400">진단 기록이 없습니다</p>
            <Link
              href="/diagnose"
              className="mt-4 inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300"
            >
              첫 번째 진단 시작하기
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {stats.recentReports.map((report) => (
              <div key={report.id}>
                <button
                  onClick={() => openReport(report.id)}
                  className="w-full flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/30 p-4 hover:border-cyan-700 transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      report.riskLevel === 'CRITICAL' || report.riskLevel === 'HIGH' ? 'bg-red-900/30' :
                      'bg-green-900/30'
                    }`}>
                      {report.riskLevel === 'CRITICAL' || report.riskLevel === 'HIGH' ? (
                        <AlertTriangle className="h-5 w-5 text-red-400" />
                      ) : (
                        <CheckCircle className="h-5 w-5 text-green-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-white">{report.title}</p>
                      <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                        <Clock className="h-3 w-3" />
                        {new Date(report.createdAt).toLocaleDateString('ko-KR')}
                        <span className="text-slate-600">|</span>
                        취약점 {report.vulnCount}건
                        <span className="text-slate-600">|</span>
                        점수 {report.score}점
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      report.status === 'COMPLETED' ? 'bg-green-900/30 text-green-400' :
                      'bg-yellow-900/30 text-yellow-400'
                    }`}>
                      {report.status === 'COMPLETED' ? '완료' : '분석중'}
                    </span>
                    <ExternalLink className="h-4 w-4 text-slate-500" />
                  </div>
                </button>

                {selectedReport?.id === report.id && (
                  <div className="mt-2 rounded-lg border border-cyan-800 bg-cyan-950/20 p-5">
                    {detailLoading ? (
                      <div className="flex items-center gap-3 text-slate-400">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
                        상세 조회 중...
                      </div>
                    ) : selectedReport.results ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-white">진단 상세 결과</h3>
                          <button onClick={() => setSelectedReport(null)} className="p-1 text-slate-400 hover:text-white">
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {selectedReport.results.executiveSummary && (
                          <div className="grid grid-cols-5 gap-3">
                            {[
                              { label: '전체', value: selectedReport.results.executiveSummary.totalVulns, color: 'text-white' },
                              { label: 'CRITICAL', value: selectedReport.results.executiveSummary.critical, color: 'text-red-400' },
                              { label: 'HIGH', value: selectedReport.results.executiveSummary.high, color: 'text-orange-400' },
                              { label: 'MEDIUM', value: selectedReport.results.executiveSummary.medium, color: 'text-yellow-400' },
                              { label: 'LOW', value: selectedReport.results.executiveSummary.low, color: 'text-slate-400' },
                            ].map((item) => (
                              <div key={item.label} className="rounded bg-slate-800/50 p-3 text-center">
                                <p className="text-xs text-slate-500">{item.label}</p>
                                <p className={`mt-1 text-lg font-bold ${item.color}`}>{item.value}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-slate-500">준수율:</span>
                          <span className="text-green-400 font-medium">
                            {selectedReport.results.executiveSummary?.complianceScore || selectedReport.score}%
                          </span>
                          <span className="text-slate-600 mx-1">|</span>
                          <span className="text-slate-500">위험도:</span>
                          <span className={`font-medium ${
                            (selectedReport.results.executiveSummary?.riskLevel || selectedReport.riskLevel) === 'CRITICAL' ? 'text-red-400' :
                            (selectedReport.results.executiveSummary?.riskLevel || selectedReport.riskLevel) === 'HIGH' ? 'text-orange-400' :
                            'text-yellow-400'
                          }`}>
                            {selectedReport.results.executiveSummary?.riskLevel || selectedReport.riskLevel}
                          </span>
                        </div>

                        <Link
                          href="/diagnose"
                          className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300"
                        >
                          <ExternalLink className="h-4 w-4" />
                          진단 페이지에서 전체 결과 보기
                        </Link>
                      </div>
                    ) : (
                      <div className="text-sm text-slate-400">
                        상세 결과 데이터가 없습니다. 진단 페이지에서 새로 분석해보세요.
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}