// src/components/landing/Header.tsx
"use client";

import Link from "next/link";
import { Shield } from "lucide-react";

export default function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-panel border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <div className="bg-gradient-to-tr from-blue-600 to-indigo-500 p-2.5 rounded-xl shadow-lg shadow-blue-500/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              CERT SecurityAI Lab
            </span>
            <p className="text-[9px] text-slate-400 font-medium tracking-wider -mt-1 uppercase">KISA Compliance Partner</p>
          </div>
        </div>
        {/* Nav Links */}
        <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-300">
          <Link href="#features" className="hover:text-blue-400 transition-colors">주요 특징</Link>
          <Link href="#workflow-section" className="hover:text-blue-400 transition-colors">진단 흐름</Link>
          <Link href="#notices" className="hover:text-blue-400 transition-colors">공지사항</Link>
          <button onClick={() => window.dispatchEvent(new Event('openPricing'))} className="hover:text-blue-400 transition-colors">요금제 안내</button>
          <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-[10px] font-semibold animate-pulse">
            KISA ISMS-P 완벽대응
          </span>
        </nav>
        {/* CTA Buttons */}
        <div className="flex items-center space-x-4">
          <button id="nav-login-btn" onClick={() => document.getElementById('auth-container')?.scrollIntoView({ behavior: "smooth" })} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
            로그인
          </button>
          <button id="nav-cta-btn" onClick={() => document.getElementById('auth-container')?.scrollIntoView({ behavior: "smooth" })} className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-500/15 hover:shadow-blue-500/25 transition-all duration-300">
            시작하기
          </button>
        </div>
      </div>
    </header>
  );
}
