'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Shield, 
  LayoutDashboard, 
  Server, 
  FileText, 
  CreditCard,
  Target,
  MessageSquare,
  ChevronRight,
  LogOut,
  User
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useEffect, useState } from 'react';

const menuItems = [
  { href: '/dashboard', label: '대시보드', icon: LayoutDashboard },
  { href: '/diagnose', label: '서버 진단', icon: Server },
  { href: '/gap-analysis', label: '갭 분석', icon: Target },
  { href: '/operation-statement', label: '운영명세서', icon: Shield },
  { href: '/documents', label: '인증 문서', icon: FileText },
  { href: '/boards', label: '고객 센터', icon: MessageSquare },
  { href: '/billing', label: '빌링 & 플랜', icon: CreditCard },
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

  useEffect(() => {
    if (status === 'unauthenticated' && !redirectAttempted) {
      setRedirectAttempted(true);
      router.push('/login');
    }
  }, [status, redirectAttempted, router]);

  if (status === 'loading') {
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

  const userRole = (session.user as any)?.role || 'USER';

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
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-900/50">
              <User className="h-5 w-5 text-cyan-400" />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="truncate text-sm font-medium text-white">{session.user?.name}</p>
              <p className="truncate text-xs text-slate-500">{session.user?.email}</p>
            </div>
          </div>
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
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-400">
                플랜: <span className="text-cyan-400 font-medium">{(session.user as any)?.plan || 'FREE'}</span>
              </span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
