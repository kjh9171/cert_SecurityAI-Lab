'use client';

import { useState } from 'react';
import AdminSidebar from './AdminSidebar';

// ============================================================
// AdminLayout - Main layout for admin pages
// Combines sidebar with content area
// ============================================================
interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1a1a1a]">
      {/* Sidebar */}
      <AdminSidebar
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="lg:pl-[280px]">
        {/* Mobile Header */}
        <div className="sticky top-0 z-30 flex items-center gap-4 border-b border-[#e2e8f0] bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 text-[#737373] transition-colors hover:text-[#10b981]"
            aria-label="메뉴 열기"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
          <div className="flex items-center gap-2.5">
            <span className="text-[13px] font-semibold tracking-[-0.04em] text-[#1a1a1a]">CERT</span>
            <span aria-hidden className="h-3 w-px bg-[#dcdcdc]" />
            <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">Admin Console</span>
          </div>
        </div>

        {/* Page Content */}
        <main className="p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
