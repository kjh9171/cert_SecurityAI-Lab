// pages/landing/HeroSection.tsx

import React from 'react'
import { useRouter } from 'next/navigation'

const HeroSection = () => {
  const router = useRouter()

  const handleCtaClick = () => {
    router.push('/login')
  }

  // 2026 스타일 적용 - 어두운 심회하늘 (#0A1729) 배경
  return (
    <div className="bg-[#0A1729] h-screen flex items-center" style={{overflowY: 'hidden'}}>
      {/* 왼쪽 콘텐츠 - Bold 시리즈VN 폰트 사용 */}
      <div className="w-1/2 p-10 text-white lg:w-3/4">
        {/* 주제 헤드라인 -gb, bold 폰트 */}
        <h1 className="text-5xl md:text-6xl text-serif"
            style={{fontFamily: '에스킨치 P', color: '#FFFFFF'}}>
          보안 지식 없이 ISMS-P 인증 준비 완료
        </h1>
        {/* 서브헤드라인 - 편안한 간격/Qd */}
        <p className="text-lg md:text-2xl text-soft"
            style={{marginBottom: '3rem', fontFamily: 'Nanum Gothic'}}>
          KISA 기술적 취약점 가이드 100% 준수 • AI가 자동 분석
        </p>
        {/* CTA 버튼 -ーグ레이들 스타일 */}
        <button className="bg-teal-800 text-white px-16 py-6 rounded-full"
                onClick={handleCtaClick}>
          무료로 첫 진단 시작하기
        </button>
      </div>

      {/* 오른쪽 shield 일러스트 - 부드러운 파랑 오버레이 */}
      <div className="w-1/2 p-10 w-full lg:w-1/2 text-center">
        <div className="relative h-96">
          {/* 둥근 부머 - 파란색 리스트 */}
          <div className="absolute top-20 right-20 w-32 h-32 bg-teal-700/2 blur-sm rounded-full"></div>
          {/* 심볼 LED */}
          <div className="absolute bottom-10 left-10 w-16 h-16 bg-cyan-700/2/ transform: rotate(45deg)"></div>
        </div>
      </div>
    </div>
  )
}

export default HeroSection