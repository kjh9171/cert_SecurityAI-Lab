import React, { useState, useEffect } from 'react';
import { auth, setAuthToken, getAuthToken } from './services/api';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import RecoveryPage from './pages/RecoveryPage';
import DashboardPage from './pages/DashboardPage';
import AssetsPage from './pages/AssetsPage';
import AuditPage from './pages/AuditPage';
import OperationsPage from './pages/OperationsPage';
import GapAnalysisPage from './pages/GapAnalysisPage';
import ReportsPage from './pages/ReportsPage';
import AdminPage from './pages/AdminPage';
import CustomerCenterPage from './pages/CustomerCenterPage';
import SubscriptionPage from './pages/SubscriptionPage';
import Sidebar from './components/Sidebar';

export type User = { id: string; name: string; email: string; role: string };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState('dashboard');
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'recovery'>('login');
  const [loading, setLoading] = useState(true);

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
  };

  const handleLogout = () => { setAuthToken(null); setUser(null); setPage('dashboard'); };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900">
        <div className="text-white text-center">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (authMode === 'signup') return <SignupPage onBack={() => setAuthMode('login')} onSuccess={() => setAuthMode('login')} />;
    if (authMode === 'recovery') return <RecoveryPage onBack={() => setAuthMode('login')} onSuccess={() => setAuthMode('login')} />;
    return <LoginPage onLogin={handleLogin} onSignup={() => setAuthMode('signup')} onRecovery={() => setAuthMode('recovery')} />;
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
      <Sidebar navItems={navItems} activePage={page} onNavigate={setPage} user={user} onLogout={handleLogout} />
      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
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
      </main>
    </div>
  );
}
