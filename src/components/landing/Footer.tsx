// src/components/landing/Footer.tsx
"use client";

import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-[#0A1628] text-slate-400 py-8 text-center border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-sm mb-4">© {new Date().getFullYear()} CERT SecurityAI Lab. All rights reserved.</p>
        <div className="flex justify-center items-center gap-6 text-xs text-slate-500">
          <Link href="/terms" className="hover:text-cyan-400 transition-colors">
            이용약관
          </Link>
          <Link href="/privacy" className="hover:text-cyan-400 transition-colors">
            개인정보처리방침
          </Link>
          <Link href="/pricing-comparison" className="hover:text-cyan-400 transition-colors">
            요금제
          </Link>
        </div>
      </div>
    </footer>
  );
}
