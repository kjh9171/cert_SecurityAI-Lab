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
    <div className="min-h-screen bg-base text-primary">
      {/* Sidebar */}
      <AdminSidebar
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="lg:pl-[280px]">
        {/* Mobile Header */}
        <div className="sticky top-0 z-30 flex items-center gap-4 border-b border-default bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 text-secondary transition-colors hover:text-accent"
            aria-label="메뉴 열기"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
          <div className="flex items-center gap-2.5">
            <span className="text-[13px] font-semibold tracking-[-0.04em] text-primary">CERT</span>
            <span aria-hidden className="h-3 w-px border-hover" />
            <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-safe">Admin Console</span>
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
