'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignupPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '', organization_name: '', phone: '', reason: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/auth/signup-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Signup failed')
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
          <h1 className="text-3xl font-bold text-white mb-4">가입 요청 완료</h1>
          <p className="text-blue-200 mb-8">관리자 승인 후 로그인 가능합니다.</p>
          <Link href="/login" className="text-cyan-400 hover:underline">로그인 페이지로</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-bold text-white text-center mb-8">회원가입</h1>
        <form onSubmit={handleSubmit} className="bg-white/5 backdrop-blur rounded-xl p-8 space-y-4">
          {error && <div className="bg-red-500/20 text-red-300 p-3 rounded-lg text-sm">{error}</div>}
          {['name', 'email', 'password', 'organization_name', 'phone'].map(field => (
            <div key={field}>
              <label className="block text-sm font-medium text-blue-200 mb-1">
                {field === 'name' ? '이름' : field === 'email' ? '이메일' : field === 'password' ? '비밀번호' : field === 'organization_name' ? '조직명' : '전화번호'}
              </label>
              <input type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
                value={(form as any)[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} required
                className="w-full h-11 px-4 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300/50 focus:border-cyan-500 outline-none" />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-blue-200 mb-1">가입 사유</label>
            <textarea value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} rows={3}
              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-blue-300/50 focus:border-cyan-500 outline-none" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full h-11 bg-cyan-500 text-white rounded-lg font-semibold hover:bg-cyan-400 transition disabled:opacity-50">
            {loading ? '요청 중...' : '가입 요청'}
          </button>
          <div className="text-center text-sm text-blue-300">
            <Link href="/login" className="text-cyan-400 hover:underline">이미 계정이 있으신가요?</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
