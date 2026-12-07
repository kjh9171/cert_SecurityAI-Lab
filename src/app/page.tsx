'use client';

import Header from '@/components/landing/Header';
import HeroSection from '@/components/landing/HeroSection';
import BusinessSection from '@/components/landing/BusinessSection';
import SolutionsSection from '@/components/landing/SolutionsSection';
import ArchitectureSection from '@/components/landing/ArchitectureSection';
import AccessSection from '@/components/landing/AccessSection';
import NoticesSection from '@/components/landing/NoticesSection';
import Footer from '@/components/landing/Footer';
import ContactDrawer from '@/components/landing/ContactDrawer';
import Chatbot from '@/components/landing/Chatbot';

export default function Home() {
  return (
    <div className="lp flex min-h-screen flex-col overflow-x-clip">
      <div aria-hidden className="lp-noise" />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-[#ededef] focus:px-4 focus:py-2 focus:text-[13px] focus:text-[#09090b]"
      >
        본문 바로가기
      </a>

      <Header />

      <main id="main-content" className="flex-1">
        <HeroSection />
        <BusinessSection />
        <SolutionsSection />
        <ArchitectureSection />
        <AccessSection />
        <NoticesSection />
      </main>

      <Footer />
      <ContactDrawer />
      <Chatbot />
    </div>
  );
}
