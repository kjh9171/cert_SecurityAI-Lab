'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react';
import { NAV_GROUPS, type NavItem, type NavGroup } from './navigation';
import { Button } from '@/components/ui/Button';

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenProfile: () => void;
}

function NavRow({
  item,
  group,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  group: NavGroup;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() ?? '';
  const [expanded, setExpanded] = useState(false);

  const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
  const hasChildren = !!item.children?.length;
  const isChildActive = hasChildren
    ? item.children!.some((c) => pathname === c.href || pathname.startsWith(c.href + '/'))
    : false;
  const showChildren = hasChildren && (isActive || isChildActive || expanded);

  const Icon = item.icon;

  return (
    <div className="space-y-0.5">
      <Link
        href={item.href}
        onClick={onNavigate}
        title={collapsed ? item.name : undefined}
        className={[
          'nav-item group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
          collapsed ? 'justify-center px-0' : '',
          isActive
            ? 'bg-cyan-500/10 text-cyan-300'
            : isChildActive
              ? 'text-cyan-300/90'
              : 'text-slate-400 hover:bg-white/5 hover:text-white',
        ].join(' ')}
      >
        {/* 활성 표시 바 */}
        <span
          className={`absolute left-0 top-1/2 -translate-y-1/2 rounded-full bg-cyan-400 transition-all duration-200 ${
            isActive ? 'h-5 w-1 opacity-100' : 'h-0 w-1 opacity-0'
          }`}
        />
        <Icon
          className={`w-5 h-5 shrink-0 transition-colors ${
            isActive ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'
          }`}
          strokeWidth={1.8}
        />
        {!collapsed && (
          <>
            <span className="flex-1 truncate">{item.name}</span>
            {hasChildren && (
              <button
                type="button"
                aria-label={expanded ? '하위 메뉴 접기' : '하위 메뉴 펼치기'}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setExpanded((v) => !v);
                }}
                className="rounded p-0.5 text-slate-500 hover:text-white transition-colors"
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    showChildren ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}
          </>
        )}
      </Link>

      {!collapsed && showChildren && (
        <div className="ml-4 space-y-0.5 border-l border-line pl-3">
          {item.children!.map((child) => {
            const childActive = pathname === child.href || pathname.startsWith(child.href + '/');
            const ChildIcon = child.icon;
            return (
              <Link
                key={child.href}
                href={child.href}
                onClick={onNavigate}
                className={[
                  'nav-item flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors',
                  childActive
                    ? 'bg-cyan-500/15 text-cyan-300'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white',
                ].join(' ')}
              >
                {ChildIcon ? (
                  <ChildIcon className={`w-4 h-4 ${childActive ? 'text-cyan-400' : 'text-slate-500'}`} strokeWidth={1.8} />
                ) : (
                  <span className="h-1 w-1 rounded-full bg-current opacity-50" />
                )}
                <span className="truncate">{child.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AppSidebar({ collapsed, onToggleCollapse, onOpenProfile }: AppSidebarProps) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const isAdmin = session?.user?.role === 'ADMIN';

  return (
    <aside
      className={`hidden md:flex h-full flex-col bg-[#0D1321] border-r border-line transition-[width] duration-300 ease-out ${
        collapsed ? 'w-[76px]' : 'w-64'
      }`}
    >
      {/* 로고 */}
      <div className={`flex h-16 items-center border-b border-line ${collapsed ? 'justify-center px-0' : 'justify-between px-4'}`}>
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20">
              <img src="/logo.svg" alt="" className="h-5 w-5" />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-bold text-white tracking-tight">CERT SecurityAI Lab</p>
              <p className="truncate text-[10px] text-cyan-400/70">KISA 기반 AI 보안 진단</p>
            </div>
          </Link>
        )}
        {collapsed && (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20">
            <img src="/logo.svg" alt="CERT SecurityAI Lab" className="h-5 w-5" />
          </div>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-white transition-colors"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* 내비게이션 */}
      <nav className={`flex-1 overflow-y-auto no-scrollbar py-4 ${collapsed ? 'px-2' : 'px-3'}`} aria-label="주 메뉴">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-5">
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-600">
                {group.label}
              </p>
            )}
            {collapsed && <div className="mx-2 mb-2 h-px bg-line" />}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavRow
                  key={item.href}
                  item={item}
                  group={group}
                  collapsed={collapsed}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* 하단 계정 영역 */}
      <div className={`border-t border-line p-3 space-y-1.5 ${collapsed ? 'px-2' : ''}`}>
        <button
          type="button"
          onClick={onOpenProfile}
          title={collapsed ? `${session?.user?.name ?? '사용자'} 프로필` : undefined}
          className={`nav-item flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-white/5 ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-bold text-white">
            {session?.user?.name?.charAt(0) || 'U'}
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">
                {session?.user?.name}
              </span>
              <span className="block text-[10px] font-medium text-slate-500">
                {session?.user?.plan} PLAN
              </span>
            </span>
          )}
        </button>

        {isAdmin && !collapsed && (
          <a
            href="/admin"
            target="_blank"
            rel="noopener noreferrer"
            className="nav-item flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            관리자 페이지
          </a>
        )}

        <Button
          variant="ghost"
          className={`w-full text-slate-500 hover:text-white ${collapsed ? 'justify-center px-0' : 'justify-start'}`}
          onClick={() => signOut({ callbackUrl: '/' })}
        >
          <LogOut className="w-4 h-4" />
          {!collapsed && '로그아웃'}
        </Button>
      </div>
    </aside>
  );
}
