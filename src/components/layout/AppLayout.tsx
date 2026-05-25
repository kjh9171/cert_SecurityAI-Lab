'use client';

import React from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { NotificationBell } from '@/components/notifications/NotificationBell';

const navigation = [
  { name: '대시보드', href: '/dashboard', icon: '🏠' },
  { name: '자산관리', href: '/assets', icon: '🖥️' },
  { name: '서버진단', href: '/scan', icon: '🔍' },
  { name: '진단결과', href: '/dashboard/diagnostics', icon: '📋' },
  { name: '취약점평가', href: '/dashboard/evaluations', icon: '🔬' },
  { name: '보고서', href: '/reports', icon: '📄' },
  { name: '갭분석', href: '/gap', icon: '📊' },
  { name: '운영명세서', href: '/manual', icon: '📋' },
  { name: '공지사항', href: '/dashboard/notices', icon: '📢' },
  { name: '문의사항', href: '/inquiry', icon: '💬' },
  { name: '요금제', href: '/pricing', icon: '💎' },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-[#0A0E1A]">
        <main className="max-w-4xl mx-auto px-4 py-10">
          {children}
        </main>
      </div>
    );
  }

  const navItems = session?.user?.role === 'ADMIN'
    ? [...navigation, { name: '관리자', href: '/admin', icon: '⚙️' }]
    : navigation;

  return (
    <div className="flex h-screen overflow-hidden bg-[--bg-base]">
      {/* Sidebar */}
      <div className="hidden md:flex md:flex-shrink-0">
        <div className="flex flex-col w-64 bg-[--bg-surface] border-r border-[--border-default]">
          {/* Logo + Notification Bell */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-[--border-default]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[--accent-cyan] to-[--accent-blue] flex items-center justify-center text-[--text-primary] text-sm font-bold shadow-glow">
                C
              </div>
              <div>
                <span className="text-xs font-bold text-[--text-primary] tracking-tight">CERT</span>
                <span className="text-[10px] text-[--accent-cyan]/80 block -mt-0.5">SecuAudit 2.0</span>
              </div>
            </div>
            <NotificationBell />
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {navItems.map((item) => {
              const isActive = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-[--accent-cyan]/10 text-[--accent-cyan] border border-[--accent-cyan]/30'
                      : 'text-[--text-secondary] hover:text-[--text-primary] hover:bg-[--bg-surface]/30 border border-transparent'
                  }`}
                >
                  <span className={`text-base ${isActive ? '' : 'opacity-60'}`}>{item.icon}</span>
                  {item.name}
                  {isActive && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[--accent-cyan]/20" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* User section */}
          <div className="p-4 border-t border-[--border-default]">
            <div className="flex items-center gap-3 mb-3 px-1">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[--accent-cyan] to-[--accent-blue] flex items-center justify-center text-[--text-primary] text-sm font-bold shrink-0">
                {session?.user?.name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[--text-primary] truncate">{session?.user?.name}</p>
                <p className="text-xs text-[--accent-cyan]/70 truncate">
                  {session?.user?.plan} Plan
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="w-full text-[--text-secondary] hover:text-[--text-primary] hover:bg-[--bg-surface]/30 border border-[--border-default]/30"
              onClick={() => signOut({ callbackUrl: '/' })}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              로그아웃
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[--bg-surface]/50 border-t border-[--border-default]/20 z-50">
        <div className="flex justify-around py-2">
          {navItems.slice(0, 5).map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center px-2 py-1 text-xs transition-colors ${
                pathname?.startsWith(item.href) ? 'text-[--accent-cyan]' : 'text-[--text-secondary]'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="mt-0.5">{item.name}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col flex-1 w-0 overflow-hidden">
        <main className="flex-1 relative z-0 overflow-y-auto focus:outline-none p-6 md:p-10 pb-20 md:pb-10">
          {children}
        </main>
      </div>
    </div>
  );
}
