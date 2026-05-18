// pages/landing/TrustBar.tsx

import React from 'react'

const TrustBar = () => {
  return (
    <div className="max-w-screen-md mx-auto py-12 bg-black border-t border-[#0a1729] border-opacity-5">
      <div className="flex justify-between items-center px-8 py-6">
        {/* 로고 중앙 정렬 */}
        <div className="flex items-center">
          <img src="/logo-ailly.png" alt="Ailly" className="h-16 w-16 object-contain"
               title="Ailly AI ISMS-P Audit Platform" />
        </div>

        {/* 신뢰배지ibrového 그룹 */}
        <div className="flex gap-4">
          <img src="/kisa-badge.svg" alt="KISA" className="h-14"
               title="한국기술인증정보시스템" />
          <img src="/ismps-badge.svg" alt="ISMS-P" className="h-14"
               title="국제안전관리시스템" />
          <img src="/certlab-ai-badge.svg" alt="CERTLAB AI"
               className="h-14"
               title="AI 기반 인증 검증" />
        </div>
      </div>
    </div>
  )
}

export default TrustBar