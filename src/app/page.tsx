"use client"; // 클라이언트 컴포넌트

import Header from '@/components/landing/Header';
import HeroSection from '@/components/landing/HeroSection';
import HeroAuthPanel from '@/components/landing/HeroAuthPanel';
import WorkflowSection from '@/components/landing/WorkflowSection';
import FeaturesSection from '@/components/landing/FeaturesSection';
import NoticesSection from '@/components/landing/NoticesSection';
import Footer from '@/components/landing/Footer';
import PricingModal from '@/components/landing/PricingModal';
import Chatbot from '@/components/landing/Chatbot';
import { Reveal } from '@/components/ui/Reveal';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#030712] flex flex-col text-slate-100 overflow-x-hidden antialiased font-sans">

      {/* Animated Mesh Gradient Background */}
      <div aria-hidden className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div
          className="mesh-layer top-[-15%] left-[5%] w-[55vw] h-[55vw] bg-blue-600/[0.13]"
          style={{ animation: 'mesh-drift-1 36s ease-in-out infinite' }}
        />
        <div
          className="mesh-layer top-[20%] right-[-10%] w-[48vw] h-[48vw] bg-indigo-500/[0.11]"
          style={{ animation: 'mesh-drift-2 44s ease-in-out infinite' }}
        />
        <div
          className="mesh-layer bottom-[-20%] left-[25%] w-[60vw] h-[60vw] bg-cyan-500/[0.09]"
          style={{ animation: 'mesh-drift-3 52s ease-in-out infinite' }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(3,7,18,0.55)_100%)]" />
      </div>

      <Header />

      <main id="main-content" className="pt-24 min-h-screen relative">

        {/* HERO & MAIN LOGIN GRID */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <Reveal className="lg:col-span-7">
              <HeroSection />
            </Reveal>
            <Reveal delayMs={150} className="lg:col-span-5">
              <HeroAuthPanel />
            </Reveal>
          </div>
        </section>

        <Reveal>
          <WorkflowSection />
        </Reveal>

        <Reveal delayMs={100}>
          <FeaturesSection />
        </Reveal>

        <Reveal delayMs={100}>
          <NoticesSection />
        </Reveal>

      </main>

      <Footer />
      <PricingModal />
      <Chatbot />

      {/* Styles defined in HTML */}
      <style jsx global>{`
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        .glow-border:focus-within { box-shadow: 0 0 15px rgba(59, 130, 246, 0.3); border-color: rgba(59, 130, 246, 0.6); }
        .cursor { display: inline-block; width: 8px; height: 15px; background-color: #3b82f6; animation: blink 1s infinite; vertical-align: middle; }
        @keyframes blink { 0%, 49% { background-color: #3b82f6; } 50%, 100% { background-color: transparent; } }
      `}</style>
    </div>
  );
}
