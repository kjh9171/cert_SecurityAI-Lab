'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function RecoveryPage() {
  const [email, setEmail] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/auth/recovery-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, reason }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Recovery failed')
      setSuccess(true)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-white mb-4">계정 복구 요청 완료</h1>
          <p className="text-blue-200 mb-8">관리자 확인 후 임시 비밀번호가 발급됩니다.</p>
          <Link href="/login" className="text-cyan-400 hover:underline">로그인 페이지로</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-bold text-white text-center mb-8">계정 복구</h1>
        <form onSubmit={handleSubmit} className="bg-white/5 backdrop-blur rounded-xl p-8 space-y-4">
          {error && <div className="bg-red-500/20 text-red-300 p-3 rounded-lg text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-blue-200 mb-1">이메일</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
              className="w-full h-11 px-4 bg-white/10 border border-white/20 rounded-lg text-white focus:border-cyan-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-blue-200 mb-1">복구 사유</label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} required
              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:border-cyan-500 outline-none" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full h-11 bg-cyan-500 text-white rounded-lg font-semibold hover:bg-cyan-400 transition disabled:opacity-50">
            {loading ? '요청 중...' : '복구 요청'}
          </button>
          <div className="text-center text-sm text-blue-300">
            <Link href="/login" className="text-cyan-400 hover:underline">로그인 페이지로</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
