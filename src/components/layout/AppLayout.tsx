'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { NotificationBell } from '@/components/notifications/NotificationBell';

const navigation = [
  { name: '대시보드', href: '/dashboard', icon: '🏠' },
  { name: '자산관리', href: '/assets', icon: '🖥️' },
  { name: '서버진단', href: '/scan', icon: '🔍' },
  { name: '진단&보고서', href: '/reports', icon: '📋' },
  { name: '갭분석', href: '/gap', icon: '📊' },
  { name: '운영명세서', href: '/manual', icon: '📋' },
  { name: '공지사항', href: '/dashboard/notices', icon: '📢' },
  { name: '문의사항', href: '/inquiry', icon: '💬' },
  { name: '요금제', href: '/pricing', icon: '💎' },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status, update } = useSession();
  const pathname = usePathname();

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  // Profile editing
  const [editName, setEditName] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-[#0A0E1A]">
        <main className="max-w-4xl mx-auto px-4 py-10">
          {children}
        </main>
      </div>
    );
  }

  const canReview = session?.user?.role === 'ADMIN' || session?.user?.canInitiateIsmsReview === true;
  const navItems = session?.user?.role === 'ADMIN'
    ? [...navigation, { name: '검토항목', href: '/manual/review', icon: '📋' }, { name: '관리자', href: '/admin', icon: '⚙️' }]
    : canReview
      ? [...navigation, { name: '검토항목', href: '/manual/review', icon: '📋' }]
      : navigation;

  const openProfileModal = async () => {
    setProfileLoading(true);
    setShowProfileModal(true);
    setPwSuccess('');
    setPwError('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    try {
      const res = await fetch('/api/user/profile');
      if (res.ok) {
        const data = await res.json();
        setProfileData(data);
        setEditName(data.name || '');
        setEditCompany(data.company || '');
        setEditPhone(data.phone || '');
      }
    } catch { /* ignore */ }
    setProfileLoading(false);
  };

  const handleUpdateProfile = async () => {
    setProfileSaving(true);
    setProfileSuccess('');
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, company: editCompany, phone: editPhone }),
      });
      if (res.ok) {
        const data = await res.json();
        setProfileData(data);
        setProfileSuccess('프로필이 업데이트되었습니다.');
        update();
      }
    } catch { /* ignore */ }
    setProfileSaving(false);
  };

  const handleChangePassword = async () => {
    setPwError('');
    setPwSuccess('');

    if (!currentPassword) {
      setPwError('현재 비밀번호를 입력하세요.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('새 비밀번호는 최소 8자 이상이어야 합니다.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('새 비밀번호가 일치하지 않습니다.');
      return;
    }

    setPwSaving(true);
    try {
      const res = await fetch('/api/user/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: session?.user?.id,
          currentPassword,
          newPassword,
        }),
      });
      if (res.ok) {
        setPwSuccess('비밀번호가 성공적으로 변경되었습니다.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        const err = await res.json();
        setPwError(err.message || '비밀번호 변경에 실패했습니다.');
      }
    } catch {
      setPwError('비밀번호 변경 중 오류가 발생했습니다.');
    }
    setPwSaving(false);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[--bg-base]">
      {/* Sidebar */}
      <div className="hidden md:flex md:flex-shrink-0">
        <div className="flex flex-col w-64 bg-[--bg-surface] border-r border-[--border-default]">
          {/* Logo + Notification Bell */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-[--border-default]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[--accent-cyan] to-[--accent-blue] flex items-center justify-center text-[--text-primary] text-sm font-bold shadow-glow">
                C
              </div>
              <div>
                <span className="text-xs font-bold text-[--text-primary] tracking-tight">CERT</span>
                <span className="text-[10px] text-[--accent-cyan]/80 block -mt-0.5">SecuAudit 2.0</span>
              </div>
            </div>
            <NotificationBell />
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {navItems.map((item) => {
              const isActive = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-[--accent-cyan]/10 text-[--accent-cyan] border border-[--accent-cyan]/30'
                      : 'text-[--text-secondary] hover:text-[--text-primary] hover:bg-[--bg-surface]/30 border border-transparent'
                  }`}
                >
                  <span className={`text-base ${isActive ? '' : 'opacity-60'}`}>{item.icon}</span>
                  {item.name}
                  {isActive && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[--accent-cyan]/20" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* User section - clickable */}
          <div className="p-4 border-t border-[--border-default]">
            <button
              onClick={openProfileModal}
              className="w-full text-left mb-3 px-1 hover:bg-[--bg-elevated]/50 rounded-lg transition-colors py-2"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[--accent-cyan] to-[--accent-blue] flex items-center justify-center text-[--text-primary] text-sm font-bold shrink-0">
                  {session?.user?.name?.charAt(0) || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[--text-primary] truncate">{session?.user?.name}</p>
                  <p className="text-xs text-[--accent-cyan]/70 truncate">
                    {session?.user?.plan} Plan
                  </p>
                </div>
                <svg className="w-4 h-4 text-[--text-secondary] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </button>
            <Button
              variant="ghost"
              className="w-full text-[--text-secondary] hover:text-[--text-primary] hover:bg-[--bg-surface]/30 border border-[--border-default]/30"
              onClick={() => signOut({ callbackUrl: '/' })}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              로그아웃
            </Button>
          </div>
        </div>
      </div>

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-800 border border-slate-600 rounded-xl w-full max-w-lg mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-700">
              <h3 className="text-lg font-bold text-white">내 프로필</h3>
              <button onClick={() => setShowProfileModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {profileLoading ? (
              <div className="p-12 text-center">
                <div className="inline-block w-8 h-8 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
                <p className="text-slate-400 mt-3 text-sm">로딩 중...</p>
              </div>
            ) : profileData && (
              <div className="p-6 space-y-6">
                {/* Profile Info Section */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">기본 정보</h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">이름</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">이메일</label>
                      <input
                        type="text"
                        value={profileData.email || ''}
                        className="w-full bg-slate-900/50 border border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-400"
                        disabled
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">회사</label>
                      <input
                        type="text"
                        value={editCompany}
                        onChange={(e) => setEditCompany(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">연락처</label>
                      <input
                        type="text"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-slate-400 block mb-1">플랜</label>
                        <p className="text-sm font-semibold text-cyan-400">{profileData.plan}</p>
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 block mb-1">권한</label>
                        <p className="text-sm font-semibold text-slate-200">{profileData.role}</p>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">가입일</label>
                      <p className="text-sm text-slate-300">
                        {new Date(profileData.createdAt).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                  </div>
                  {profileSuccess && (
                    <p className="text-xs text-green-400 mt-2">{profileSuccess}</p>
                  )}
                  <Button
                    variant="primary"
                    className="mt-4 text-xs py-2 w-full"
                    isLoading={profileSaving}
                    onClick={handleUpdateProfile}
                  >
                    프로필 저장
                  </Button>
                </div>

                <div className="border-t border-slate-700 pt-6">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">비밀번호 변경</h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">현재 비밀번호</label>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
                        placeholder="현재 비밀번호 입력"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">새 비밀번호</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
                        placeholder="최소 8자 이상"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">새 비밀번호 확인</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
                        placeholder="비밀번호 재입력"
                      />
                    </div>
                    {pwError && <p className="text-xs text-red-400">{pwError}</p>}
                    {pwSuccess && <p className="text-xs text-green-400">{pwSuccess}</p>}
                    <Button
                      variant="outline"
                      className="text-xs py-2 w-full"
                      isLoading={pwSaving}
                      onClick={handleChangePassword}
                    >
                      비밀번호 변경
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[--bg-surface]/50 border-t border-[--border-default]/20 z-50">
        <div className="flex justify-around py-2">
          {navItems.slice(0, 5).map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center px-2 py-1 text-xs transition-colors ${
                pathname?.startsWith(item.href) ? 'text-[--accent-cyan]' : 'text-[--text-secondary]'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="mt-0.5">{item.name}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col flex-1 w-0 overflow-hidden">
        <main className="flex-1 relative z-0 overflow-y-auto focus:outline-none p-6 md:p-10 pb-20 md:pb-10">
          {children}
        </main>
      </div>
    </div>
  );
}
