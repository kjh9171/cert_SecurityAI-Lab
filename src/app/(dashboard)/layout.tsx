'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Shield, Crown, LayoutDashboard, Server, FileText, CreditCard,
  Target, MessageSquare, Activity, ChevronRight, LogOut, User, Settings,
  FolderCheck, Users, ClipboardCheck, Eye,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useEffect, useRef } from 'react';
import NoticePopup from '@/components/dashboard/NoticePopup';
import { hasFeature, PLAN_LABELS } from '@/lib/plan-features';
import type { PlanType } from '@/lib/plan-features';

type PlanFeatureKey = 'maxDiagnosisPerMonth' | 'maxAssets' | 'aiAnalysis' | 'zeroDayScanning' | 'pdfDownload' | 'apiAccess' | 'prioritySupport' | 'advancedReports' | 'gapAnalysis' | 'operationStatement';

const ALL_MENU_ITEMS = [
  { href: '/dashboard', label: '대시보드', icon: LayoutDashboard, pageKey: 'dashboard', requiredFeature: null as PlanFeatureKey | null },
  { href: '/assets', label: '자산 관리', icon: Server, pageKey: 'assets', requiredFeature: null },
  { href: '/diagnose', label: '서버 진단', icon: Activity, pageKey: 'diagnose', requiredFeature: null },
  { href: '/operation-statement', label: '운영명세서', icon: ClipboardCheck, pageKey: 'operation-statement', requiredFeature: 'operationStatement' as PlanFeatureKey },
  { href: '/report', label: '보고서', icon: FileText, pageKey: 'report', requiredFeature: null },
  { href: '/evidence', label: '증적 관리', icon: FolderCheck, pageKey: 'evidence', requiredFeature: null },
  { href: '/interviews', label: '인터뷰 관리', icon: Users, pageKey: 'interviews', requiredFeature: null },
  { href: '/audit', label: '감사 관리', icon: Eye, pageKey: 'audit', requiredFeature: null },
  { href: '/gap-analysis', label: 'Gap 분석', icon: Target, pageKey: 'gap-analysis', requiredFeature: 'gapAnalysis' as PlanFeatureKey },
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
  const redirectAttempted = useRef(false);

  useEffect(() => {
    if (status === 'unauthenticated' && !redirectAttempted.current) {
      redirectAttempted.current = true;
      router.replace('/login');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const userPlan = (session?.user as any)?.plan || 'FREE';
  const userRole = (session?.user as any)?.role || 'USER';

  const menuItems = ALL_MENU_ITEMS.filter(item => {
    if (item.requiredFeature && !hasFeature(userPlan, item.requiredFeature)) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-40 h-screen w-[260px] bg-white border-r border-gray-200 flex flex-col">
        <div className="h-16 border-b border-gray-200 px-5 flex flex-col justify-center">
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-indigo-600" />
            <span className="text-sm font-bold text-gray-900">CERT Security Lab</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5">SecuAudit v2.0</p>
        </div>

        <nav className="flex-1 p-3 overflow-y-auto">
          <ul className="space-y-0.5">
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100">
              <User className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="truncate text-sm font-medium text-gray-900">{session.user?.name}</p>
              <p className="truncate text-xs text-gray-500">{session.user?.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-3">
            <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${
              userPlan === 'PREMIUM' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
              userPlan === 'STANDARD' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
              'bg-gray-100 text-gray-600 border-gray-200'
            }`}>
              {userPlan === 'PREMIUM' && <Crown className="h-3 w-3" />}
              플랜: {PLAN_LABELS[userPlan as PlanType] || userPlan}
            </div>
          </div>
          <button onClick={() => signOut({ callbackUrl: '/' })}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors">
            <LogOut className="h-4 w-4" /> 로그아웃
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 ml-[260px]">
        {/* Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-gray-200 bg-white/80 backdrop-blur-md">
          <div className="flex h-full items-center justify-between px-6">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Link href="/dashboard" className="hover:text-indigo-600">대시보드</Link>
              {pathname !== '/dashboard' && (
                <>
                  <ChevronRight className="h-4 w-4" />
                  <span className="text-gray-900 font-medium">
                    {menuItems.find(item => item.href === pathname)?.label || ''}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${
                userPlan === 'PREMIUM' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                userPlan === 'STANDARD' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                'bg-gray-100 text-gray-600 border-gray-200'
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
