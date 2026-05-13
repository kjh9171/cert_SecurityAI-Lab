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
  FileText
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
    createdAt: string;
  }>;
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

  useEffect(() => {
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
    fetchStats();
  }, []);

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
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            안녕하세요, {session?.user?.name || '사용자'}님
          </h1>
          <p className="mt-1 text-slate-400">보안 진단 현황을 확인하세요</p>
        </div>
        <Link
          href="/diagnose"
          className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <Server className="h-5 w-5" />
          새로운 진단 시작
        </Link>
      </div>

      {/* Stats Cards */}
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

      {/* Quick Actions */}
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

      {/* Recent Reports */}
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
              <div
                key={report.id}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/30 p-4"
              >
                <div className="flex items-center gap-4">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    report.riskLevel === 'CRITICAL' ? 'bg-red-900/30' :
                    report.riskLevel === 'HIGH' ? 'bg-orange-900/30' :
                    'bg-green-900/30'
                  }`}>
                    {report.riskLevel === 'CRITICAL' ? (
                      <AlertTriangle className="h-5 w-5 text-red-400" />
                    ) : report.riskLevel === 'HIGH' ? (
                      <Shield className="h-5 w-5 text-orange-400" />
                    ) : (
                      <CheckCircle className="h-5 w-5 text-green-400" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-white">{report.title || '서버 보안 진단'}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <Clock className="h-3 w-3" />
                      {new Date(report.createdAt).toLocaleDateString('ko-KR')}
                    </div>
                  </div>
                </div>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  report.status === 'COMPLETED' ? 'bg-green-900/30 text-green-400' :
                  report.status === 'ANALYZING' ? 'bg-yellow-900/30 text-yellow-400' :
                  'bg-slate-700 text-slate-400'
                }`}>
                  {report.status === 'COMPLETED' ? '완료' :
                   report.status === 'ANALYZING' ? '분석중' : '대기중'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}