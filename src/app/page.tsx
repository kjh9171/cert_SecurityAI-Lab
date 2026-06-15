"use client"; // 클라이언트 컴포넌트

import Header from '@/components/landing/Header'; // 헤더 임포트
import HeroSection from '@/components/landing/HeroSection'; // 히어로 임포트
import HeroAuthPanel from '@/components/landing/HeroAuthPanel'; // 로그인 패널 임포트
import WorkflowSection from '@/components/landing/WorkflowSection'; // 워크플로우 컴포넌트
import FeaturesSection from '@/components/landing/FeaturesSection'; // 특징 컴포넌트
import NoticesSection from '@/components/landing/NoticesSection'; // 공지사항 컴포넌트
import Footer from '@/components/landing/Footer'; // 푸터 임포트
import NoticePopup from '@/components/NoticePopup'; // 공지 팝업 임포트
import PricingModal from '@/components/landing/PricingModal'; // 요금제 팝업 임포트
import Chatbot from '@/components/landing/Chatbot'; // 챗봇 임포트

export default function Home() { // 홈 컴포넌트
  return ( // JSX 반환
    <div className="min-h-screen bg-[#030712] flex flex-col text-slate-100 overflow-x-hidden antialiased font-sans"> {/* 래퍼 */}
      
      {/* Ambient Glowing Blobs */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] glow-bg-blue pointer-events-none -z-10"></div> {/* 글로우 효과 */}
      <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] glow-bg-emerald pointer-events-none -z-10"></div> {/* 글로우 효과 */}
      <div className="absolute bottom-10 left-1/3 w-[700px] h-[700px] glow-bg-blue pointer-events-none -z-10"></div> {/* 글로우 효과 */}

      <Header /> {/* 헤더 */}

      <main id="main-content" className="pt-24 min-h-screen"> {/* 메인 콘텐츠 */}
        
        {/* HERO & MAIN LOGIN GRID */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-24"> {/* 히어로 섹션 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center"> {/* 그리드 */}
            <HeroSection /> {/* 히어로 좌측 */}
            <HeroAuthPanel /> {/* 히어로 우측 */}
          </div> {/* 그리드 끝 */}
        </section> {/* 히어로 섹션 끝 */}

        <WorkflowSection /> {/* 워크플로우 영역 */}
        <FeaturesSection /> {/* 특징 영역 */}
        <NoticesSection /> {/* 공지사항 영역 */}

      </main> {/* 메인 콘텐츠 끝 */}

      <Footer /> {/* 푸터 */}
      <NoticePopup /> {/* 팝업 */}
      <PricingModal /> {/* 요금제 */}
      <Chatbot /> {/* 챗봇 */}

      {/* Styles defined in HTML */}
      <style jsx global>{`
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        .glow-bg-blue { background: radial-gradient(circle, rgba(59, 130, 246, 0.1) 0%, rgba(3, 7, 18, 0) 70%); }
        .glow-bg-emerald { background: radial-gradient(circle, rgba(16, 185, 129, 0.08) 0%, rgba(3, 7, 18, 0) 70%); }
        .glow-border:focus-within { box-shadow: 0 0 15px rgba(59, 130, 246, 0.3); border-color: rgba(59, 130, 246, 0.6); }
        .glass-panel { background: rgba(15, 23, 42, 0.4); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.05); }
        .glass-card { background: rgba(30, 41, 59, 0.25); border: 1px solid rgba(255, 255, 255, 0.03); transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .glass-card:hover { border-color: rgba(59, 130, 246, 0.3); background: rgba(30, 41, 59, 0.4); transform: translateY(-4px); }
        .cursor { display: inline-block; width: 8px; height: 15px; background-color: #3b82f6; animation: blink 1s infinite; vertical-align: middle; }
        @keyframes blink { 0%, 49% { background-color: #3b82f6; } 50%, 100% { background-color: transparent; } }
      `}</style> {/* 스타일 끝 */}
    </div> // 래퍼 끝
  ); // JSX 끝
} // 홈 컴포넌트 끝
