import React, { useState, useEffect } from 'react';
import { dashboard, gap, assets } from '../services/api';
import { User } from '../App';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Props { user: User }

export default function DashboardPage({ user }: Props) {
  const [stats, setStats] = useState<any>(null);
  const [gapData, setGapData] = useState<any[]>([]);
  const [assetList, setAssetList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboard.stats(), gap.items(), assets.list()])
      .then(([s, g, a]) => { setStats(s); setGapData(g); setAssetList(a); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const gapYes = gapData.filter((i: any) => i.gap_status === 'YES').length;
  const gapPartial = gapData.filter((i: any) => i.gap_status === 'PARTIAL').length;
  const gapNo = gapData.filter((i: any) => i.gap_status === 'NO').length;
  const gapTotal = gapData.length;
  const complianceScore = gapTotal > 0 ? Math.round(((gapYes + gapPartial * 0.5) / (gapTotal - gapData.filter((i: any) => i.gap_status === 'NA').length || gapTotal)) * 100) : 0;

  const pieData = [
    { name: '이행 완료', value: gapYes, color: '#10B981' },
    { name: '부분 이행', value: gapPartial, color: '#F59E0B' },
    { name: '미이행', value: gapNo, color: '#EF4444' },
  ];

  const recentAssets = assetList.slice(0, 5);

  if (loading) return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">{Array(4).fill(0).map((_, i) => <div key={i} className="h-28 bg-gray-200 rounded-xl animate-pulse" />)}</div>
      <div className="grid grid-cols-2 gap-4">{Array(2).fill(0).map((_, i) => <div key={i} className="h-64 bg-gray-200 rounded-xl animate-pulse" />)}</div>
    </div>
  );

  const getScoreColor = (score: number) => score < 60 ? 'text-red-500' : score < 80 ? 'text-amber-500' : 'text-emerald-500';
  const getScoreBg = (score: number) => score < 60 ? 'from-red-500 to-red-600' : score < 80 ? 'from-amber-500 to-amber-600' : 'from-emerald-500 to-emerald-600';

  return (
    <div className="space-y-6">
      {/* 환영 메시지 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">안녕하세요, {user.name}님 👋</h1>
          <p className="text-gray-500 mt-1">오늘의 보안 현황을 확인하세요</p>
        </div>
        <div className="text-sm text-gray-400">
          {new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
        </div>
      </div>

      {/* 주요 통계 카드 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`bg-gradient-to-br ${getScoreBg(complianceScore)} rounded-xl p-5 text-white shadow-lg`}>
          <p className="text-sm font-medium text-white/80">ISMS-P 준수율</p>
          <p className={`text-4xl font-bold mt-2 ${getScoreColor(complianceScore)}`}>{complianceScore}%</p>
          <p className="text-xs text-white/60 mt-1">Gap 분석 기반</p>
        </div>
        
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2">
                <rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-500">등록 자산</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.assetCount || 0}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400">관리 대상 시스템</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2">
                <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-500">미이행 통제</p>
              <p className="text-2xl font-bold text-red-600">{gapNo}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400">조치 필요</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9333EA" strokeWidth="2">
                <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-500">통제항목</p>
              <p className="text-2xl font-bold text-gray-900">{gapTotal}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400">전체 ISMS-P 기준</p>
        </div>
      </div>

      {/* 차트 영역 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gap 분석 파이차트 */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-base font-bold text-gray-900 mb-4">Gap 분석 현황</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie 
                  data={pieData} 
                  cx="50%" 
                  cy="50%" 
                  innerRadius={60} 
                  outerRadius={90} 
                  dataKey="value" 
                  paddingAngle={3}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 최근 자산 상태 */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-base font-bold text-gray-900 mb-4">최근 자산 상태</h3>
          {recentAssets.length > 0 ? (
            <div className="space-y-3">
              {recentAssets.map((asset, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      asset.type === 'linux' ? 'bg-emerald-100' : asset.type === 'windows' ? 'bg-blue-100' : 'bg-amber-100'
                    }`}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={
                        asset.type === 'linux' ? '#059669' : asset.type === 'windows' ? '#2563EB' : '#D97706'
                      } strokeWidth="2">
                        <rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{asset.name}</p>
                      <p className="text-xs text-gray-500">{asset.ip_address}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {asset.score !== null && (
                      <span className={`text-sm font-bold ${
                        asset.score < 60 ? 'text-red-500' : asset.score < 80 ? 'text-amber-500' : 'text-emerald-500'
                      }`}>
                        {asset.score}점
                      </span>
                    )}
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      asset.status === 'done' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {asset.status === 'done' ? '완료' : '대기'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400">
              <p>등록된 자산이 없습니다</p>
            </div>
          )}
        </div>
      </div>

      {/* 빠른 작업 */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h3 className="text-base font-bold text-gray-900 mb-4">빠른 작업</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="p-4 bg-blue-50 rounded-xl text-center hover:bg-blue-100 transition">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mx-auto mb-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M12 5v14M5 12h14"/>
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-900">자산 등록</p>
          </button>
          <button className="p-4 bg-emerald-50 rounded-xl text-center hover:bg-emerald-100 transition">
            <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center mx-auto mb-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-900">진단 실행</p>
          </button>
          <button className="p-4 bg-amber-50 rounded-xl text-center hover:bg-amber-100 transition">
            <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center mx-auto mb-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-900">갭 분석</p>
          </button>
          <button className="p-4 bg-purple-50 rounded-xl text-center hover:bg-purple-100 transition">
            <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center mx-auto mb-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-900">보고서</p>
          </button>
        </div>
      </div>
    </div>
  );
}