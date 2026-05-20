import React, { useState, useEffect } from 'react';
import { User } from '../App';
import { request } from '../services/api';

interface Subscription {
  plan_type: string;
  status: string;
  period_end: string;
}

interface SidebarProps {
  navItems: { id: string; label: string; icon: string }[];
  activePage: string;
  onNavigate: (page: string) => void;
  user: User;
  onLogout: () => void;
}

const ICONS: Record<string, React.FC<{ size?: number; className?: string }>> = {
  LayoutDashboard: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <rect width="7" height="9" x="14" y="4" rx="2" /><path d="M3 9h18" /><path d="M5 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
    </svg>
  ),
  Server: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <rect width="20" height="8" x="2" y="2" rx="2" /><rect width="20" height="8" x="2" y="14" rx="2" /><line x1="6" x2="6.01" y1="6" y2="6" /><line x1="6" x2="6.01" y1="18" y2="18" />
    </svg>
  ),
  Activity: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
  ClipboardList: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <rect width="8" height="4" x="8" y="2" rx="1" /><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" /><path d="M9 14h6" /><path d="M9 18h6" />
    </svg>
  ),
  BarChart2: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <line x1="12" x2="12" y1="20" y2="10" /><line x1="18" x2="18" y1="20" y2="4" /><line x1="6" x2="6" y1="20" y2="16" />
    </svg>
  ),
  FileText: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M15 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V7Z" /><path d="M14 2v4a2 2 0 002 2h4" />
    </svg>
  ),
  Shield: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  HelpCircle: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>
    </svg>
  ),
  CreditCard: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="12" y2="12"/><line x1="6" x2="10" y1="16" y2="16"/>
    </svg>
  ),
  Settings: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  User: ({ size = 20, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
};

const roleLabels: Record<string, string> = {
  admin: '관리자',
  organization_admin: '조직관리자',
  security_manager: '보안매니저',
  compliance_officer: '컴플라이언스',
  viewer: '사용자',
};

const planLabels: Record<string, string> = {
  basic: '베이직',
  pro: '프로',
  enterprise: '엔터프라이즈',
};

export default function Sidebar({ navItems, activePage, onNavigate, user, onLogout }: SidebarProps) {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    request('/payments/me').then((data: any) => {
      if (data && data.length > 0) {
        setSubscription(data[0]);
      }
    }).catch(() => {});
  }, []);

  const planColors: Record<string, string> = {
    basic: 'bg-gray-500',
    pro: 'bg-blue-500',
    enterprise: 'bg-purple-500',
  };

  return (
    <>
      <aside 
        className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 h-screen sticky top-0"
        role="navigation"
        aria-label="주요 메뉴"
      >
        {/* 로고 */}
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg text-white shadow-lg shadow-blue-500/30">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <div>
              <div className="font-bold text-white text-sm tracking-wide">CERT SecuAudit</div>
              <div className="text-xs text-slate-500">v2.0</div>
            </div>
          </div>
        </div>

        {/* 네비게이션 */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ id, label, icon }) => {
            const Icon = ICONS[icon];
            const active = activePage === id;
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  active 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' 
                    : 'hover:bg-slate-800 hover:text-slate-100 text-slate-400'
                }`}
              >
                {Icon && <Icon size={18} className={active ? 'text-white' : ''} />}
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* 사용자 정보 + 로그아웃 */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          {/* 요금제 정보 (왼쪽 하단) */}
          {subscription && (
            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700">
              <div className="flex items-center gap-2 mb-2">
                <span className={`w-2 h-2 rounded-full ${planColors[subscription.plan_type] || 'bg-gray-500'}`} />
                <span className="text-xs font-medium text-white">{planLabels[subscription.plan_type] || subscription.plan_type}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${subscription.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                  {subscription.status === 'approved' ? '활성' : '대기'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                만료: {subscription.period_end ? new Date(subscription.period_end).toLocaleDateString('ko-KR') : '-'}
              </p>
            </div>
          )}
          
          <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-800/50">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold shadow-lg">
              {user.name?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.name}</p>
              <p className="text-[10px] text-slate-400 truncate">{roleLabels[user.role] || user.role}</p>
            </div>
            <button onClick={() => setShowSettings(true)} className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          </div>
          <button 
            onClick={onLogout} 
            className="w-full flex items-center gap-2 text-xs text-slate-400 hover:text-white py-2 px-3 rounded-lg hover:bg-slate-800 transition"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
            로그아웃
          </button>
        </div>
      </aside>

      {/* 사용자 설정 모달 */}
      {showSettings && (
        <UserSettingsModal user={user} onClose={() => setShowSettings(false)} />
      )}
    </>
  );
}

function UserSettingsModal({ user, onClose }: { user: User; onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');
  const [form, setForm] = useState({ name: user.name || '', email: user.email || '' });
  const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleProfileSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await request(`/users/${user.id}`, { 
        method: 'PATCH', 
        body: JSON.stringify({ name: form.name }) 
      });
      setMessage({ type: 'success', text: '프로필이 업데이트되었습니다.' });
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || '프로필 업데이트 실패' });
    }
    setSaving(false);
  };

  const handlePasswordChange = async () => {
    if (passwordForm.new !== passwordForm.confirm) {
      setMessage({ type: 'error', text: '새 비밀번호가 일치하지 않습니다.' });
      return;
    }
    if (passwordForm.new.length < 8) {
      setMessage({ type: 'error', text: '비밀번호는 8자 이상이어야 합니다.' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await request('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: passwordForm.current,
          new_password: passwordForm.new
        })
      });
      setMessage({ type: 'success', text: '비밀번호가 변경되었습니다.' });
      setPasswordForm({ current: '', new: '', confirm: '' });
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || '비밀번호 변경 실패' });
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">사용자 설정</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        
        <div className="flex border-b border-gray-100">
          <button onClick={() => setActiveTab('profile')} className={`flex-1 py-3 text-sm font-medium border-b-2 transition ${activeTab === 'profile' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}>
            👤 프로필
          </button>
          <button onClick={() => setActiveTab('password')} className={`flex-1 py-3 text-sm font-medium border-b-2 transition ${activeTab === 'password' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}>
            🔐 비밀번호
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
                <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">이메일</label>
                <input type="email" value={form.email} disabled
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-gray-50 text-gray-500" />
                <p className="text-xs text-gray-400 mt-1">이메일은 변경할 수 없습니다.</p>
              </div>
              <button onClick={handleProfileSave} disabled={saving}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50">
                {saving ? '저장 중...' : '변경사항 저장'}
              </button>
            </div>
          )}

          {activeTab === 'password' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">현재 비밀번호</label>
                <input type="password" value={passwordForm.current} onChange={e => setPasswordForm(p => ({ ...p, current: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">새 비밀번호</label>
                <input type="password" value={passwordForm.new} onChange={e => setPasswordForm(p => ({ ...p, new: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">새 비밀번호 확인</label>
                <input type="password" value={passwordForm.confirm} onChange={e => setPasswordForm(p => ({ ...p, confirm: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <button onClick={handlePasswordChange} disabled={saving || !passwordForm.current || !passwordForm.new}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50">
                {saving ? '변경 중...' : '비밀번호 변경'}
              </button>
            </div>
          )}

          {message && (
            <div className={`mt-4 p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              {message.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}