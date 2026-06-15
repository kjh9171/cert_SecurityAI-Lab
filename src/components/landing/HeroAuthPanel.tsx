// src/components/landing/HeroAuthPanel.tsx
"use client";

import LoginPanel from '@/app/LoginPanel';
import Link from 'next/link';

export default function HeroAuthPanel() {
  return (
    <div className="w-full lg:w-[45%] xl:w-[42%] bg-[#060D1C] lg:border-l border-white/[0.04] flex items-center justify-center min-h-screen">
      <div className="w-full max-w-md">
        <LoginPanel />
      </div>
    </div>
  );
}
