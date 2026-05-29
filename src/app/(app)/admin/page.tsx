'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import KPIDashboard from '@/components/admin/KPIDashboard';

interface Stats {
  totalUsers: number; freeUsers: number; proUsers: number; enterpriseUsers: number;
  totalScans: number; totalChecklists: number; totalGapAnalyses: number;
  totalInquiries: number; pendingInquiries: number; totalNotices: number;
  totalManuals: number; totalReports: number; mrr: number;
}

interface OverviewData {
  totalUsers: number; freeUsers: number; proUsers: number; enterpriseUsers: number;
  totalAssets: number; totalDiagnostics: number; totalScans: number;
  mrr: number; totalGapAnalyses: number; totalManuals: number;
  totalReports: number; totalInquiries: number; pendingInquiries: number;
  totalNotices: number; recentActivity: any[]; recentNotifications: any[];
  adminActivities: any[];
}

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activitySubTab, setActivitySubTab] = useState('all');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, overviewRes] = await Promise.all([
        fetch('/api/admin?tab=overview'),
        fetch('/api/admin?tab=overview'),
      ]);
      if (statsRes.ok) { const d = await statsRes.json(); setStats(d.stats); }
      if (overviewRes.ok) { const d = await overviewRes.json(); setOverviewData(d.overview); }
    } catch {}
    setLoading(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cyan-400">관리자 대시보드</h1>

      {/* KPI Widgets */}
      {stats && (
        <KPIDashboard stats={{
          totalUsers: stats.totalUsers,
          freeUsers: stats.freeUsers,
          proUsers: stats.proUsers,
          enterpriseUsers: stats.enterpriseUsers,
          mrr: stats.mrr,
          totalScans: stats.totalScans,
          pendingInquiries: stats.pendingInquiries,
        }} />
      )}

      {/* Recent Activity */}
      <Card>
        <h3 className="text-sm font-bold mb-3 text-slate-300">최근 활동 내역</h3>
        <div className="flex gap-1 mb-4 border-b border-slate-700 pb-2">
          {[
            { id: 'all', label: '전체 활동', count: (overviewData?.recentActivity || []).length },
            { id: 'notifications', label: '알림 내역', count: (overviewData?.recentNotifications || []).length },
            { id: 'admin', label: '관리자 활동', count: (overviewData?.adminActivities || []).length },
          ].map((sub) => (
            <button key={sub.id} onClick={() => setActivitySubTab(sub.id)}
              className={`px-3 py-1.5 rounded text-[11px] font-bold transition ${activitySubTab === sub.id ? 'bg-cyan-500/20 text-cyan-300 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}>
              {sub.label} ({sub.count})
            </button>
          ))}
        </div>
        {activitySubTab === 'all' && (
          overviewData?.recentActivity && overviewData.recentActivity.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                  <tr>
                    <th className="px-3 py-2">사용자</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">내용</th>
                    <th className="px-3 py-2">일시</th>
                  </tr>
                </thead>
                <tbody>
                  {overviewData.recentActivity.slice(0, 20).map((log: any, idx: number) => (
                    <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                      <td className="px-3 py-2 text-slate-300">{log.user?.name || log.user?.email || '-'}</td>
                      <td className="px-3 py-2"><Badge level={log.type === 'LOGIN' ? 'low' : log.type === 'ADMIN_ACTION' ? 'high' : 'medium'}>{log.type}</Badge></td>
                      <td className="px-3 py-2 text-slate-400 max-w-[200px] truncate">{log.action || '-'}</td>
                      <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString('ko-KR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-slate-500 text-center py-4">최근 활동이 없습니다.</p>
        )}
        {activitySubTab === 'notifications' && (
          overviewData?.recentNotifications && overviewData.recentNotifications.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                  <tr><th className="px-3 py-2">수신자</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">제목</th><th className="px-3 py-2">일시</th></tr>
                </thead>
                <tbody>
                  {overviewData.recentNotifications.slice(0, 20).map((n: any, idx: number) => (
                    <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                      <td className="px-3 py-2 text-slate-300">{n.user?.name || n.user?.email || '-'}</td>
                      <td className="px-3 py-2"><Badge level="neutral">{n.type}</Badge></td>
                      <td className="px-3 py-2 text-slate-200 max-w-[150px] truncate">{n.title || '-'}</td>
                      <td className="px-3 py-2 text-slate-500">{new Date(n.createdAt).toLocaleString('ko-KR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-slate-500 text-center py-4">알림 내역이 없습니다.</p>
        )}
        {activitySubTab === 'admin' && (
          overviewData?.adminActivities && overviewData.adminActivities.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-800/50 border-b border-slate-700">
                  <tr><th className="px-3 py-2">관리자</th><th className="px-3 py-2">유형</th><th className="px-3 py-2">내용</th><th className="px-3 py-2">일시</th></tr>
                </thead>
                <tbody>
                  {overviewData.adminActivities.slice(0, 20).map((log: any, idx: number) => (
                    <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                      <td className="px-3 py-2 text-red-300 font-medium">{log.user?.name || log.user?.email || '-'}</td>
                      <td className="px-3 py-2"><Badge level={log.type === 'ADMIN_ACTION' ? 'high' : 'neutral'}>{log.type}</Badge></td>
                      <td className="px-3 py-2 text-slate-200 max-w-[200px] truncate">{log.action || '-'}</td>
                      <td className="px-3 py-2 text-slate-500">{new Date(log.createdAt).toLocaleString('ko-KR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-slate-500 text-center py-4">관리자 활동 내역이 없습니다.</p>
        )}
      </Card>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <a href="/admin/users" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
          <p className="text-sm font-bold text-white">회원 관리</p>
          <p className="text-[10px] text-slate-400 mt-1">{stats?.totalUsers || 0}명</p>
        </a>
        <a href="/admin/scans" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
          <p className="text-sm font-bold text-white">서버진단</p>
          <p className="text-[10px] text-slate-400 mt-1">{stats?.totalScans || 0}건</p>
        </a>
        <a href="/admin/inquiries" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
          <p className="text-sm font-bold text-white">문의사항</p>
          <p className="text-[10px] text-slate-400 mt-1">{stats?.pendingInquiries || 0}건 대기</p>
        </a>
        <a href="/admin/notices" className="block p-4 bg-slate-800 border border-slate-700 rounded-xl hover:border-cyan-500/50 hover:bg-slate-700/50 transition-all">
          <p className="text-sm font-bold text-white">공지사항</p>
          <p className="text-[10px] text-slate-400 mt-1">{stats?.totalNotices || 0}건</p>
        </a>
      </div>
    </div>
  );
}
