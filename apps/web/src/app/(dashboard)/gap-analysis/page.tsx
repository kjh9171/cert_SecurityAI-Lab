'use client'

import { useState, useEffect } from 'react'

export default function GapAnalysisPage() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    const token = localStorage.getItem('token')
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/gap/items`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setItems(data || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const updateStatus = async (id: string, status: string) => {
    const token = localStorage.getItem('token')
    await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/gap/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ gap_status: status }),
    })
    setItems(items.map(i => i.id === id ? { ...i, gap_status: status } : i))
  }

  const filtered = filter === 'all' ? items : items.filter(i => i.gap_status === filter)
  const domains = [...new Set(items.map(i => i.domain))]

  const stats = {
    yes: items.filter(i => i.gap_status === 'YES').length,
    partial: items.filter(i => i.gap_status === 'PARTIAL').length,
    no: items.filter(i => i.gap_status === 'NO').length,
    na: items.filter(i => i.gap_status === 'NA').length,
  }
  const complianceRate = items.length > 0 ? Math.round(((stats.yes + stats.partial * 0.5) / items.length) * 100) : 0

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">ISMS-P 갭 분석</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm text-center">
          <div className="text-2xl font-bold text-cyan-500">{complianceRate}%</div>
          <div className="text-sm text-gray-500">준수율</div>
        </div>
        <div className="bg-green-50 rounded-xl p-4 text-center"><div className="text-xl font-bold text-green-600">{stats.yes}</div><div className="text-sm text-green-500">충족</div></div>
        <div className="bg-yellow-50 rounded-xl p-4 text-center"><div className="text-xl font-bold text-yellow-600">{stats.partial}</div><div className="text-sm text-yellow-500">부분충족</div></div>
        <div className="bg-red-50 rounded-xl p-4 text-center"><div className="text-xl font-bold text-red-600">{stats.no}</div><div className="text-sm text-red-500">미충족</div></div>
        <div className="bg-gray-50 rounded-xl p-4 text-center"><div className="text-xl font-bold text-gray-600">{stats.na}</div><div className="text-sm text-gray-500">N/A</div></div>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {['all', 'YES', 'PARTIAL', 'NO', 'NA'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${filter === f ? 'bg-cyan-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>
            {f === 'all' ? '전체' : f === 'YES' ? '충족' : f === 'PARTIAL' ? '부분충족' : f === 'NO' ? '미충족' : 'N/A'}
          </button>
        ))}
      </div>

      {/* Items by Domain */}
      {domains.map(domain => {
        const domainItems = filtered.filter(i => i.domain === domain)
        if (!domainItems.length) return null
        return (
          <div key={domain} className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 font-semibold">{domain}</div>
            <div className="divide-y">
              {domainItems.map(item => (
                <div key={item.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-gray-400">{item.control_id}</span>
                      <span className="font-medium truncate">{item.title}</span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{item.detail}</p>
                  </div>
                  <select value={item.gap_status || 'NO'} onChange={e => updateStatus(item.id, e.target.value)}
                    className={`px-3 py-1 rounded-lg text-sm font-medium border-0 ${
                      item.gap_status === 'YES' ? 'bg-green-100 text-green-700' :
                      item.gap_status === 'PARTIAL' ? 'bg-yellow-100 text-yellow-700' :
                      item.gap_status === 'NA' ? 'bg-gray-100 text-gray-700' : 'bg-red-100 text-red-700'
                    }`}>
                    <option value="YES">충족</option>
                    <option value="PARTIAL">부분충족</option>
                    <option value="NO">미충족</option>
                    <option value="NA">N/A</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
