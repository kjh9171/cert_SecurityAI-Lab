'use client'

import { useEffect, useState } from 'react'

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/dashboard/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(setStats)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>

  const score = 72
  const scoreColor = score >= 90 ? 'text-green-500' : score >= 70 ? 'text-blue-500' : score >= 40 ? 'text-orange-500' : 'text-red-500'

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">보안 대시보드</h1>

      {/* Security Score + Risk + Quick Actions */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Score Gauge */}
        <div className="bg-white rounded-xl p-6 shadow-sm text-center">
          <h2 className="text-lg font-semibold mb-4">종합 보안 점수</h2>
          <div className={`text-6xl font-extrabold ${scoreColor}`}>{score}</div>
          <p className="text-gray-500 mt-2">/ 100</p>
          <div className="mt-4 text-sm text-gray-400">업계 평균 71점</div>
        </div>

        {/* Risk Summary */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">위험 현황</h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Critical', count: stats?.critical || 3, color: 'bg-red-500 text-white' },
              { label: 'High', count: stats?.high || 7, color: 'bg-orange-500 text-white' },
              { label: 'Medium', count: stats?.medium || 12, color: 'bg-yellow-500 text-white' },
              { label: 'Low', count: stats?.low || 5, color: 'bg-green-500 text-white' },
            ].map(r => (
              <div key={r.label} className={`${r.color} rounded-lg p-4 text-center`}>
                <div className="text-2xl font-bold">{r.count}</div>
                <div className="text-sm opacity-80">{r.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">빠른 액션</h2>
          <div className="space-y-3">
            {[
              { label: '새 스캔 시작', href: '/dashboard/scan', color: 'bg-cyan-500' },
              { label: '체크리스트 계속', href: '/dashboard/checklist', color: 'bg-blue-500' },
              { label: '리포트 생성', href: '/dashboard/reports', color: 'bg-indigo-500' },
            ].map(a => (
              <a key={a.label} href={a.href} className={`${a.color} text-white block py-3 px-4 rounded-lg text-center font-medium hover:opacity-90 transition`}>
                {a.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">최근 활동</h2>
        {stats?.recentAudits?.length ? (
          <div className="space-y-3">
            {stats.recentAudits.map((a: any, i: number) => (
              <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                <span className="font-medium">{a.name}</span>
                <span className="text-gray-500">점수: {a.score}</span>
                <span className="text-gray-400 text-sm">{new Date(a.completed_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">
            <p>아직 스캔을 시작하지 않았어요.</p>
            <a href="/dashboard/scan" className="text-cyan-500 hover:underline mt-2 inline-block">첫 스캔 시작하기 →</a>
          </div>
        )}
      </div>
    </div>
  )
}
