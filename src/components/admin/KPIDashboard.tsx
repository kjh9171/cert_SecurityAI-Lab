'use client';

import {
  UserStatsWidget,
  RevenueStatsWidget,
  SecurityStatsWidget,
  SupportStatsWidget,
  SystemStatsWidget,
} from './widgets';

export interface KPIDashboardProps {
  stats: {
    totalUsers: number;
    freeUsers: number;
    proUsers: number;
    enterpriseUsers: number;
    mrr: number;
    totalScans: number;
    avgScore?: number;
    critical?: number;
    high?: number;
    medium?: number;
    low?: number;
    pendingInquiries: number;
    answeredToday?: number;
    avgResponseTime?: string;
    activityCount24h?: number;
    activeSessions?: number;
  };
}

export default function KPIDashboard({ stats }: KPIDashboardProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <UserStatsWidget
        totalUsers={stats.totalUsers}
        freeUsers={stats.freeUsers}
        proUsers={stats.proUsers}
        enterpriseUsers={stats.enterpriseUsers}
      />
      <RevenueStatsWidget
        mrr={stats.mrr}
        proUsers={stats.proUsers}
        enterpriseUsers={stats.enterpriseUsers}
      />
      <SecurityStatsWidget
        totalScans={stats.totalScans}
        avgScore={stats.avgScore}
        critical={stats.critical}
        high={stats.high}
      />
      <SupportStatsWidget
        pendingInquiries={stats.pendingInquiries}
        answeredToday={stats.answeredToday}
        avgResponseTime={stats.avgResponseTime}
      />
      <SystemStatsWidget
        status="정상"
        activityCount24h={stats.activityCount24h}
        activeSessions={stats.activeSessions}
      />
    </div>
  );
}
