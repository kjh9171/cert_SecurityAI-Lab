'use client';

import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CheckCircle, AlertTriangle, Clock, FileText, ArrowRight } from 'lucide-react';

interface DashboardData {
  totalReports: number;
  totalGaps: number;
  completedActions: number;
  pendingActions: number;
  riskDistribution: { name: string; value: number; color: string }[];
  statusDistribution: { name: string; value: number }[];
  recentReports: { id: string; title: string; year: number; gapCount: number; createdAt: string }[];
}

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e'];

export default function GapAnalysisDashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Mock data - 실제 구현 시 API 호출
      const mockData: DashboardData = {
        totalReports: 12,
        totalGaps: 23,
        completedActions: 15,
        pendingActions: 8,
        riskDistribution: [
          { name: 'CRITICAL', value: 2, color: '#ef4444' },
          { name: 'HIGH', value: 8, color: '#f97316' },
          { name: 'MEDIUM', value: 7, color: '#eab308' },
          { name: 'LOW', value: 6, color: '#22c55e' },
        ],
        statusDistribution: [
          { name: '준수', value: 45 },
          { name: '비준수', value: 23 },
          { name: '부분적', value: 12 },
          { name: '해당없음', value: 5 },
        ],
        recentReports: [
          { id: '1', title: '2026 년도 ISMS-P Gap Analysis', year: 2026, gapCount: 5, createdAt: '2026-01-15' },
          { id: '2', title: '2025 년도 ISMS-P Gap Analysis', year: 2025, gapCount: 8, createdAt: '2025-12-20' },
          { id: '3', title: '2025 년도 상반기 Gap Analysis', year: 2025, gapCount: 10, createdAt: '2025-06-30' },
        ],
      };

      setDashboardData(mockData);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">대시보드 로딩 중...</p>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">대시보드 데이터를 불러올 수 없습니다.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* 헤더 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Gap Analysis 대시보드</h1>
          <p className="text-gray-600">ISMS-P 인증 준비 현황을 한눈에 확인하세요.</p>
        </div>

        {/* 요약 카드 */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <FileText className="w-6 h-6 text-blue-600" />
              <p className="text-sm text-gray-600">총 보고서</p>
            </div>
            <p className="text-3xl font-bold text-gray-900">{dashboardData.totalReports}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <AlertTriangle className="w-6 h-6 text-red-600" />
              <p className="text-sm text-gray-600">총 Gap</p>
            </div>
            <p className="text-3xl font-bold text-red-600">{dashboardData.totalGaps}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <p className="text-sm text-gray-600">완료 조치</p>
            </div>
            <p className="text-3xl font-bold text-green-600">{dashboardData.completedActions}</p>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="w-6 h-6 text-orange-600" />
              <p className="text-sm text-gray-600">대기 중</p>
            </div>
            <p className="text-3xl font-bold text-orange-600">{dashboardData.pendingActions}</p>
          </div>
        </div>

        {/* 차트 영역 */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          {/* 위험 분포 파이 차트 */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">위험 분포</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dashboardData.riskDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {dashboardData.riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* 상태 분포 바 차트 */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">준수 상태 분포</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dashboardData.statusDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 최근 보고서 */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">최근 Gap Analysis 보고서</h2>
            <button className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1">
              전체 보기 <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">보고서 ID</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">제목</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">연도</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Gap 수</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">생성일</th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.recentReports.map((report) => (
                  <tr key={report.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm font-mono">{report.id}</td>
                    <td className="py-3 px-4 text-sm">{report.title}</td>
                    <td className="py-3 px-4 text-sm text-center">{report.year}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${report.gapCount > 5 ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {report.gapCount}개
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-center text-gray-600">{report.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

