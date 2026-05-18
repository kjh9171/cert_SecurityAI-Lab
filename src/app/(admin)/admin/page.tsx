'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Users, 
  Server, 
  CreditCard, 
  FileText,
  AlertTriangle,
  TrendingUp,
  Clock,
  Target,
  Shield,
  ClipboardCheck,
  Activity,
  Eye,
  EyeOff,
  Database,
  Trash2,
} from 'lucide-react';

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalReports: number;
  pendingPayments: number;
  totalRevenue: number;
  recentLogs: Array<{
    id: string;
    level: string;
    message: string;
    createdAt: string;
  }>;
  controls: {
    total: number;
    statuses: number;
    avgImplRate: number;
    statusCounts: Record<string, number>;
  };
  gapAnalysis: {
    totalReports: number;
    latestScore: number | null;
    latestYear: number | null;
  };
  userImplRates: Array<{
    userId: string;
    name: string | null;
    email: string;
    rate: number;
    total: number;
  }>;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [mockVisible, setMockVisible] = useState(true);

  useEffect(() => {
    setMockVisible(localStorage.getItem('mock_data_visible') !== 'false');
  }, []);

  const handleToggleMock = useCallback(() => {
    const next = !mockVisible;
    setMockVisible(next);
    localStorage.setItem('mock_data_visible', String(next));
    window.dispatchEvent(new Event('storage'));
  }, [mockVisible]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/admin/stats');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading || !stats) {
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

  const statCards = [
    {
      title: '전체 사용자',
      value: stats.totalUsers,
      icon: Users,
      color: 'cyan',
      href: '/admin/users',
    },
    {
      title: '대기중 결제',
      value: stats.pendingPayments,
      icon: CreditCard,
      color: 'yellow',
      href: '/admin/payments',
    },
    {
      title: '전체 진단',
      value: stats.totalReports,
      icon: Server,
      color: 'green',
      href: '/admin/scripts',
    },
    {
      title: '총 수익',
      value: `₩${stats.totalRevenue.toLocaleString()}`,
      icon: TrendingUp,
      color: 'cyan',
      href: '/admin/payments',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">관리자 대시보드</h1>
        <p className="mt-1 text-slate-400">시스템 현황을 확인하세요</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        {statCards.map((stat, index) => (
          <Link
            key={index}
            href={stat.href}
            className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all hover:border-cyan-500"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">{stat.title}</p>
                <p className="mt-2 text-3xl font-bold text-white">{stat.value}</p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-lg bg-${
                stat.color === 'cyan' ? 'cyan' : stat.color === 'yellow' ? 'yellow' : 'green'
              }-900/30`}>
                <stat.icon className={`h-6 w-6 text-${
                  stat.color === 'cyan' ? 'cyan' : stat.color === 'yellow' ? 'yellow' : 'green'
                }-400`} />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ISMS-P 현황 */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="h-5 w-5 text-cyan-400" />
            <h3 className="font-semibold text-white">통제항목 현황</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">총 항목</span>
              <span className="text-white font-medium">{stats.controls.total}개</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">작성된 현황</span>
              <span className="text-white font-medium">{stats.controls.statuses}건</span>
            </div>
            <div className="pt-2 border-t border-slate-800">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-400">평균 이행률</span>
                <span className="text-cyan-400 font-bold">{stats.controls.avgImplRate}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800">
                <div 
                  className={`h-2 rounded-full transition-all ${
                    stats.controls.avgImplRate >= 80 ? 'bg-green-500' :
                    stats.controls.avgImplRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${stats.controls.avgImplRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center gap-3 mb-4">
            <Target className="h-5 w-5 text-cyan-400" />
            <h3 className="font-semibold text-white">갭분석 현황</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">총 보고서</span>
              <span className="text-white font-medium">{stats.gapAnalysis.totalReports}건</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">최신 분석 연도</span>
              <span className="text-white font-medium">{stats.gapAnalysis.latestYear || '-'}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">최신 점수</span>
              <span className={`font-bold ${
                (stats.gapAnalysis.latestScore || 0) >= 70 ? 'text-green-400' :
                (stats.gapAnalysis.latestScore || 0) >= 40 ? 'text-yellow-400' : 'text-red-400'
              }`}>{stats.gapAnalysis.latestScore || '-'}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center gap-3 mb-4">
            <ClipboardCheck className="h-5 w-5 text-cyan-400" />
            <h3 className="font-semibold text-white">상태별 분포</h3>
          </div>
          <div className="space-y-2">
            {['수립', '문서화', '이행', '모니터링', '개선'].map(status => (
              <div key={status} className="flex justify-between text-sm">
                <span className="text-slate-400">{status}</span>
                <span className="text-white font-medium">{stats.controls.statusCounts[status] || 0}건</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 사용자 이행율 TOP 10 */}
      {stats.userImplRates.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <Activity className="h-5 w-5 text-cyan-400" />
              사용자 이행율 TOP 10
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="px-4 py-2 text-left text-xs text-slate-400">순위</th>
                  <th className="px-4 py-2 text-left text-xs text-slate-400">사용자</th>
                  <th className="px-4 py-2 text-center text-xs text-slate-400">이행율</th>
                  <th className="px-4 py-2 text-center text-xs text-slate-400">진행 항목</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {stats.userImplRates.map((user, idx) => (
                  <tr key={user.userId} className="hover:bg-slate-800/20">
                    <td className="px-4 py-3 text-sm text-slate-400">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm text-white">{user.name || 'Unknown'}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-sm font-bold ${
                        user.rate >= 80 ? 'text-green-400' :
                        user.rate >= 50 ? 'text-yellow-400' : 'text-red-400'
                      }`}>{user.rate}%</span>
                    </td>
                    <td className="px-4 py-3 text-center text-sm text-slate-400">{user.total}건</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-3">
        <Link
          href="/admin/users"
          className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all hover:border-cyan-500"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-900/30">
              <Users className="h-6 w-6 text-cyan-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">유저 관리</h3>
              <p className="text-sm text-slate-400">사용자 조회 및 관리</p>
            </div>
          </div>
        </Link>

        <Link
          href="/admin/controls"
          className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all hover:border-cyan-500"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-900/30">
              <Shield className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">통제항목 관리</h3>
              <p className="text-sm text-slate-400">ISMS-P 통제항목 CRUD</p>
            </div>
          </div>
        </Link>

        <Link
          href="/admin/payments"
          className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all hover:border-cyan-500"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-yellow-900/30">
              <CreditCard className="h-6 w-6 text-yellow-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">결제 승인</h3>
              <p className="text-sm text-slate-400">계좌이체 승인/거절</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Mock Data Control */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-900/30">
              <Database className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Mock 데이터 관리</h3>
              <p className="text-xs text-slate-400">개발/테스트용 Mock 데이터를 숨기거나 표시합니다</p>
            </div>
          </div>
          <button
            onClick={handleToggleMock}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mockVisible
                ? 'bg-red-900/30 text-red-400 hover:bg-red-900/50'
                : 'bg-green-900/30 text-green-400 hover:bg-green-900/50'
            }`}
          >
            {mockVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {mockVisible ? 'Mock 데이터 숨기기' : 'Mock 데이터 보이기'}
          </button>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              try {
                fetch('/api/mock-data/delete', { method: 'DELETE' });
                alert('Mock 데이터가 삭제되었습니다 (재배포 시 복원됨)');
              } catch { alert('삭제 실패'); }
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/50 text-sm transition-colors"
          >
            <Trash2 className="h-4 w-4" /> Mock 데이터 초기화
          </button>
          <button
            onClick={() => {
              try {
                fetch('/api/mock-data/status').then(r => r.json()).then(d => {
                  alert(`Mock 데이터 현황\n자산: ${d.assets}개\nLinux: ${d.linux}개\nWindows: ${d.windows}개\nNetwork: ${d.network}개`);
                });
              } catch { alert('조회 실패'); }
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm transition-colors"
          >
            <Eye className="h-4 w-4" /> 현황 조회
          </button>
        </div>
      </div>

      {/* Recent Logs */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">최근 로그</h2>
          <Link href="/admin/logs" className="text-sm text-cyan-400 hover:text-cyan-300">
            전체 보기 →
          </Link>
        </div>

        {stats.recentLogs.length === 0 ? (
          <div className="py-8 text-center text-slate-400">
            로그가 없습니다.
          </div>
        ) : (
          <div className="space-y-3">
            {stats.recentLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/30 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    log.level === 'ERROR' ? 'bg-red-900/30 text-red-400' :
                    log.level === 'WARN' ? 'bg-yellow-900/30 text-yellow-400' :
                    'bg-blue-900/30 text-blue-400'
                  }`}>
                    {log.level}
                  </span>
                  <span className="text-sm text-slate-300">{log.message}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="h-3 w-3" />
                  {new Date(log.createdAt).toLocaleString('ko-KR')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
