'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// ============================================================
// Menu Group & Item Types
// ============================================================
interface MenuItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

interface MenuGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  items?: MenuItem[];
  subGroups?: { label: string; items: MenuItem[] }[];
}

// ============================================================
// Heroicon SVG Components (24x24 outline)
// ============================================================
const Icons = {
  ChartBar: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  ),
  Users: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  ),
  Shield: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  ),
  ChatBubble: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
    </svg>
  ),
  ChevronDown: (
    <svg className="w-4 h-4 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  ),
  DocumentText: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  ),
  ClipboardCheck: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  ListBullet: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
    </svg>
  ),
  Server: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21.75 17.25v-.228a4.5 4.5 0 00-.12-1.03l-2.268-9.64a3.375 3.375 0 00-3.285-2.602H7.923a3.375 3.375 0 00-3.285 2.602l-2.268 9.64a4.5 4.5 0 00-.12 1.03v.228m19.5 0a3 3 0 01-3 3H5.25a3 3 0 01-3-3m19.5 0a3 3 0 00-3-3H5.25a3 3 0 00-3 3m16.5 0h.008v.008h-.008v-.008zm-3 0h.008v.008h-.008v-.008z" />
    </svg>
  ),
  BugAnt: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 12.75c1.148 0 2.278.08 3.383.237 1.037.146 1.866.966 1.866 2.013 0 3.728-2.35 6.75-5.25 6.75S6.75 18.728 6.75 15c0-1.046.83-1.867 1.866-2.013A24.204 24.204 0 0112 12.75zm0 0c2.883 0 5.647.508 8.207 1.44a23.91 23.91 0 01-1.152 4.417c-.422 1.243-1.18 2.3-2.113 3.072M12 12.75c-2.883 0-5.647.508-8.207 1.44.483 1.571 1.056 3.08 1.152 4.417.422 1.243 1.18 2.3 2.113 3.072M12 12.75V15m0-2.25c-.422 1.243-1.18 2.3-2.113 3.072M12 12.75V15m0-2.25c.422 1.243 1.18 2.3 2.113 3.072M12 12.75V15m0-2.25c-.422 1.243-1.18 2.3-2.113 3.072M15 9.75c0 .621-.504 1.125-1.125 1.125S12.75 10.371 12.75 9.75m2.25 0c0-.621.504-1.125 1.125-1.125S17.25 9.129 17.25 9.75m-2.25 0c.621 0 1.125.504 1.125 1.125S15.621 12 15 12m3.75-2.25c0 .621-.504 1.125-1.125 1.125S18.75 10.371 18.75 9.75m2.25 0c0-.621.504-1.125 1.125-1.125S22.25 9.129 22.25 9.75m-4.5 0c0 .621-.504 1.125-1.125 1.125S15.375 10.371 15.375 9.75" />
    </svg>
  ),
  CodeBracket: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
    </svg>
  ),
  Signal: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.348 14.651a3.75 3.75 0 010-5.303m5.304 0a3.75 3.75 0 010 5.303m-7.425 2.122a6.75 6.75 0 010-9.546m9.546 0a6.75 6.75 0 010 9.546M5.106 18.894c-3.808-3.808-3.808-9.98 0-13.789m13.788 0c3.808 3.808 3.808 9.981 0 13.79M12 12h.008v.007H12V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  ),
  MagnifyingGlass: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  ),
};

