'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function LandingPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Hero */}
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl font-extrabold text-white mb-6">
          보안을 쉽게, 신뢰를 빠르게
        </h1>
        <p className="text-xl text-blue-200 mb-8">
          KISA 기반 AI 자동 취약점 진단 + ISMS-P 갭 분석
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/signup" className="px-8 py-3 bg-cyan-500 text-white rounded-lg font-semibold hover:bg-cyan-400 transition">
            무료로 시작하기
          </Link>
          <Link href="/login" className="px-8 py-3 border border-white/30 text-white rounded-lg font-semibold hover:bg-white/10 transition">
            로그인
          </Link>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-7xl mx-auto px-4 py-16 grid md:grid-cols-3 gap-8">
        {[
          { icon: '💰', title: '비용 절감 80%', desc: '전통 보안 감사 대비 80% 비용 절감' },
          { icon: '⚡', title: '즉시 시작', desc: '회원가입 후 5분 내 첫 진단 시작' },
          { icon: '🤖', title: 'AI 자동화', desc: 'KISA 가이드 기반 AI 엔진 자동 분류' },
        ].map((f, i) => (
          <div key={i} className="bg-white/5 backdrop-blur rounded-xl p-8 text-center">
            <div className="text-4xl mb-4">{f.icon}</div>
            <h3 className="text-xl font-bold text-white mb-2">{f.title}</h3>
            <p className="text-blue-200">{f.desc}</p>
          </div>
        ))}
      </div>

      {/* Pricing */}
      <div className="max-w-5xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-white text-center mb-12">요금제</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { name: 'Free', price: '무료', features: ['체크리스트 20항목', '요약 대시보드', '1인'] },
            { name: 'Pro', price: '₩79,000/월', features: ['체크리스트 전체', 'AI 스캔 월 5회', 'ISMS-P 갭 분석', 'PDF 리포트', '최대 3인'] },
            { name: 'Enterprise', price: '₩390,000/월~', features: ['무제한 스캔', '화이트라벨', '위협 인텔리전스', '무제한 사용자', '전담 매니저'] },
          ].map((plan, i) => (
            <div key={i} className={`rounded-xl p-8 text-center ${i === 1 ? 'bg-cyan-500/20 border-2 border-cyan-500' : 'bg-white/5'}`}>
              <h3 className="text-2xl font-bold text-white mb-2">{plan.name}</h3>
              <p className="text-3xl font-extrabold text-cyan-400 mb-6">{plan.price}</p>
              <ul className="space-y-2 text-blue-200 mb-8">
                {plan.features.map((f, j) => <li key={j}>✓ {f}</li>)}
              </ul>
              <Link href="/signup" className={`block py-3 rounded-lg font-semibold transition ${i === 1 ? 'bg-cyan-500 text-white hover:bg-cyan-400' : 'border border-white/30 text-white hover:bg-white/10'}`}>
                시작하기
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
