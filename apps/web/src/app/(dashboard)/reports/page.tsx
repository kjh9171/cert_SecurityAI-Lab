'use client'

import { useState, useEffect } from 'react'

export default function ReportsPage() {
  const [reports, setReports] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [reportType, setReportType] = useState('executive')

  useEffect(() => {
    const token = localStorage.getItem('token')
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/reports`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setReports(data || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const generateReport = async () => {
    setGenerating(true)
    setTimeout(() => {
      setReports(prev => [{ id: Date.now(), title: `${reportType === 'executive' ? '경영진 요약' : reportType === 'technical' ? '기술 상세' : 'ISMS-P 갭 분석'} 리포트`, format: 'pdf', created_at: new Date().toISOString(), ...prev }])
      setGenerating(false)
    }, 2000)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">리포트</h1>

      {/* Report Type Selection */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">리포트 생성</h2>
        <div className="grid md:grid-cols-4 gap-4 mb-6">
          {[
            { id: 'executive', name: '경영진 요약', desc: '2페이지, 이사회 제출용' },
            { id: 'technical', name: '기술 상세', desc: '전체 취약점 상세 분석' },
            { id: 'gap', name: 'ISMS-P 갭 분석', desc: '인증 심사 대비' },
            { id: 'action', name: '조치 계획서', desc: '우선순위별 조치 로드맵' },
          ].map(r => (
            <button key={r.id} onClick={() => setReportType(r.id)}
              className={`p-4 rounded-lg border-2 text-left transition ${reportType === r.id ? 'border-cyan-500 bg-cyan-50' : 'border-gray-200 hover:border-gray-300'}`}>
              <div className="font-semibold">{r.name}</div>
              <div className="text-sm text-gray-500">{r.desc}</div>
            </button>
          ))}
        </div>
        <button onClick={generateReport} disabled={generating}
          className="h-11 px-8 bg-cyan-500 text-white rounded-lg font-semibold hover:bg-cyan-400 transition disabled:opacity-50">
          {generating ? '생성 중...' : '리포트 생성'}
        </button>
      </div>

      {/* Report History */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 font-semibold">생성 이력</div>
        {loading ? (
          <div className="p-8 text-center text-gray-400">로딩 중...</div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <p>아직 리포트가 없습니다.</p>
            <p className="text-sm mt-1">첫 리포트를 만들어 경영진에게 보안 현황을 보고해보세요.</p>
          </div>
        ) : (
          <div className="divide-y">
            {reports.map(r => (
              <div key={r.id} className="px-6 py-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{r.title || '보안 리포트'}</div>
                  <div className="text-sm text-gray-500">{r.format?.toUpperCase()} · {new Date(r.created_at).toLocaleDateString()}</div>
                </div>
                <button className="px-4 py-2 bg-cyan-500 text-white rounded-lg text-sm font-medium hover:bg-cyan-400 transition">다운로드</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
