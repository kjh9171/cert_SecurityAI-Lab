'use client';

import React from 'react';
import Link from '@/lib/router-link';
import { usePathname } from '@/lib/router-navigation';
import { Menu, Search } from 'lucide-react';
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
    <header className="no-print sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-[#e2e8f0] bg-white/90 px-4 backdrop-blur-md md:px-6">
      {/* 모바일: 내비게이션 열기 */}
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label="메뉴 열기"
        className="p-2 text-[#737373] transition-colors hover:text-[#10b981] md:hidden"
      >
        <Menu className="h-4 w-4" strokeWidth={1.6} />
      </button>

      {/* 브레드크럼 (데스크톱) */}
      <nav aria-label="브레드크럼" className="hidden min-w-0 items-center gap-2 font-mono text-[12px] uppercase tracking-[0.12em] md:flex">
        {crumbs.length === 0 ? (
          <span className="text-[#555555]">Dashboard</span>
        ) : (
          crumbs.map((c, i) => {
            const isLast = i === crumbs.length - 1;
            return (
              <React.Fragment key={`${c.label}-${i}`}>
                {i > 0 && <span aria-hidden className="shrink-0 text-[#9c9c9c]">/</span>}
                {isLast || !c.href ? (
                  <span className="max-w-[220px] truncate text-[#555555]">{c.label}</span>
                ) : (
                  <Link
                    href={c.href}
                    className="max-w-[180px] truncate text-[#7d7d7d] transition-colors hover:text-[#10b981]"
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
        <p className="truncate text-[13px] font-medium text-[#3a3a3a]">{currentLabel}</p>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* 전역 검색 트리거 */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden items-center gap-2 border border-[#e2e8f0] bg-transparent px-3 py-1.5 text-[#888888] transition-colors hover:border-[#10b981]/50 hover:text-[#10b981]/60 sm:flex sm:w-52 lg:w-60"
        >
          <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span className="flex-1 text-left font-mono text-[12px] uppercase tracking-[0.12em]">Search</span>
          <kbd className="hidden border border-[#e2e8f0] px-1 py-0.5 font-mono text-[12px] text-[#929292] lg:flex">
            ⌘K
          </kbd>
        </button>
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="메뉴 검색"
          className="p-2 text-[#737373] transition-colors hover:text-[#10b981] sm:hidden"
        >
          <Search className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <NotificationBell />
      </div>
    </header>
  );
}
