'use client'

import { useState, useEffect } from 'react'

const categories = [
  '접근통제', '취약점 관리', '로그 관리', '네트워크 보안',
  '물리적 보안', '침해대응', '개인정보보호', '공급망 보안',
]

const sampleQuestions: Record<string, { q: string; why: string }[]> = {
  '접근통제': [
    { q: '시스템 접근 권한이 역할에 따라 분리되어 있는가?', why: '역할 기반 접근통제(RBAC)는 불필요한 권한 부여를 방지합니다.' },
    { q: '비밀번호 정책(최소 길이, 복잡성)이 적용되어 있는가?', why: '약한 비밀번호는 계정 탈취의 주요 원인입니다.' },
    { q: '다중 인증(MFA)이 활성화되어 있는가?', why: 'MFA는 인증 단계 추가로 보안을 강화합니다.' },
  ],
  '취약점 관리': [
    { q: '정기적인 취약점 스캔을 수행하는가?', why: '지속적인 스캔으로 신규 취약점을 조기에 발견할 수 있습니다.' },
    { q: '패치 관리 프로세스가 문서화되어 있는가?', why: '체계적인 패치 관리는 알려진 취약점 노출을 줄입니다.' },
  ],
  '로그 관리': [
    { q: '시스템 접근 및 사용 이력이 기록되는가?', why: '로그 기록은 사고 조사 및 추적에 필수적입니다.' },
    { q: '로그가 위·변조 방지 조치되어 있는가?', why: '로그 무결성 보장은 법적 증거력으로 중요합니다.' },
  ],
  '네트워크 보안': [
    { q: '방화벽이 설치·운영되고 있는가?', why: '방화벽은 외부 불법 접근을 차단하는 1차 방어선입니다.' },
    { q: '내부 네트워크가 세그먼트화되어 있는가?', why: '네트워크 분리는 침해 확산을 제한합니다.' },
  ],
  '물리적 보안': [
    { q: '전산실 출입통제가 구현되어 있는가?', why: '물리적 접근통제는 하드웨어 보건의 기본입니다.' },
  ],
  '침해대응': [
    { q: '보안 사고 대응 절차가 문서화되어 있는가?', why: '사전 대응 절차는 사고 피해 최소화에 중요합니다.' },
  ],
  '개인정보보호': [
    { q: '개인정보 처리 방침이 공개되어 있는가?', why: '개인정보보호법 준수를 위한 필수 항목입니다.' },
  ],
  '공급망 보안': [
    { q: '외부委託 업체에 대한 보안 요구사항이 계약서에 명시되어 있는가?', why: '공급망 보안은 3자 위험을 관리합니다.' },
  ],
}

export default function ChecklistPage() {
  const [activeCategory, setActiveCategory] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [score, setScore] = useState(0)

  const currentCategory = categories[activeCategory]
  const questions = sampleQuestions[currentCategory] || []

  useEffect(() => {
    const yes = Object.values(answers).filter(a => a === 'yes').length
    const total = Object.values(answers).filter(a => a !== 'na').length
    setScore(total > 0 ? Math.round((yes / total) * 100) : 0)
  }, [answers])

  const handleAnswer = (q: string, value: string) => {
    setAnswers(prev => ({ ...prev, [q]: value }))
    setSaving(true)
    setTimeout(() => setSaving(false), 500)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">보안 자가진단 체크리스트</h1>
        <div className="text-sm text-gray-500">{saving ? '저장 중...' : '저장됨'}</div>
      </div>

      {/* Progress */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">진행률</span>
          <span className="text-sm text-gray-500">{Object.keys(answers).length} / {Object.values(sampleQuestions).flat().length} 항목</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-cyan-500 h-2 rounded-full transition-all" style={{ width: `${(Object.keys(answers).length / Object.values(sampleQuestions).flat().length) * 100}%` }} />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Questions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Category Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map((cat, i) => (
              <button key={cat} onClick={() => setActiveCategory(i)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${i === activeCategory ? 'bg-cyan-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>
                {cat}
              </button>
            ))}
          </div>

          {/* Questions */}
          {questions.map((item, i) => (
            <div key={i} className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <p className="font-medium text-lg">{item.q}</p>
                <details className="shrink-0">
                  <summary className="cursor-pointer text-cyan-500 text-sm">?</summary>
                  <div className="mt-2 p-3 bg-blue-50 rounded-lg text-sm text-gray-600">{item.why}</div>
                </details>
              </div>
              <div className="flex gap-3 mt-4">
                {['yes', 'no', 'na'].map(val => (
                  <button key={val} onClick={() => handleAnswer(item.q, val)}
                    className={`px-6 py-2 rounded-lg font-medium transition ${
                      answers[item.q] === val
                        ? val === 'yes' ? 'bg-green-500 text-white' : val === 'no' ? 'bg-red-500 text-white' : 'bg-gray-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}>
                    {val === 'yes' ? '예' : val === 'no' ? '아니오' : 'N/A'}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Side Panel: Score */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl p-6 shadow-sm text-center sticky top-4">
            <h3 className="text-lg font-semibold mb-4">현재 점수</h3>
            <div className={`text-5xl font-extrabold ${score >= 70 ? 'text-green-500' : score >= 40 ? 'text-orange-500' : 'text-red-500'}`}>{score}</div>
            <p className="text-gray-500 mt-2">/ 100</p>
          </div>
        </div>
      </div>
    </div>
  )
}
