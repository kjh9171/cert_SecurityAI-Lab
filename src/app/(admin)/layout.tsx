'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Shield, 
  Users, 
  Server, 
  CreditCard, 
  MessageSquare, 
  FileText,
  LogOut,
  Settings,
  FileCheck
} from 'lucide-react';
import { signOut } from 'next-auth/react';

const adminMenuItems = [
  { href: '/admin', label: '대시보드', icon: Shield },
  { href: '/admin/users', label: '유저 관리', icon: Users },
  { href: '/admin/controls', label: '통제항목 관리', icon: Server },
  { href: '/admin/scripts', label: '스크립트 관리', icon: FileText },
  { href: '/admin/payments', label: '결제 관리', icon: CreditCard },
  { href: '/admin/boards', label: '게시판 관리', icon: MessageSquare },
  { href: '/admin/policies', label: '정책 관리', icon: FileCheck },
  { href: '/admin/logs', label: '로그 모니터링', icon: FileText },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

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
              <Link href="/admin" className="hover:text-red-400">관리자</Link>
              {pathname !== '/admin' && (
                <>
                  <span className="text-slate-600">/</span>
                  <span className="text-white">
                    {adminMenuItems.find(item => 
                      item.href === pathname || pathname.startsWith(item.href + '/')
                    )?.label || ''}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-400">
                관리자: <span className="text-white">{session.user?.name}</span>
              </span>
              <Link 
                href="/dashboard"
                className="text-sm text-slate-400 hover:text-white"
              >
                사용자 화면 →
              </Link>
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