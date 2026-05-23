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
  { name: '보고서', href: '/reports', icon: '📄' },
  { name: '갭분석', href: '/gap', icon: '📊' },
  { name: '운영명세서', href: '/manual', icon: '📋' },
  { name: '공지사항', href: '/notices', icon: '📢' },
  { name: '문의사항', href: '/inquiry', icon: '💬' },
  { name: '요금제', href: '/pricing', icon: '💎' },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const pathname = usePathname();

  const navItems = session?.user?.role === 'ADMIN'
    ? [...navigation, { name: '관리자', href: '/admin', icon: '⚙️' }]
    : navigation;

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-bg">
      {/* Sidebar */}
      <div className="hidden md:flex md:flex-shrink-0">
        <div className="flex flex-col w-64 bg-[#060a13] border-r border-white/5">
          {/* Logo + Notification Bell */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 flex items-center justify-center text-white text-sm font-bold shadow-glow">
                C
              </div>
              <div>
                <span className="text-sm font-bold text-white tracking-tight">CERT</span>
                <span className="text-[10px] text-cyan-400/80 block -mt-0.5">SecuAudit 2.0</span>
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
                  className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/15 to-indigo-500/10 text-cyan-400 border border-cyan-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <span className={`text-base ${isActive ? '' : 'opacity-60'}`}>{item.icon}</span>
                  {item.name}
                  {isActive && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.5)]" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* User section */}
          <div className="p-4 border-t border-white/5">
            <div className="flex items-center gap-3 mb-3 px-1">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 flex items-center justify-center text-white text-sm font-bold shrink-0">
                {session?.user?.name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{session?.user?.name}</p>
                <p className="text-xs text-cyan-400/70 truncate">
                  {session?.user?.plan} Plan
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="w-full text-slate-400 hover:text-white hover:bg-white/5 border border-white/5"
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
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0b1220] border-t border-white/10 z-50">
        <div className="flex justify-around py-2">
          {navItems.slice(0, 5).map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center px-2 py-1 text-xs transition-colors ${
                pathname?.startsWith(item.href) ? 'text-cyan-400' : 'text-slate-500'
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
