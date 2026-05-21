'use client';

import React from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/Button';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const pathname = usePathname();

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

  if (session?.user?.role === 'ADMIN') {
    navigation.push({ name: '관리자', href: '/admin', icon: '⚙️' });
  }

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-bg">
      {/* Sidebar */}
      <div className="hidden md:flex md:flex-shrink-0">
        <div className="flex flex-col w-64 bg-brand-primary text-white">
          <div className="flex items-center justify-center h-16 bg-opacity-20 bg-black border-b border-gray-700">
            <span className="text-xl font-bold">CERT SecuAudit</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            <nav className="px-2 py-4 space-y-1">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-md transition-colors ${
                    pathname.startsWith(item.href)
                      ? 'bg-brand-accent text-white'
                      : 'text-gray-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="mr-3 text-lg">{item.icon}</span>
                  {item.name}
                </Link>
              ))}
            </nav>
          </div>
          <div className="p-4 border-t border-gray-700">
            <div className="flex items-center mb-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{session?.user?.name}</p>
                <p className="text-xs text-brand-accent truncate mt-1">
                  {session?.user?.plan} Plan
                </p>
              </div>
            </div>
            <Button 
              variant="outline" 
              className="w-full text-white border-gray-500 hover:bg-white hover:text-brand-primary" 
              onClick={() => signOut({ callbackUrl: '/' })}
            >
              로그아웃
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="flex justify-around py-2">
          {navigation.slice(0, 5).map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center px-2 py-1 text-xs ${
                pathname.startsWith(item.href) ? 'text-brand-accent' : 'text-gray-500'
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
