'use client';

import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useCallback, useRef } from 'react';
import { 
  Shield, 
  Users, 
  Server, 
  CreditCard, 
  MessageSquare, 
  FileText,
  LogOut,
  Settings,
  FileCheck,
  Eye,
  LayoutDashboard,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { logActivity } from '@/lib/activity-logger';

const adminMenuItems = [
  { href: '/admin', label: '대시보드', icon: Shield },
  { href: '/admin/users', label: '유저 관리', icon: Users },
  { href: '/admin/controls', label: '통제항목 관리', icon: Server },
  { href: '/admin/scripts', label: '스크립트 관리', icon: FileText },
  { href: '/admin/payments', label: '결제 관리', icon: CreditCard },
  { href: '/admin/boards', label: '게시판 관리', icon: MessageSquare },
  { href: '/admin/policies', label: '정책 관리', icon: FileCheck },
  { href: '/admin/logs', label: '로그 모니터링', icon: FileText },
  { href: '/admin/diagnose', label: '서버 진단', icon: Eye },
  { href: '/admin/gap-analysis', label: 'Gap Analysis', icon: Eye },
  { href: '/admin/operation-statement', label: '운영명세서', icon: FileText },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const userIdRef = useRef<string | null>(null);

  const getCurrentUser = useCallback(() => {
    if (session?.user?.id) {
      userIdRef.current = session.user.id;
    }
    return userIdRef.current;
  }, [session]);

  const handleClick = useCallback(async (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    const userId = getCurrentUser();
    if (!userId) return;

    const clickedElement = target.closest('button, a, [role="button"]');
    if (!clickedElement) return;

    const element = clickedElement as HTMLElement;
    const tagName = element.tagName.toLowerCase();
    
    let action = 'CLICK';
    let targetResource = '';
    let metadata: Record<string, unknown> = {};

    if (tagName === 'a') {
      const href = element.getAttribute('href');
      if (href && href.startsWith('/')) {
        action = 'NAVIGATE';
        targetResource = href;
      }
    } else if (tagName === 'button') {
      const buttonText = element.textContent?.trim() || '';
      const buttonType = element.getAttribute('type') || 'button';
      targetResource = buttonType === 'submit' ? 'SUBMIT_BUTTON' : 'BUTTON_CLICK';
      metadata = { buttonText: buttonText.substring(0, 50), buttonType };
    }

    if (targetResource) {
      const userEmail = (session?.user as any)?.email || 'unknown';
      const userName = (session?.user as any)?.name || userEmail;

      await logActivity({
        userId,
        userName,
        userEmail,
        actionType: action,
        targetResource,
        ipAddress: '',
        userAgent: navigator.userAgent,
        metadata,
      }).catch(() => {});
    }
  }, [session, getCurrentUser]);

  useEffect(() => {
    const userId = (session?.user as any)?.id;
    if (userId) {
      userIdRef.current = userId;
    }
  }, [session]);

  useEffect(() => {
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [handleClick]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500" />
      </div>
    );
  }

  if (!session) {
    router.push('/login');
    return null;
  }

  const userRole = (session.user as any)?.role || 'USER';
  if (userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN') {
    router.push('/dashboard');
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-40 h-screen w-[264px] border-r border-slate-800 bg-slate-900/50">
        <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-6">
          <Shield className="h-8 w-8 text-red-500" />
          <span className="text-lg font-bold text-white">ADMIN</span>
        </div>

        <nav className="p-4">
          <ul className="space-y-1">
            {adminMenuItems.map((item) => {
              const isActive = pathname === item.href || 
                (item.href !== '/admin' && pathname.startsWith(item.href));
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-red-600/20 text-red-400'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="absolute bottom-0 w-full border-t border-slate-800 p-4">
          <Link
            href="/dashboard"
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm text-slate-400 hover:bg-slate-800 hover:text-white transition-colors mb-1"
          >
            <LayoutDashboard className="h-5 w-5" />
            사용자 대시보드
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LogOut className="h-5 w-5" />
            로그아웃
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-[264px] min-h-screen p-6">
        {children}
      </main>
    </div>
  );
}
