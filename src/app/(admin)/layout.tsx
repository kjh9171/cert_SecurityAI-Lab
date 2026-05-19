'use client';

import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useCallback, useRef } from 'react';
import {
  LayoutDashboard,
  Server,
  Activity,
  ClipboardCheck,
  FileText,
  LogOut,
  ShieldCheck,
  Users,
  BarChart3,
  ClipboardList,
  MessageSquare,
  FileCode,
  ScrollText,
  AlertTriangle,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { logActivity } from '@/lib/activity-logger';

const adminMenuItems = [
  { href: '/admin', label: '대시보드', icon: LayoutDashboard },
  { href: '/admin/users', label: '유저 관리', icon: Users },
  { href: '/admin/assets', label: '자산 관리', icon: Server },
  { href: '/admin/diagnoses', label: '진단 관리', icon: Activity },
  { href: '/admin/scripts', label: '스크립트 관리', icon: FileCode },
  { href: '/admin/reports', label: '보고서 관리', icon: FileText },
  { href: '/admin/gap-analysis', label: 'Gap 분석 관리', icon: BarChart3 },
  { href: '/admin/operation-statement', label: '운영명세서 관리', icon: ClipboardList },
  { href: '/admin/support', label: '고객센터 관리', icon: MessageSquare },
  { href: '/admin/logs', label: '로그 관리', icon: ScrollText },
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
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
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

  const userName = (session.user as any)?.name || '';
  const userEmail = (session.user as any)?.email || '';
  const userInitial = userName ? userName.charAt(0).toUpperCase() : 'U';
  const planType = (session.user as any)?.planType || 'FREE';

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800 font-sans">
      {/* 통합 사이드바 (라이트 테마) */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col justify-between p-6 fixed h-full overflow-y-auto">

        {/* 상단 영역: 로고 및 메인 내비게이션 */}
        <div>
          {/* 브랜드 로고 */}
          <div className="flex items-center gap-2 mb-8 px-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600" />
            <span className="font-bold text-xl tracking-tight text-gray-900">CERTLAB AI</span>
          </div>

          {/* 서비스 서브 타이틀 */}
          <div className="px-2 mb-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Admin Console</p>
            <p className="text-[11px] text-gray-400">SecuAudit v2.0 관리</p>
          </div>

          {/* 기능 중심 관리자 메뉴 */}
          <nav className="space-y-1">
            {adminMenuItems.map((item) => {
              const isActive = pathname === item.href ||
                (item.href !== '/admin' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* 하단 영역: 플랜 정보, 사용자 프로필, 로그아웃 */}
        <div className="border-t border-gray-100 pt-6 space-y-4">
          {/* 플랜 정보 */}
          <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-500 space-y-1">
            <div className="flex justify-between">
              <span>플랜</span>
              <span className="font-semibold text-gray-700">{planType}</span>
            </div>
            <div className="flex justify-between">
              <span>역할</span>
              <span className="font-semibold text-indigo-600">{userRole}</span>
            </div>
          </div>

          {/* 사용자 프로필 */}
          <div className="flex items-center justify-between p-2 rounded-lg bg-gray-50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold text-xs">
                {userInitial}
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-800 truncate max-w-[80px]">{userName || '사용자'}</p>
                <p className="text-[10px] text-gray-500 truncate max-w-[80px]">{userEmail}</p>
              </div>
            </div>
            {userRole === 'SUPER_ADMIN' && (
              <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">최고관리자</span>
            )}
          </div>

          {/* 로그아웃 버튼 */}
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="flex items-center justify-center gap-2 w-full px-3 py-2 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>로그아웃</span>
          </button>
        </div>
      </aside>

      {/* 메인 콘텐츠 영역 */}
      <main className="ml-64 flex-1 p-8 overflow-y-auto min-h-screen">
        {children}
      </main>
    </div>
  );
}
