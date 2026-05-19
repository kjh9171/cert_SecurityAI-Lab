'use client';

import { LayoutDashboard, Users, Server, Activity, FileText, ClipboardList, BarChart2, MessageSquare, LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const adminMenu = [
    { id: 'dashboard', label: '대시보드', icon: LayoutDashboard, path: '/admin' },
    { id: 'users', label: '유저관리', icon: Users, path: '/admin/users' },
    { id: 'assets', label: '자산관리', icon: Server, path: '/admin/assets' },
    { id: 'diagnoses', label: '진단관리', icon: Activity, path: '/admin/diagnoses' },
    { id: 'scripts', label: '스크립트관리', icon: FileText, path: '/admin/scripts' },
    { id: 'reports', label: '보고서관리', icon: FileText, path: '/admin/reports' },
    { id: 'operations', label: '운영명세서관리', icon: ClipboardList, path: '/admin/operations' },
    { id: 'gap-analysis', label: 'Gap 분석관리', icon: BarChart2, path: '/admin/gap-analysis' },
    { id: 'support', label: '고객센터관리', icon: MessageSquare, path: '/admin/support' },
    { id: 'logs', label: '로그관리', icon: LogOut, path: '/admin/logs' },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans">
      <aside className="w-[260px] bg-slate-800 text-white flex flex-col">
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-400 rounded-lg flex items-center justify-center font-bold text-lg">A</div>
          <div>
            <div className="font-semibold text-base">SecuAudit Admin</div>
            <div className="text-xs text-slate-400 mt-1">관리자 대시보드</div>
          </div>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto">
          {adminMenu.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;
            return (
              <Link 
                key={item.id}
                href={item.path}
                className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm transition-colors ${isActive ? 'bg-blue-400 text-white font-medium' : 'text-slate-300 hover:bg-slate-700/50'}`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs">
          <div className="mb-2 text-slate-400">관리자 정보</div>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 h-7 bg-blue-400 rounded-full flex items-center justify-center font-bold text-[12px]">A</div>
            <div className="flex-1">
              <div className="font-medium">admin@example.com</div>
              <div className="text-slate-400 text-[10px]">SUPER_ADMIN</div>
            </div>
          </div>
          <button 
            onClick={() => {}}
            className="w-full py-2 bg-white/10 border-none rounded-md text-white text-xs cursor-pointer hover:bg-white/20 transition-colors"
          >
            로그아웃
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
