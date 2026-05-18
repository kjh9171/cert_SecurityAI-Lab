'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Shield, Crown, LayoutDashboard, Server, FileText, CreditCard,
  Target, MessageSquare, Activity, ChevronRight, LogOut, User, Settings,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useEffect, useState } from 'react';
import NoticePopup from '@/components/dashboard/NoticePopup';
import { hasFeature, PLAN_LABELS } from '@/lib/plan-features';
import type { PlanType } from '@/lib/plan-features';

type PlanFeatureKey = 'maxDiagnosisPerMonth' | 'maxAssets' | 'aiAnalysis' | 'zeroDayScanning' | 'pdfDownload' | 'apiAccess' | 'prioritySupport' | 'advancedReports' | 'gapAnalysis' | 'operationStatement';

const ALL_MENU_ITEMS = [
  { href: '/dashboard', label: '대시보드', icon: LayoutDashboard, pageKey: 'dashboard', requiredFeature: null as PlanFeatureKey | null },
  { href: '/assets', label: '자산 관리', icon: Server, pageKey: 'assets', requiredFeature: null },
  { href: '/diagnose', label: '서버 진단', icon: Activity, pageKey: 'diagnose', requiredFeature: null },
  { href: '/report', label: '보고서', icon: FileText, pageKey: 'report', requiredFeature: null },
  { href: '/gap-analysis', label: '갭 분석', icon: Target, pageKey: 'gap-analysis', requiredFeature: 'gapAnalysis' as PlanFeatureKey },
  { href: '/operation-statement', label: '운영명세서', icon: Shield, pageKey: 'operation-statement', requiredFeature: 'operationStatement' as PlanFeatureKey },
  { href: '/boards', label: '고객 센터', icon: MessageSquare, pageKey: 'boards', requiredFeature: null },
  { href: '/billing', label: '빌딩 & 플랜', icon: CreditCard, pageKey: 'billing', requiredFeature: null },
  { href: '/settings', label: '계정 설정', icon: Settings, pageKey: 'settings', requiredFeature: null },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [redirectAttempted, setRedirectAttempted] = useState(false);
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});
  const [permsLoaded, setPermsLoaded] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated' && !redirectAttempted) {
      setRedirectAttempted(true);
      router.push('/login');
    }
  }, [status, redirectAttempted, router]);

  useEffect(() => {
    if (session?.user?.id) {
      fetch('/api/me/permissions')
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            const permMap: Record<string, boolean> = {};
            data.forEach((p: any) => {
              permMap[p.pageKey] = p.canRead;
            });
            setPermissions(permMap);
          }
        })
        .catch(() => {})
        .finally(() => setPermsLoaded(true));
    }
  }, [session]);

  if (status === 'loading' || !permsLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500 mx-auto mb-4" />
          <p className="text-slate-400 text-sm">세션 확인 중...</p>
        </div>
      </div>
    );
  }

  const userPlan = (session?.user as any)?.plan || 'FREE';
  const userRole = (session?.user as any)?.role || 'USER';

  const menuItems = ALL_MENU_ITEMS.filter(item => {
    const hasAccess = permissions[item.pageKey] !== false;
    if (!hasAccess) return false;
    if (item.requiredFeature && !hasFeature(userPlan, item.requiredFeature)) return false;
    return true;
  });

  const currentPageKey = ALL_MENU_ITEMS.find(item => item.href === pathname)?.pageKey;
  if (currentPageKey && permissions[currentPageKey] === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <Shield className="h-16 w-16 text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">접근 권한 없음</h2>
          <p className="text-slate-400 mb-4">이 페이지에 대한 접근 권한이 없습니다.</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
          >
            대시보드로 이동
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-40 h-screen w-[264px] border-r border-slate-800 bg-slate-900/50">
        <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-6">
          <Shield className="h-8 w-8 text-cyan-500" />
          <span className="text-lg font-bold text-white">CERTLAB AI</span>
        </div>

        <nav className="p-4">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-cyan-600/20 text-cyan-400'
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
          <Link href="/settings" className="block mb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-900/50">
                <User className="h-5 w-5 text-cyan-400" />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="truncate text-sm font-medium text-white">{session.user?.name}</p>
                <p className="truncate text-xs text-slate-500">{session.user?.email}</p>
              </div>
            </div>
          </Link>
          <div className="flex flex-wrap gap-1 mb-3">
            <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${
              userPlan === 'PREMIUM' ? 'bg-yellow-900/30 text-yellow-400 border-yellow-800' :
              userPlan === 'STANDARD' ? 'bg-cyan-900/30 text-cyan-400 border-cyan-800' :
              'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              {userPlan === 'PREMIUM' && <Crown className="h-3 w-3" />}
              {PLAN_LABELS[userPlan as PlanType] || userPlan}
            </div>
            {(userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border bg-purple-900/30 text-purple-400 border-purple-800">
                <Shield className="h-3 w-3" />
                {userRole === 'SUPER_ADMIN' ? '최고관리자' : '관리자'}
              </span>
            )}
          </div>
          <button onClick={() => signOut({ callbackUrl: '/' })}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm text-slate-400 hover:bg-slate-800 hover:text-white transition-colors">
            <LogOut className="h-5 w-5" /> 로그아웃
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="pl-[264px]">
        {/* Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
          <div className="flex h-full items-center justify-between px-6">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Link href="/dashboard" className="hover:text-cyan-400">대시보드</Link>
              {pathname !== '/dashboard' && (
                <>
                  <ChevronRight className="h-4 w-4" />
                  <span className="text-white">
                    {menuItems.find(item => item.href === pathname)?.label || ''}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${
                userPlan === 'PREMIUM' ? 'bg-yellow-900/30 text-yellow-400 border-yellow-800' :
                userPlan === 'STANDARD' ? 'bg-cyan-900/30 text-cyan-400 border-cyan-800' :
                'bg-slate-800 text-slate-400 border-slate-700'
              }`}>
                {userPlan === 'PREMIUM' && <Crown className="h-3 w-3" />}
                {PLAN_LABELS[userPlan as PlanType] || userPlan}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>
      {/* 공지사항 팝업 알림 */}
      <NoticePopup />
    </div>
  );
}