// ============================================================
// Menu Configuration - 4 Groups
// ============================================================
const MENU_GROUPS: MenuGroup[] = [
  {
    id: 'monitoring',
    label: '통합 로그 & 모니터링',
    icon: Icons.ChartBar,
    items: [
      { label: '대시보드 & 로그', href: '/admin', icon: Icons.ChartBar },
    ],
  },
  {
    id: 'users',
    label: '회원 및 결제 관리',
    icon: Icons.Users,
    items: [
      { label: '회원 관리', href: '/admin/users', icon: Icons.Users },
      { label: '결제 관리', href: '/admin/payments', icon: Icons.ClipboardCheck },
    ],
  },
  {
    id: 'security',
    label: '보안 기능 관리',
    icon: Icons.Shield,
    subGroups: [
      {
        label: '정책 및 명세',
        items: [
          { label: 'ISMS 운영명세서 관리', href: '/admin/isms-manuals', icon: Icons.DocumentText },
          { label: '운영명세서&갭분석 관리', href: '/admin/manuals', icon: Icons.DocumentText },
        ],
},
      {
        label: '진단 항목',
        items: [
          { label: 'ISMS 통제항목 관리', href: '/admin/compliance', icon: Icons.ListBullet },
          { label: 'CVE/CWE 관리', href: '/admin/cve', icon: Icons.BugAnt },
        ],
      },
      {
        label: '진단 도구',
        items: [
          { label: '스크립트 관리', href: '/admin/scripts', icon: Icons.CodeBracket },
          { label: '네트워크 구성도 관리', href: '/admin/network-topology', icon: Icons.Server },
          { label: '서버진단 관리', href: '/admin/scans', icon: Icons.MagnifyingGlass },
        ],
      },
    ],
  },
  {
    id: 'customer',
    label: '고객 기능 관리',
    icon: Icons.ChatBubble,
    items: [
      { label: '문의사항 관리', href: '/admin/inquiries', icon: Icons.ChatBubble },
      { label: '공지사항 관리', href: '/admin/notices', icon: Icons.DocumentText },
      { label: '교육 영상 관리', href: '/admin/training-videos', icon: Icons.Signal },
    ],
  },
];

// ============================================================
// Accordion Group Component
// ============================================================
function AccordionGroup({
  group,
  isOpen,
  onToggle,
  pathname,
}: {
  group: MenuGroup;
  isOpen: boolean;
  onToggle: () => void;
  pathname: string;
}) {
  const isGroupActive = group.items?.some((item) => pathname === item.href) ||
    group.subGroups?.some((sg) => sg.items.some((item) => pathname === item.href));

  return (
    <div className="mb-1">
      {/* Group Header */}
      <button
        onClick={onToggle}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200
          ${isGroupActive
            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
            : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
          }`}
      >
        <span className={`shrink-0 ${isGroupActive ? 'text-cyan-400' : 'text-slate-400'}`}>
          {group.icon}
        </span>
        <span className="flex-1 text-left truncate">{group.label}</span>
        <span className={`shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
          {Icons.ChevronDown}
        </span>
      </button>

      {/* Group Items */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="ml-4 mt-1 space-y-0.5 border-l border-slate-700/50 pl-3">
          {group.subGroups ? (
            // Sub-grouped items (보안 기능 관리)
            group.subGroups.map((subGroup) => (
              <div key={subGroup.label} className="mb-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-medium px-3 py-1.5">
                  {subGroup.label}
                </p>
                {subGroup.items.map((item) => (
                  <SidebarItem key={item.href} item={item} pathname={pathname} />
                ))}
              </div>
            ))
          ) : (
            // Flat items
            group.items?.map((item) => (
              <SidebarItem key={item.href} item={item} pathname={pathname} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Sidebar Item Component
// ============================================================
function SidebarItem({ item, pathname }: { item: MenuItem; pathname: string }) {
  const isActive = pathname === item.href;

  return (
    <Link
      href={item.href}
      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150
        ${isActive
          ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 shadow-[0_0_10px_rgba(6,182,212,0.1)]'
          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
        }`}
    >
      <span className={`shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`}>
        {item.icon}
      </span>
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

// ============================================================
// Main AdminSidebar Component
// ============================================================
interface AdminSidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function AdminSidebar({ isMobileOpen, onCloseMobile }: AdminSidebarProps) {
  const pathname = usePathname() || '/';
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    monitoring: true,
    users: false,
    security: true,
    customer: false,
  });

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-6 border-b border-slate-700/50">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-bold text-white tracking-tight">CERT SecurityAI Lab</p>
            <p className="text-[10px] text-slate-400">관리자 대시보드</p>
          </div>
        </Link>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {MENU_GROUPS.map((group) => (
          <AccordionGroup
            key={group.id}
            group={group}
            isOpen={openGroups[group.id]}
            onToggle={() => toggleGroup(group.id)}
            pathname={pathname}
          />
        ))}
      </nav>

      {/* User Info */}
      <div className="px-4 py-4 border-t border-slate-700/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold">
            A
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-white truncate">관리자</p>
            <p className="text-[10px] text-slate-400 truncate">Admin Console</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[280px] lg:fixed lg:inset-y-0 bg-[#0a0f1a] border-r border-slate-700/50 z-40">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
          />
          {/* Sidebar */}
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-[#0a0f1a] border-r border-slate-700/50 transform transition-transform duration-300 ease-in-out">
            {/* Close Button */}
            <button
              onClick={onCloseMobile}
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
