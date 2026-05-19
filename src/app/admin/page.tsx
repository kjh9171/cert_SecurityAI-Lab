// ============================================================
// 관리자 대시보드
// 관리자 기능: 유저관리, 자산관리, 진단관리, 스크립트관리, 
//             보고서관리, 운영명세서관리, Gap 분석관리, 고객센터, 로그관리
// ============================================================

'use client';

import { useState } from 'react';
import { LayoutDashboard, Users, Server, Activity, FileText, ClipboardList, BarChart2, MessageSquare, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function AdminDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // 관리자 메뉴 정의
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

  // KPI 데이터 (DB 에서 가져와야 함)
  const kpis = [
    { label: '총 이용자', value: '0', change: '+0', color: '#378ADD' },
    { label: '관리자', value: '1', change: '현재', color: '#639922' },
    { label: '등록 자산', value: '3', change: '초기 데이터', color: '#EF9F27' },
    { label: '진단 완료', value: '2/3', change: '67%', color: '#378ADD' },
  ];

  // 최근 활동 로그
  const recentActivities = [
    { id: 1, action: '자산 진단 완료', target: 'prod-web-01', time: '2026-05-15 14:30', user: 'user@example.com' },
    { id: 2, action: '운영명세서 작성', target: 'ISMS-P v2.0', time: '2026-05-15 12:15', user: 'user@example.com' },
    { id: 3, action: 'Gap 분석 생성', target: 'ISMS-P 2026', time: '2026-05-14 09:00', user: 'admin@example.com' },
    { id: 4, action: '보고서 다운로드', target: 'audit_report.pdf', time: '2026-05-13 16:45', user: 'user@example.com' },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans">
      {/* 사이드바 */}
      <aside className="w-[260px] bg-slate-800 text-white flex flex-col">
        {/* 로고 */}
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-400 rounded-lg flex items-center justify-center font-bold text-lg">A</div>
          <div>
            <div className="font-semibold text-base">SecuAudit Admin</div>
            <div className="text-xs text-slate-400 mt-1">관리자 대시보드</div>
          </div>
        </div>

        {/* 메뉴 */}
        <nav className="flex-1 p-4 overflow-y-auto">
          {adminMenu.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <Link 
                key={item.id}
                href={item.path}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm transition-colors ${isActive ? 'bg-blue-400 text-white font-medium' : 'text-slate-300 hover:bg-slate-700/50'}`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* 관리자 정보 */}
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
            onClick={() => router.push('/login')}
            className="w-full py-2 bg-white/10 border-none rounded-md text-white text-xs cursor-pointer hover:bg-white/20 transition-colors"
          >
            로그아웃
          </button>
        </div>
      </aside>

      {/* 메인 콘텐츠 */}
      <main className="flex-1 p-6">
        {/* 헤더 */}
        <header className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-semibold">관리자 대시보드</h1>
            <p className="mt-1 text-sm text-slate-500">시스템 전체 상태와 관리 기능을 한눈에 확인하세요</p>
          </div>
          <div className="px-5 py-3 bg-white rounded-lg shadow-sm text-base font-medium">
            <span className="text-slate-500">환영합니다,</span> 관리자님!
          </div>
        </header>

        {/* KPI 카드 */}
        <section className="grid grid-cols-[repeat(4,1fr)] gap-4 mb-6">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-xl p-5 shadow-sm">
              <div className="text-sm text-slate-500 mb-1">{kpi.label}</div>
              <div className={`text-3xl font-semibold ${kpi.color === '#639922' ? 'text-green-500' : kpi.color === '#EF9F27' ? 'text-yellow-500' : kpi.color === '#378ADD' ? 'text-blue-500' : 'text-blue-400'}`}>{kpi.value}</div>
              <div className="text-xs text-slate-400">{kpi.change}</div>
            </div>
          ))}
        </section>

        {/* 2 열 레이아웃 */}
        <div className="grid grid-cols-[2fr_1fr] gap-5">
          {/* 최근 활동 */}
          <section className="bg-white rounded-xl p-5 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-semibold">최근 활동</h2>
              <button className="px-3 py-1.5 bg-sky-50 text-blue-600 text-xs rounded-md cursor-pointer hover:bg-sky-100 transition-colors">전체 보기</button>
            </div>
            <div className="flex flex-col gap-3">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="px-4 py-3 bg-slate-50 rounded-lg text-sm">
                  <div className="font-medium mb-1">{activity.action}</div>
                  <div className="flex gap-3 text-xs text-slate-500">
                    <span><strong>{activity.target}</strong></span>
                    <span>·</span>
                    <span>{activity.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 빠른 액세스 */}
          <section className="bg-white rounded-xl p-5 shadow-sm">
            <h2 className="text-base font-semibold mb-4">빠른 액세스</h2>
            <div className="flex flex-col gap-2.5">
              {['유저 목록 조회', '자산 상태 확인', '진단 결과 검토', 'Gap 분석 보고'].map((action) => (
                <Link 
                  key={action}
                  href={'/admin'}
                  className={`flex items-center gap-2.5 p-2.5 bg-sky-50 rounded-lg text-blue-700 text-sm font-medium hover:bg-sky-100 transition-colors`}
                >
                  <div className="w-5 h-5 bg-blue-100 rounded-md flex items-center justify-center text-xs">⚡</div>
                  {action}
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* 시스템 상태 */}
        <section className="bg-white rounded-xl p-5 shadow-sm mt-6">
          <h2 className="text-base font-semibold mb-4">시스템 상태</h2>
          <div className="grid grid-cols-[repeat(4,1fr)] gap-4">
            {[
              { label: '데이터베이스', status: '연결됨', color: '#639922' },
              { label: '인증 서비스', status: '정상', color: '#639922' },
              { label: '파일 저장소', status: '연결됨', color: '#639922' },
              { label: 'AI 분석기', status: '가용', color: '#378ADD' },
            ].map((item) => (
              <div key={item.label} className={`py-3 px-4 rounded-lg text-center text-sm font-medium ${item.status === '연결됨' || item.status === '정상' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                <div className="mb-1">{item.label}</div>
                <div className="text-xs opacity-80">{item.status}</div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
