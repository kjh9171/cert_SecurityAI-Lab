'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      localStorage.setItem('token', data.token)
      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">CERT SecuAudit</h1>
          <p className="text-blue-200 mt-2">로그인</p>
        </div>
        <form onSubmit={handleLogin} className="bg-white/5 backdrop-blur rounded-xl p-8 space-y-6">
          {error && <div className="bg-red-500/20 text-red-300 p-3 rounded-lg text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-blue-200 mb-1">이메일</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
              className="w-full h-11 px-4 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300/50 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none"
              placeholder="email@example.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-blue-200 mb-1">비밀번호</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
              className="w-full h-11 px-4 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300/50 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none"
              placeholder="••••••••" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full h-11 bg-cyan-500 text-white rounded-lg font-semibold hover:bg-cyan-400 transition disabled:opacity-50">
            {loading ? '로그인 중...' : '로그인'}
          </button>
          <div className="text-center text-sm text-blue-300">
            <Link href="/signup" className="text-cyan-400 hover:underline">회원가입</Link>
            {' · '}
            <Link href="/recovery" className="text-cyan-400 hover:underline">계정 복구</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
