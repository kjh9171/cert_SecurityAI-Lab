import Link from 'next/link'

export default function HomePage() {
  const navItems = [
    { id: 'dashboard', label: '대시보드', href: '/scan' },
    { id: 'checklist', label: '체크리스트', href: '/checklist' },
    { id: 'reports', label: '보고서', href: '/reports' },
    { id: 'gap-analysis', label: 'Gap 분석', href: '/gap-analysis' },
    { id: 'billing', label: '결제', href: '/billing' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-cyan-950 to-slate-900 text-white">
      {/* Header */}
      <header className="border-b border-cyan-800/30 backdrop-blur-sm bg-black/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
                SecuAudit
              </h1>
              <p className="text-xs text-slate-400">CERT Security Lab</p>
            </div>
          </div>
          
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map(item => (
              <Link 
                key={item.id} 
                href={item.href}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-cyan-500/20 transition"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium">Admin</p>
              <p className="text-xs text-slate-400">admin@example.com</p>
            </div>
            <button className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 rounded-lg text-sm font-medium transition">
              로그아웃
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <div className="mb-8 p-6 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 rounded-xl backdrop-blur-sm">
          <h2 className="text-2xl font-bold mb-2">안녕하세요, 관리자님 👋</h2>
          <p className="text-slate-300">보안 감사 시스템을 통해 조직의 보안 상태를 관리하고 개선해보세요.</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Link href="/scan" className="group p-6 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 rounded-xl transition backdrop-blur-sm">
            <div className="w-12 h-12 bg-cyan-500/20 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold mb-1">스캔 시작</h3>
            <p className="text-sm text-slate-400">새 보안 감사 스캔을 생성하고 분석해보세요</p>
          </Link>

          <Link href="/checklist" className="group p-6 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 rounded-xl transition backdrop-blur-sm">
            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2">
                <path d="M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold mb-1">체크리스트</h3>
            <p className="text-sm text-slate-400">보안 체크리스트를 관리하고 상태를 확인해보세요</p>
          </Link>

          <Link href="/reports" className="group p-6 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 rounded-xl transition backdrop-blur-sm">
            <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" />
                <path d="M14 2v6h6 M16 13H8 M16 17H8 M10 9H8" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold mb-1">보고서</h3>
            <p className="text-sm text-slate-400">보안 감사 결과를 보고서로 확인해보세요</p>
          </Link>
        </div>

        {/* Recent Activity */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-700">
            <h3 className="font-semibold">최근 활동</h3>
          </div>
          <div className="divide-y divide-slate-700">
            <div className="px-6 py-4 flex items-center gap-4 hover:bg-slate-800/50 transition">
              <div className="w-10 h-10 bg-cyan-500/10 rounded-full flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2">
                  <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="font-medium">새 스캔 시작</p>
                <p className="text-sm text-slate-400">보안 감사 스캔이 시작되었습니다</p>
              </div>
              <span className="text-sm text-slate-500">2 분 전</span>
            </div>
            <div className="px-6 py-4 flex items-center gap-4 hover:bg-slate-800/50 transition">
              <div className="w-10 h-10 bg-purple-500/10 rounded-full flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2">
                  <path d="M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="font-medium">체크리스트 업데이트</p>
                <p className="text-sm text-slate-400">보안 체크리스트가 버전 2.0 으로 업데이트되었습니다</p>
              </div>
              <span className="text-sm text-slate-500">1 시간 전</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
