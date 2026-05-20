'use client'

import { useEffect, useState } from 'react'

export default function SignupRequestsPage() {
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/admin/signup-requests`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setRequests(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const handleAction = async (id: string, status: string) => {
    const token = localStorage.getItem('token')
    await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/admin/signup-requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    })
    setRequests(requests.map(r => r.id === id ? { ...r, status } : r))
  }

  if (loading) return <div className="p-6">로딩 중...</div>

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">가입 승인 요청</h1>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left">이름</th>
              <th className="px-4 py-3 text-left">이메일</th>
              <th className="px-4 py-3 text-left">조직</th>
              <th className="px-4 py-3 text-left">사유</th>
              <th className="px-4 py-3 text-left">상태</th>
              <th className="px-4 py-3 text-left">액션</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {requests.map(r => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-medium">{r.name}</td>
                <td className="px-4 py-3">{r.email}</td>
                <td className="px-4 py-3">{r.organization_name || '-'}</td>
                <td className="px-4 py-3 max-w-xs truncate">{r.reason || '-'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                    r.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                    r.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>{r.status === 'pending' ? '대기' : r.status === 'approved' ? '승인' : '거절'}</span>
                </td>
                <td className="px-4 py-3">
                  {r.status === 'pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => handleAction(r.id, 'approved')} className="px-3 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-400">승인</button>
                      <button onClick={() => handleAction(r.id, 'rejected')} className="px-3 py-1 bg-red-500 text-white rounded text-xs hover:bg-red-400">거절</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
