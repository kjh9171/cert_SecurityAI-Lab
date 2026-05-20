'use client'

import { useEffect, useState } from 'react'

export default function AdminPage() {
  const [stats, setStats] = useState<any>(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/dashboard/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(setStats)
      .catch(() => {})
  }, [])

  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 text-white px-6 py-4">
        <h1 className="text-xl font-bold">CERT SecuAudit 관리자</h1>
      </header>
      <main className="p-6">
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {[
            { label: '총 자산', value: stats?.assetCount || 0, color: 'bg-blue-500' },
            { label: '대기 가입', value: stats?.pendingSignups || 0, color: 'bg-yellow-500' },
            { label: '대기 문의', value: stats?.pendingInquiries || 0, color: 'bg-orange-500' },
            { label: '충족 항목', value: stats?.yes || 0, color: 'bg-green-500' },
          ].map(s => (
            <div key={s.label} className={`${s.color} text-white rounded-xl p-6`}>
              <div className="text-3xl font-bold">{s.value}</div>
              <div className="text-sm opacity-80">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <a href="/admin/users" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition block">
            <h2 className="text-lg font-bold mb-2">사용자 관리</h2>
            <p className="text-gray-500 text-sm">사용자 목록, 역할 변경, 활성화/비활성화</p>
          </a>
          <a href="/admin/signup-requests" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition block">
            <h2 className="text-lg font-bold mb-2">가입 승인 요청</h2>
            <p className="text-gray-500 text-sm">대기 중인 가입 요청 확인 및 승인</p>
          </a>
          <a href="/admin/payments" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition block">
            <h2 className="text-lg font-bold mb-2">결제 관리</h2>
            <p className="text-gray-500 text-sm">결제 내역 조회 및 승인</p>
          </a>
          <a href="/admin/settings" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition block">
            <h2 className="text-lg font-bold mb-2">시스템 설정</h2>
            <p className="text-gray-500 text-sm">API 키, 알림, 요금제 설정</p>
          </a>
        </div>
      </main>
    </div>
  )
}
