'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { FileText, Home, Menu, Search, Server, ShieldCheck, X } from 'lucide-react';
import { NAV_GROUPS } from './navigation';

const TABS = [
  { name: '대시보드', href: '/dashboard', icon: Home },
  { name: '자산', href: '/assets', icon: Server },
  { name: '진단', href: '/scan', icon: Search },
  { name: '보고서', href: '/reports', icon: FileText },
];

interface MobileNavProps {
  sheetOpen: boolean;
  onOpenSheet: () => void;
  onCloseSheet: () => void;
}

export function MobileNav({ sheetOpen, onOpenSheet, onCloseSheet }: MobileNavProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  // 시트가 열려 있을 때 배경 스크롤 잠금
  useEffect(() => {
    if (!sheetOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [sheetOpen]);

  // 경로 변경 시 시트 닫기
  useEffect(() => {
    if (sheetOpen) onCloseSheet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const isActive = (href: string) => {
    const p = pathname ?? '';
    return p === href || p.startsWith(href + '/');
  };

  return (
    <>
      {/* 하단 탭 바 */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-[#0B101C]/95 backdrop-blur-md md:hidden"
        aria-label="모바일 내비게이션"
      >
        <div className="grid grid-cols-5">
          {TABS.map((tab) => {
            const active = isActive(tab.href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-cyan-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <span
                  className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-cyan-500/15' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
                </span>
                {tab.name}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={onOpenSheet}
            className="flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium text-slate-500 hover:text-slate-300 transition-colors"
          >
            <span className="flex h-8 w-14 items-center justify-center rounded-full">
              <Menu className="h-5 w-5" strokeWidth={1.8} />
            </span>
            더보기
          </button>
        </div>
        {/* 홈 인디케이터 여백 확보 */}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>

      {/* 더보기 시트 */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={onCloseSheet}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[80vh] overflow-y-auto rounded-t-3xl border-t border-line-strong bg-[#0B101C] shadow-popover animate-slide-up">
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-[#0B101C] px-5 py-4">
              <p className="text-sm font-bold text-white">전체 메뉴</p>
              <button
                type="button"
                aria-label="닫기"
                onClick={onCloseSheet}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-4 py-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="mb-5">
                  <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-600">
                    {group.label}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {group.items.map((item) => {
                      const active = isActive(item.href);
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={`flex items-center gap-3 rounded-xl border px-3 py-3 transition-colors ${
                            active
                              ? 'border-cyan-500/30 bg-cyan-500/10 text-white'
                              : 'border-line bg-[#0D1321] text-slate-300'
                          }`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              active ? 'bg-cyan-500/20 text-cyan-300' : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            <Icon className="h-4 w-4" strokeWidth={1.8} />
                          </span>
                          <span className="truncate text-xs font-semibold">{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="mt-2 space-y-2 border-t border-line pt-4">
                <Link
                  href="/my-page"
                  className="flex items-center gap-3 rounded-xl border border-line bg-[#0D1321] px-3 py-3 text-slate-300"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-xs font-bold text-white">
                    {session?.user?.name?.charAt(0) || 'U'}
                  </span>
                  <span className="flex-1">
                    <span className="block text-xs font-semibold text-white">{session?.user?.name}</span>
                    <span className="block text-[10px] text-slate-500">{session?.user?.plan} PLAN</span>
                  </span>
                </Link>

                {isAdmin && (
                  <a
                    href="/admin"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-line bg-[#0D1321] px-3 py-3 text-slate-300"
                  >
                    <ShieldCheck className="h-4 w-4 text-cyan-400" />
                    <span className="text-xs font-semibold">관리자 페이지</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="flex w-full items-center gap-3 rounded-xl border border-line bg-[#0D1321] px-3 py-3 text-slate-400"
                >
                  <span className="text-xs font-semibold">로그아웃</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
