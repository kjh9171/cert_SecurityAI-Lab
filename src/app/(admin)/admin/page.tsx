'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Users, 
  Server, 
  CreditCard, 
  FileText,
  AlertTriangle,
  TrendingUp,
  Clock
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
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    activeUsers: 0,
    totalReports: 0,
    pendingPayments: 0,
    totalRevenue: 0,
    recentLogs: [],
  });
  const [loading, setLoading] = useState(true);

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

        <Link
          href="/admin/logs"
          className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-all hover:border-cyan-500"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-900/30">
              <FileText className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold text-white">로그 확인</h3>
              <p className="text-sm text-slate-400">시스템 로그 조회</p>
            </div>
          </div>
        </Link>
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