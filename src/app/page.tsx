// 'use client'
"use client";

import Header from '@/components/landing/Header';
import HeroSection from '@/components/landing/HeroSection';
import HeroAuthPanel from '@/components/landing/HeroAuthPanel';
import Footer from '@/components/landing/Footer';
import NoticePopup from '@/components/NoticePopup';
import PricingModal from '@/components/landing/PricingModal';
import Chatbot from '@/components/landing/Chatbot';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#050B16] flex flex-col">
      <Header />
      <HeroSection />
      <HeroAuthPanel />
      <Footer />
      <NoticePopup />
      <PricingModal />
      <Chatbot />
    </div>
  );
}
