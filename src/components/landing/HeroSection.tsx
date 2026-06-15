"use client"; // 클라이언트 컴포넌트

import React from 'react'; // React 임포트
import Link from 'next/link'; // 링크 임포트
import { ArrowRight, CreditCard } from 'lucide-react'; // 아이콘 임포트

export default function HeroSection() { // 히어로 섹션 컴포넌트
  return ( // JSX 반환
    <div className="lg:col-span-7 space-y-8"> {/* 좌측 컬럼 */}
      {/* Badges & Announcements */}
      <div className="inline-flex items-center space-x-2 bg-blue-950/40 border border-blue-500/20 px-3 py-1.5 rounded-full text-xs text-blue-400"> {/* 뱃지 박스 */}
        <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping"></span> {/* 핑 애니메이션 */}
        <span className="font-semibold tracking-wide">KISA ISMS-P 기반 AI 자동 진단 출시</span> {/* 뱃지 텍스트 */}
      </div> {/* 뱃지 끝 */}

      {/* Main Catchphrase */}
      <div className="space-y-4"> {/* 헤딩 컨테이너 */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight"> {/* 메인 타이틀 */}
          보안을 <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-400 bg-clip-text text-transparent">쉽게</span>,<br /> {/* 하이라이트 1 */}
          신뢰를 <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">빠르게</span> {/* 하이라이트 2 */}
        </h1> {/* 타이틀 끝 */}
        <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-xl"> {/* 서브 설명 */}
          단 한 줄의 진단 스크립트 실행으로 AI가 서버 및 네트워크 인프라 자산을 즉시 분석합니다. KISA 평가 기준에 최적화된 완화 보고서를 바로 확보하세요.
        </p> {/* 서브 설명 끝 */}
      </div> {/* 헤딩 끝 */}

      {/* Quick Call-To-Action */}
      <div className="flex flex-wrap gap-4 items-center pt-2"> {/* CTA 버튼 그룹 */}
        <Link href="/auth/register" className="group px-6 py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-2xl shadow-xl shadow-blue-500/20 hover:shadow-blue-500/35 transition-all duration-300 flex items-center space-x-2.5"> {/* 시작 버튼 */}
          <span>무료 시작하기</span> {/* 텍스트 */}
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /> {/* 화살표 아이콘 */}
        </Link> {/* 버튼 끝 */}
        <button onClick={() => window.dispatchEvent(new CustomEvent('openPricingModal'))} className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white font-semibold rounded-2xl border border-slate-800 hover:border-slate-700 transition-all duration-300 flex items-center space-x-2"> {/* 요금제 버튼 */}
          <CreditCard className="w-4 h-4" /> {/* 카드 아이콘 */}
          <span>요금제 보기</span> {/* 텍스트 */}
        </button> {/* 버튼 끝 */}
      </div> {/* 그룹 끝 */}

      {/* Facts-based Features Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t border-slate-900"> {/* 하단 팩트 그리드 */}
        <div className="space-y-2 bg-slate-900/30 border border-white/5 p-4 rounded-xl"> {/* 팩트 1 */}
          <div className="flex items-center space-x-2 text-blue-400"> {/* 수치 */}
            <span className="text-xl font-extrabold">50+</span> {/* 수치 텍스트 */}
            <span className="text-[9px] bg-blue-500/10 px-1.5 py-0.5 rounded text-blue-300 font-bold tracking-wider">KISA</span> {/* 태그 */}
          </div> {/* 수치 끝 */}
          <h4 className="text-xs font-bold text-slate-200">기술적 보호조치 항목 점검</h4> {/* 설명 제목 */}
          <p className="text-[10px] text-slate-500 leading-relaxed">계정관리, 접근통제, 서비스관리 등 핵심 기술 진단 기준 100% 매핑</p> {/* 설명 내용 */}
        </div> {/* 팩트 끝 */}
        
        <div className="space-y-2 bg-slate-900/30 border border-white/5 p-4 rounded-xl"> {/* 팩트 2 */}
          <div className="flex items-center space-x-2 text-indigo-400"> {/* 수치 */}
            <span className="text-xl font-extrabold">1,000+</span> {/* 수치 텍스트 */}
            <span className="text-[9px] bg-indigo-500/10 px-1.5 py-0.5 rounded text-indigo-300 font-bold tracking-wider">LINES</span> {/* 태그 */}
          </div> {/* 수치 끝 */}
          <h4 className="text-xs font-bold text-slate-200">정밀 진단 스크립트 코드</h4> {/* 설명 제목 */}
          <p className="text-[10px] text-slate-500 leading-relaxed">서버 부하와 충돌을 배제하도록 설계된 오프라인 초경량 쉘 진단 제공</p> {/* 설명 내용 */}
        </div> {/* 팩트 끝 */}
        
        <div className="space-y-2 bg-slate-900/30 border border-white/5 p-4 rounded-xl"> {/* 팩트 3 */}
          <div className="flex items-center space-x-2 text-emerald-400"> {/* 수치 */}
            <span className="text-xl font-extrabold">99.9%</span> {/* 수치 텍스트 */}
            <span className="text-[9px] bg-emerald-500/10 px-1.5 py-0.5 rounded text-emerald-300 font-bold tracking-wider">STABLE</span> {/* 태그 */}
          </div> {/* 수치 끝 */}
          <h4 className="text-xs font-bold text-slate-200">비침투성 오프라인 진단</h4> {/* 설명 제목 */}
          <p className="text-[10px] text-slate-500 leading-relaxed">외부 접속 허용 필요 없이 안심하고 돌리는 무중단 내부 무결성 검증</p> {/* 설명 내용 */}
        </div> {/* 팩트 끝 */}
      </div> {/* 그리드 끝 */}
    </div> // 컴포넌트 루트 끝
  ); // JSX 끝
} // 컴포넌트 끝
