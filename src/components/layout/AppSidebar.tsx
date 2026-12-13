'use client';

import React, { useState } from 'react';
import Link from '@/lib/router-link';
import { usePathname } from '@/lib/router-navigation';
import { useSession, signOut } from '@/lib/auth-client';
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
    <div data-group={group.label}>
      <Link
        href={item.href}
        onClick={onNavigate}
        title={collapsed ? item.name : undefined}
        className={[
          'group relative flex w-full items-center gap-3 rounded-md py-2 text-[13px] transition-colors duration-200',
          collapsed ? 'justify-center px-0' : 'px-3',
          isActive
            ? 'bg-[#10b981]/10 font-medium text-[#10b981]'
            : isChildActive
              ? 'text-[#059669]'
              : 'text-[#666666] hover:bg-[#f8fafc] hover:text-[#1a1a1a]',
        ].join(' ')}
      >
        <span
          aria-hidden
          className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-[#10b981] transition-opacity duration-300 ${
            isActive ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <Icon
          className={`h-4 w-4 shrink-0 transition-colors ${isActive ? 'text-[#10b981]' : 'text-[#8a8a8a] group-hover:text-[#10b981]'}`}
          strokeWidth={1.6}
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
                className="p-0.5 text-[#929292] transition-colors hover:text-[#10b981]"
              >
                <ChevronDown
                  className={`h-3 w-3 transition-transform duration-200 ${showChildren ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </>
        )}
      </Link>

      {!collapsed && showChildren && (
        <div className="ml-5 border-l border-[#e2e8f0] py-1 pl-3">
          {item.children!.map((child) => {
            const childActive = pathname === child.href || pathname.startsWith(child.href + '/');
            const ChildIcon = child.icon;
            return (
              <Link
                key={child.href}
                href={child.href}
                onClick={onNavigate}
                className={[
                  'flex items-center gap-2.5 rounded-md py-1.5 pl-2 text-[12px] transition-colors duration-200',
                  childActive ? 'font-medium text-[#10b981]' : 'text-[#7d7d7d] hover:text-[#1a1a1a]',
                ].join(' ')}
              >
                {ChildIcon ? (
                  <ChildIcon className={`h-3.5 w-3.5 ${childActive ? 'text-[#10b981]' : 'text-[#9a9a9a]'}`} strokeWidth={1.6} />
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
  const isAdmin = session?.user?.role === 'ADMIN';

  return (
    <aside
      className={`no-print hidden h-full flex-col border-r border-[#e2e8f0] bg-white transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] md:flex ${
        collapsed ? 'w-[72px]' : 'w-[264px]'
      }`}
    >
      <div className={`flex h-16 items-center border-b border-[#e2e8f0] ${collapsed ? 'justify-center px-0' : 'justify-between px-4'}`}>
        {!collapsed && (
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
            <span className="text-[15px] font-semibold tracking-[-0.045em] text-[#1a1a1a]">CERT</span>
            <span aria-hidden className="h-3 w-px bg-[#d4d4d4]" />
            <span className="truncate font-mono text-[12px] uppercase tracking-[0.14em] text-[#6b6b6b]">Security AI Lab</span>
          </Link>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
          className="p-1.5 text-[#7d7d7d] transition-colors hover:text-[#10b981]"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} /> : <PanelLeftClose className="h-4 w-4" strokeWidth={1.6} />}
        </button>
      </div>

      <nav className={`no-scrollbar flex-1 overflow-y-auto py-5 ${collapsed ? 'px-2' : 'px-3'}`} aria-label="주 메뉴">
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.label} className="mb-6">
            {!collapsed ? (
              <p className="mb-2 flex items-baseline gap-2 px-3 font-mono text-[12px] uppercase tracking-[0.16em] text-[#929292]">
                <span>{String(groupIndex + 1).padStart(2, '0')}</span>
                <span>{group.label}</span>
              </p>
            ) : (
              <div className="mx-2 mb-2 h-px bg-[#ececec]" />
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavRow key={item.href} item={item} group={group} collapsed={collapsed} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className={`space-y-1 border-t border-[#e2e8f0] p-3 ${collapsed ? 'px-2' : ''}`}>
        <button
          type="button"
          onClick={onOpenProfile}
          title={collapsed ? `${session?.user?.name ?? '사용자'} 프로필` : undefined}
          className={`flex w-full items-center gap-3 py-2 text-left transition-colors hover:bg-[#f7f7f7] ${
            collapsed ? 'justify-center px-0' : 'px-2'
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#10b981]/30 bg-[#10b981]/10 text-[12px] font-semibold text-[#059669]">
            {session?.user?.name?.charAt(0) || 'U'}
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-medium text-[#1a1a1a]">{session?.user?.name}</span>
              <span className="block font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">{session?.user?.plan} PLAN</span>
            </span>
          )}
        </button>

        {isAdmin && !collapsed && (
          <a
            href="/admin"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-2 py-2 text-[12px] text-[#7d7d7d] transition-colors hover:text-[#10b981]"
          >
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
            관리자 페이지
          </a>
        )}

        <Button
          variant="ghost"
          className={`w-full text-[#7d7d7d] hover:text-[#10b981] ${collapsed ? 'justify-center px-0' : 'justify-start'}`}
          onClick={() => signOut({ callbackUrl: '/' })}
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
          {!collapsed && '로그아웃'}
        </Button>
      </div>
    </aside>
  );
}
