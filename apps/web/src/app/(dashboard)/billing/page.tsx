'use client'

import { useState, useEffect } from 'react'

export default function BillingPage() {
  const [plan, setPlan] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/payments/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setPlan(data?.[0] || null); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">요금제</h1>

      {/* Current Plan */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">현재 플랜</h2>
        {plan ? (
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-cyan-500">{plan.plan_type?.toUpperCase()}</div>
              <div className="text-sm text-gray-500">기간: {plan.period_start ? new Date(plan.period_start).toLocaleDateString() : '-'} ~ {plan.period_end ? new Date(plan.period_end).toLocaleDateString() : '-'}</div>
            </div>
            <div className="text-xl font-bold">₩{Number(plan.amount).toLocaleString()}</div>
          </div>
        ) : (
          <div className="text-gray-500">Free 플랜</div>
        )}
      </div>

      {/* Upgrade */}
      <div className="grid md:grid-cols-2 gap-6">
        {[
          { name: 'Pro', price: '₩79,000/월', features: ['체크리스트 전체', 'AI 스캔 월 5회', 'ISMS-P 갭 분석', 'PDF 리포트', '최대 3인'] },
          { name: 'Enterprise', price: '₩390,000/월~', features: ['무제한 스캔', '화이트라벨', '위협 인텔리전스', '무제한 사용자', '전담 매니저 + SLA'] },
        ].map(p => (
          <div key={p.name} className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-xl font-bold mb-2">{p.name}</h3>
            <div className="text-2xl font-extrabold text-cyan-500 mb-4">{p.price}</div>
            <ul className="space-y-2 mb-6">
              {p.features.map((f, i) => <li key={i} className="text-sm text-gray-600">✓ {f}</li>)}
            </ul>
            <button className="w-full h-11 bg-cyan-500 text-white rounded-lg font-semibold hover:bg-cyan-400 transition">업그레이드</button>
          </div>
        ))}
      </div>
    </div>
  )
}
