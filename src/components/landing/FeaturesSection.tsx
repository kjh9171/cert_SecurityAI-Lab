import React from 'react'; // React 임포트
import { Coins, Zap, Award } from 'lucide-react'; // 아이콘 임포트

export default function FeaturesSection() { // 특징 컴포넌트
  return ( // JSX 반환
    <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-900"> {/* 섹션 래퍼 */}
      <div className="text-center max-w-2xl mx-auto mb-12"> {/* 헤더 영역 */}
        <h2 className="text-3xl font-extrabold tracking-tight text-white">왜 CERT SecurityAI 인가요?</h2> {/* 타이틀 */}
        <p className="text-slate-400 text-sm mt-3">기존 보안 컨설팅 대비 압도적인 비용 절감과 빠른 컴플라이언스 획득을 지원합니다.</p> {/* 설명 */}
      </div> {/* 헤더 끝 */}
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6"> {/* 그리드 컨테이너 */}
        {/* Card 1 */}
        <div className="glass-card p-6 rounded-2xl flex flex-col justify-between"> {/* 카드 컨테이너 */}
          <div className="space-y-4"> {/* 내용 래퍼 */}
            <div className="w-12 h-12 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-xl flex items-center justify-center"> {/* 아이콘 박스 */}
              <Coins className="w-6 h-6" /> {/* 아이콘 */}
            </div> {/* 아이콘 끝 */}
            <h3 className="text-lg font-bold text-white">압도적 비용 절감</h3> {/* 특징 제목 */}
            <p className="text-slate-400 text-sm leading-relaxed"> {/* 특징 설명 */}
              수천만 원에 달하는 전형적인 보안 모니터링 및 컨설팅 수수료 대비 최대 80% 저렴한 합리적인 비용으로 상시 보안 위협 체계를 구축합니다.
            </p> {/* 설명 끝 */}
          </div> {/* 내용 끝 */}
          <span className="text-xs text-amber-500 font-semibold mt-4">전문 컨설팅 대비 80% 저렴 ➔</span> {/* 강조 텍스트 */}
        </div> {/* 카드 끝 */}

        {/* Card 2 */}
        <div className="glass-card p-6 rounded-2xl flex flex-col justify-between"> {/* 카드 컨테이너 */}
          <div className="space-y-4"> {/* 내용 래퍼 */}
            <div className="w-12 h-12 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-xl flex items-center justify-center"> {/* 아이콘 박스 */}
              <Zap className="w-6 h-6" /> {/* 아이콘 */}
            </div> {/* 아이콘 끝 */}
            <h3 className="text-lg font-bold text-white">회원가입 즉시 점검</h3> {/* 특징 제목 */}
            <p className="text-slate-400 text-sm leading-relaxed"> {/* 특징 설명 */}
              까다롭고 복잡한 에이전트 설치 과정이 없습니다. 계정 생성 후 단 5분 만에 진단 스크립트 발급 및 최초 취약점 스캔을 완료할 수 있습니다.
            </p> {/* 설명 끝 */}
          </div> {/* 내용 끝 */}
          <span className="text-xs text-blue-400 font-semibold mt-4">원클릭 시뮬레이터 실행 가능 ➔</span> {/* 강조 텍스트 */}
        </div> {/* 카드 끝 */}

        {/* Card 3 */}
        <div className="glass-card p-6 rounded-2xl flex flex-col justify-between"> {/* 카드 컨테이너 */}
          <div className="space-y-4"> {/* 내용 래퍼 */}
            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-xl flex items-center justify-center"> {/* 아이콘 박스 */}
              <Award className="w-6 h-6" /> {/* 아이콘 */}
            </div> {/* 아이콘 끝 */}
            <h3 className="text-lg font-bold text-white">ISMS-P 인증 완벽 대응</h3> {/* 특징 제목 */}
            <p className="text-slate-400 text-sm leading-relaxed"> {/* 특징 설명 */}
              한국인터넷진흥원(KISA) ISMS-P 기술적 진단 항목과 1:1로 매핑되는 정밀 리포트 및 완화 가이드를 자동으로 분류하여 감사 대비를 수월하게 돕습니다.
            </p> {/* 설명 끝 */}
          </div> {/* 내용 끝 */}
          <span className="text-xs text-emerald-400 font-semibold mt-4">KISA 1:1 진단 자동 매핑 ➔</span> {/* 강조 텍스트 */}
        </div> {/* 카드 끝 */}
      </div> {/* 그리드 끝 */}
    </section> // 섹션 래퍼 끝
  ); // JSX 끝
} // 특징 컴포넌트 끝
