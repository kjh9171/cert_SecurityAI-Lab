import React, { useState, useEffect, lazy, Suspense } from 'react';
import { auth, setAuthToken, getAuthToken } from './services/api';
import { ToastProvider } from './components/Toast';
import { useKeyboardShortcuts } from './components/KeyboardShortcuts';
import Sidebar from './components/Sidebar';

// Lazy load pages for performance
const HomePage = lazy(() => import('./pages/HomePage').then(m => ({ default: m.default })));
const SignupPage = lazy(() => import('./pages/SignupPage').then(m => ({ default: m.default })));
const RecoveryPage = lazy(() => import('./pages/RecoveryPage').then(m => ({ default: m.default })));
const LoginPage = lazy(() => import('./pages/LoginPage').then(m => ({ default: m.default })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.default })));
const AssetsPage = lazy(() => import('./pages/AssetsPage').then(m => ({ default: m.default })));
const AuditPage = lazy(() => import('./pages/AuditPage').then(m => ({ default: m.default })));
const OperationsPage = lazy(() => import('./pages/OperationsPage').then(m => ({ default: m.default })));
const GapAnalysisPage = lazy(() => import('./pages/GapAnalysisPage').then(m => ({ default: m.default })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then(m => ({ default: m.default })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.default })));
const CustomerCenterPage = lazy(() => import('./pages/CustomerCenterPage').then(m => ({ default: m.default })));
const SubscriptionPage = lazy(() => import('./pages/SubscriptionPage').then(m => ({ default: m.default })));

export type User = { id: string; name: string; email: string; role: string };

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState('dashboard');
  const [authMode, setAuthMode] = useState<'home' | 'login' | 'signup' | 'recovery'>('home');
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Keyboard shortcuts
  const shortcuts = [
    { key: '1', action: () => setPage('dashboard') },
    { key: '2', action: () => setPage('assets') },
    { key: '3', action: () => setPage('audit') },
    { key: '4', action: () => setPage('operations') },
    { key: '5', action: () => setPage('gap') },
    { key: '6', action: () => setPage('reports') },
    { key: '7', action: () => setPage('customer') },
    { key: '8', action: () => setPage('subscription') },
    { key: '?', action: () => setShowShortcuts(s => !s) },
    { key: 'Escape', action: () => setSidebarOpen(false) },
  ];
  useKeyboardShortcuts(shortcuts);

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      auth.me().then(setUser).catch(() => setAuthToken(null)).finally(() => setLoading(false));
    } else { setLoading(false); }
  }, []);

  const handleLogin = async (email: string, password: string) => {
    const res = await auth.login(email, password);
    setAuthToken(res.token);
    setUser(res.user);
    setPage('dashboard');
  };

  const handleLogout = () => { setAuthToken(null); setUser(null); setPage('dashboard'); setAuthMode('home'); };

  const handleNavigate = (pageId: string) => {
    setPage(pageId);
    setSidebarOpen(false);
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900">
        <div className="text-white text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-900"><div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>}>
        {authMode === 'home' && <HomePage onLogin={handleLogin} onSignup={() => setAuthMode('signup')} onRecovery={() => setAuthMode('recovery')} />}
        {authMode === 'signup' && <SignupPage onBack={() => setAuthMode('home')} onSuccess={() => setAuthMode('home')} />}
        {authMode === 'recovery' && <RecoveryPage onBack={() => setAuthMode('home')} onSuccess={() => setAuthMode('home')} />}
        {authMode === 'login' && <LoginPage onLogin={handleLogin} onSignup={() => setAuthMode('signup')} onRecovery={() => setAuthMode('recovery')} />}
      </Suspense>
    );
  }

  const isAdmin = user.role === 'admin';
  const navItems = [
    { id: 'dashboard', label: '대시보드', icon: 'LayoutDashboard' },
    { id: 'assets', label: '자산 관리', icon: 'Server' },
    { id: 'audit', label: '서버 진단', icon: 'Activity' },
    { id: 'operations', label: '운영명세서', icon: 'ClipboardList' },
    { id: 'gap', label: '갭 분석', icon: 'BarChart2' },
    { id: 'reports', label: '보고서', icon: 'FileText' },
    { id: 'customer', label: '고객센터', icon: 'HelpCircle' },
    { id: 'subscription', label: '요금제', icon: 'CreditCard' },
    ...(isAdmin ? [{ id: 'admin', label: '관리자', icon: 'Shield' }] : []),
  ];

  return (
    <div className="flex h-screen bg-gray-50 text-gray-800 antialiased">
      {/* 모바일용 사이드바 오버레이 */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      {/* 사이드바 */}
      <div className={`
        fixed lg:relative z-50 h-full transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <Sidebar 
          navItems={navItems} 
          activePage={page} 
          onNavigate={handleNavigate} 
          user={user} 
          onLogout={handleLogout} 
        />
      </div>

      {/* 모바일 헤더 */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 bg-slate-900 text-white sticky top-0 z-30">
          <button onClick={() => setSidebarOpen(true)} className="p-2 hover:bg-slate-800 rounded-lg transition">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <span className="font-bold">CERT SecuAudit</span>
          </div>
        </header>
        
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <Suspense fallback={<PageLoader />}>
            <div className="max-w-7xl mx-auto">
              {page === 'dashboard' && <DashboardPage user={user} />}
              {page === 'assets' && <AssetsPage />}
              {page === 'audit' && <AuditPage />}
              {page === 'operations' && <OperationsPage />}
              {page === 'gap' && <GapAnalysisPage />}
              {page === 'reports' && <ReportsPage />}
              {page === 'customer' && <CustomerCenterPage user={user} />}
              {page === 'subscription' && <SubscriptionPage />}
              {page === 'admin' && isAdmin && <AdminPage />}
            </div>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}