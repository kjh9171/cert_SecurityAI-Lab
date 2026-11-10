'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Menu, Search } from 'lucide-react';
import { getBreadcrumbs } from './navigation';
import { NotificationBell } from '@/components/notifications/NotificationBell';

interface TopBarProps {
  onOpenMobileNav: () => void;
  onOpenSearch: () => void;
}

export function TopBar({ onOpenMobileNav, onOpenSearch }: TopBarProps) {
  const pathname = usePathname() ?? '';
  const crumbs = getBreadcrumbs(pathname);

  // 현재 페이지 제목 (모바일 표시용)
  const currentLabel = crumbs.length > 0 ? crumbs[crumbs.length - 1].label : '대시보드';

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-[#0B101C]/85 px-4 backdrop-blur-md md:px-6">
      {/* 모바일: 내비게이션 열기 */}
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label="메뉴 열기"
        className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white transition-colors md:hidden"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* 브레드크럼 (데스크톱) */}
      <nav aria-label="브레드크럼" className="hidden min-w-0 items-center gap-1.5 text-sm md:flex">
        {crumbs.length === 0 ? (
          <span className="font-semibold text-white">대시보드</span>
        ) : (
          crumbs.map((c, i) => {
            const isLast = i === crumbs.length - 1;
            return (
              <React.Fragment key={`${c.label}-${i}`}>
                {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-600" />}
                {isLast || !c.href ? (
                  <span className="truncate font-semibold text-white max-w-[220px]">{c.label}</span>
                ) : (
                  <Link
                    href={c.href}
                    className="truncate text-slate-400 hover:text-cyan-400 transition-colors max-w-[180px]"
                  >
                    {c.label}
                  </Link>
                )}
              </React.Fragment>
            );
          })
        )}
      </nav>

      {/* 현재 페이지 제목 (모바일) */}
      <div className="min-w-0 flex-1 md:hidden">
        <p className="truncate text-sm font-bold text-white">{currentLabel}</p>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* 전역 검색 트리거 */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden items-center gap-2 rounded-xl border border-line bg-[#0D1321] px-3 py-2 text-sm text-slate-500 transition-colors hover:border-cyan-500/30 hover:text-slate-300 sm:flex sm:w-56 lg:w-64"
        >
          <Search className="h-4 w-4" />
          <span className="flex-1 text-left text-xs">메뉴 검색...</span>
          <kbd className="hidden items-center gap-0.5 rounded border border-slate-700 bg-slate-800/60 px-1.5 py-0.5 text-[10px] font-mono text-slate-500 lg:flex">
            ⌘K
          </kbd>
        </button>
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="메뉴 검색"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white transition-colors sm:hidden"
        >
          <Search className="w-5 h-5" />
        </button>

        <NotificationBell />
      </div>
    </header>
  );
}
