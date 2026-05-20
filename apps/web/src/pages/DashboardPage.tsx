import React, { useState, useEffect } from 'react';
import { dashboard, gap } from '../services/api';
import { User } from '../App';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Props { user: User }

export default function DashboardPage({ user }: Props) {
  const [stats, setStats] = useState<any>(null);
  const [gapData, setGapData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboard.stats(), gap.items()])
      .then(([s, g]) => { setStats(s); setGapData(g); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="animate-pulse space-y-4">{Array(4).fill(0).map((_, i) => <div key={i} className="h-32 bg-gray-200 rounded-xl" />)}</div>;

  const gapYes = gapData.filter((i: any) => i.gap_status === 'YES').length;
  const gapPartial = gapData.filter((i: any) => i.gap_status === 'PARTIAL').length;
  const gapNo = gapData.filter((i: any) => i.gap_status === 'NO').length;
  const gapTotal = gapData.length;
  const complianceScore = gapTotal > 0 ? Math.round(((gapYes + gapPartial * 0.5) / (gapTotal - gapData.filter((i: any) => i.gap_status === 'NA').length)) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">대시보드</h1>
          <p className="text-sm text-gray-500">안녕하세요, {user.name}님. 오늘의 보안 현황입니다.</p>
        </div>
        <span className="text-xs text-gray-400 font-mono">{new Date().toLocaleDateString('ko-KR')}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-5 text-white shadow-lg">
          <p className="text-sm font-medium text-blue-100">등록 자산</p>
          <p className="text-3xl font-bold mt-1">{stats?.assetCount || 0}</p>
          <p className="text-xs text-blue-200 mt-1">관리 대상 시스템</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-5 text-white shadow-lg">
          <p className="text-sm font-medium text-emerald-100">ISMS-P 준수율</p>
          <p className={`text-3xl font-bold mt-1 ${complianceScore < 60 ? 'text-red-300' : complianceScore < 80 ? 'text-amber-300' : 'text-emerald-200'}`}>
            {complianceScore}%
          </p>
          <p className="text-xs text-emerald-200 mt-1">Gap 분석 기반</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-5 text-white shadow-lg">
          <p className="text-sm font-medium text-amber-100">Gap 미이행</p>
          <p className="text-3xl font-bold mt-1">{gapNo}</p>
          <p className="text-xs text-amber-200 mt-1">조치 필요 통제항목</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white shadow-lg">
          <p className="text-sm font-medium text-purple-100">통제항목</p>
          <p className="text-3xl font-bold mt-1">{gapTotal}</p>
          <p className="text-xs text-purple-200 mt-1">전체 ISMS-P 기준</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 mb-4">Gap 분석 현황</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[
                  { name: '이행 완료', value: gapYes, color: '#10B981' },
                  { name: '부분 이행', value: gapPartial, color: '#F59E0B' },
                  { name: '미이행', value: gapNo, color: '#EF4444' }
                ]} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                  {[{ name: '이행 완료', color: '#10B981' }, { name: '부분 이행', color: '#F59E0B' }, { name: '미이행', color: '#EF4444' }].map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v: number, n: string) => [`${v}건`, n]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 mb-4">최근 진단 이력</h3>
          {stats?.recentAudits?.length > 0 ? (
            <div className="space-y-3">
              {stats.recentAudits.map((audit: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{audit.name}</p>
                    <p className="text-xs text-gray-500">{new Date(audit.completed_at).toLocaleDateString('ko-KR')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {audit.critical_count > 0 && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">C:{audit.critical_count}</span>}
                    {audit.high_count > 0 && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded font-bold">H:{audit.high_count}</span>}
                    <span className={`text-sm font-bold ${audit.score < 60 ? 'text-red-500' : audit.score < 80 ? 'text-amber-500' : 'text-emerald-500'}`}>
                      {audit.score}점
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-8">진단 이력이 없습니다.</p>
          )}
        </div>
      </div>
    </div>
  );
}
