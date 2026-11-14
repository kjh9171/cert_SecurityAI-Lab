// src/components/landing/PricingModal.tsx
"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function PricingModal() {
  const router = useRouter();

  // Handle custom events that might have triggered the modal previously
  useEffect(() => {
    const handler = () => {
      router.push('/pricing-comparison');
    };
    window.addEventListener('openPricing', handler);
    window.addEventListener('openPricingModal', handler as EventListener);
    return () => {
      window.removeEventListener('openPricing', handler);
      window.removeEventListener('openPricingModal', handler as EventListener);
    };
  }, [router]);

  return (
    <Link 
      href="/pricing-comparison"
      className="fixed bottom-24 right-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold px-5 py-3 rounded-2xl shadow-lg shadow-cyan-500/20 transition-all duration-300 z-50 flex items-center gap-2"
    >
      <span>요금제 보기</span>
      <span className="text-lg leading-none">🚀</span>
    </Link>
  );
}
