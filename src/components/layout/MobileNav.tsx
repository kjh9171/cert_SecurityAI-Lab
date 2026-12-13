'use client';

import React, { useEffect } from 'react';
import Link from '@/lib/router-link';
import { usePathname } from '@/lib/router-navigation';
import { useSession, signOut } from '@/lib/auth-client';
import { FileText, Home, Menu, Search, Server, ShieldCheck, X } from 'lucide-react';
import { NAV_GROUPS } from './navigation';

const TABS = [
  { name: '대시보드', href: '/dashboard', icon: Home },
  { name: '자산', href: '/assets', icon: Server },
  { name: '진단', href: '/diagnosis', icon: Search }, // 통합 진단 화면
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
        className="no-print fixed bottom-0 left-0 right-0 z-40 border-t border-[#e2e8f0] bg-white/95 backdrop-blur-md md:hidden"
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
                className={`flex flex-col items-center gap-1 py-2.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors ${
                  active ? 'font-semibold text-[#10b981]' : 'text-[#888888] hover:text-[#10b981]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={active ? 1.9 : 1.5} />
                {tab.name}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={onOpenSheet}
            className="flex flex-col items-center gap-1 py-2.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#888888] transition-colors hover:text-[#10b981]/60"
          >
            <Menu className="h-4 w-4" strokeWidth={1.5} />
            더보기
          </button>
        </div>
        {/* 홈 인디케이터 여백 확보 */}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>

      {/* 더보기 시트 */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="전체 메뉴">
          <div
            className="absolute inset-0 animate-fade-in bg-black/70"
            onClick={onCloseSheet}
            aria-hidden
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[82vh] animate-slide-up overflow-y-auto border-t border-[#d9dde3] bg-white">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#e2e8f0] bg-white px-5 py-4">
              <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#737373]">Index / All</p>
              <button
                type="button"
                aria-label="닫기"
                onClick={onCloseSheet}
                className="p-1.5 text-[#737373] transition-colors hover:text-[#10b981]"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <div className="px-5 py-5">
              {NAV_GROUPS.map((group, groupIndex) => (
                <div key={group.label} className="mb-6">
                  <p className="mb-2 flex items-baseline gap-2 font-mono text-[12px] uppercase tracking-[0.16em] text-[#929292]">
                    <span>{String(groupIndex + 1).padStart(2, '0')}</span>
                    <span>{group.label}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-x-4">
                    {group.items.map((item) => {
                      const active = isActive(item.href);
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={`flex items-center gap-2.5 border-b border-[#f0f0f0] py-2.5 text-[12px] transition-colors ${
                            active ? 'font-medium text-[#10b981]' : 'text-[#737373] hover:text-[#1a1a1a]'
                          }`}
                        >
                          <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#10b981]' : 'text-[#929292]'}`} strokeWidth={1.6} />
                          <span className="truncate">{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="mt-2 space-y-1 border-t border-[#e2e8f0] pt-4">
                <Link
                  href="/my-page"
                  className="flex items-center gap-3 py-2 text-[#666666] transition-colors hover:text-[#10b981]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#10b981]/30 bg-[#10b981]/10 text-[12px] font-semibold text-[#059669]">
                    {session?.user?.name?.charAt(0) || 'U'}
                  </span>
                  <span className="flex-1">
                    <span className="block text-[12px] text-[#3a3a3a]">{session?.user?.name}</span>
                    <span className="block font-mono text-[12px] uppercase tracking-[0.12em] text-[#929292]">
                      {session?.user?.plan} Plan
                    </span>
                  </span>
                </Link>

                {isAdmin && (
                  <a
                    href="/admin"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 py-2 text-[#737373] transition-colors hover:text-[#10b981]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span className="text-[12px]">관리자 페이지</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="flex w-full items-center gap-3 py-2 text-[12px] text-[#737373] transition-colors hover:text-[#10b981]"
                >
                  로그아웃
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
