'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { UpgradeBanner } from '@/components/monetization/UpgradeBanner';
interface ProfileData {
  id: string;
  name: string | null;
  email: string | null;
  plan: 'FREE' | 'PRO' | 'ENTERPRISE';
  role: 'USER' | 'MANAGER' | 'ADMIN';
  company: string | null;
  phone: string | null;
  createdAt: string;
  canInitiateIsmsReview: boolean;
  mustChangePassword: boolean;
}

type NavItem = {
  name: string;
  href: string;
  icon: React.ReactNode;
  children?: { name: string; href: string; icon?: React.ReactNode }[];
};

const navigation: NavItem[] = [
  { name: '대시보드', href: '/dashboard', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg> },
  { name: '내 페이지', href: '/my-page', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg> },
  {
    name: '자산관리',
    href: '/assets',
    icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>,
    children: [
      {
        name: 'AI 네트워크 구성도 생성',
        href: '/assets/network-diagram',
        icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>,
      },
    ],
  },
  { name: '서버진단', href: '/scan', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg> },
  { name: '진단&보고서', href: '/reports', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg> },
  { name: '위험분석', href: '/risk-assessment', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"/></svg> },
  { name: '갭분석&운영명세서', href: '/gap', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg> },
  { name: '온라인 보안교육', href: '/training', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg> },
  { name: '공지사항', href: '/dashboard/notices', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.878 6.182 5.637 8.321 4.5 11L3 21h18l-1.5-10.32c-.763-2.338-3.59-3.934-6.436-3.168A2.032 2.032 0 018 13v1a1 1 0 01-1 1H3z"/></svg> },
  { name: '문의사항', href: '/inquiry', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg> },
  { name: '요금제', href: '/pricing', icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status, update } = useSession();
  const pathname = usePathname();

  const [showProfileModal, setShowProfileModal] = useState(false);
   const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const [editName, setEditName] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-[#080B11]">
        <main className="max-w-4xl mx-auto px-4 py-10">
          {children}
        </main>
      </div>
    );
  }

  const canReview = session?.user?.role === 'ADMIN' || session?.user?.canInitiateIsmsReview === true;
  const isAdmin = session?.user?.role === 'ADMIN';
  const navItems = canReview ? [...navigation] : navigation;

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
     }
     catch {
       setPwError('비밀번호 변경 중 오류가 발생했습니다.');
     }
     setPwSaving(false);
   };

  return (
    <div className="flex h-screen overflow-hidden bg-[#080B11]">
      <div className="hidden md:flex md:flex-shrink-0">
        <div className="flex flex-col w-64 bg-[#0D1321] border-r border-gray-800">
          <div className="flex items-center justify-between h-16 px-6 border-b border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-white shadow-lg overflow-hidden">
                <img src="/logo.svg" alt="CERT SecurityAI Lab Logo" className="w-7 h-7" />
              </div>
              <div>
                <span className="text-xs font-bold text-white tracking-tight block">CERT SecurityAI Lab</span>
                <span className="text-[10px] text-cyan-400/80">KISA 기반 AI 보안 진단</span>
              </div>
            </div>
            <NotificationBell />
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
              const hasChildren = item.children && item.children.length > 0;
              const isChildActive = hasChildren
                ? item.children!.some((c) => pathname === c.href || pathname?.startsWith(c.href + '/'))
                : false;
              const expanded = isActive || isChildActive;

              return (
                <div key={item.name} className="space-y-0.5">
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
                      isActive
                        ? 'bg-cyan-500/10 text-cyan-400 border-l-4 border-cyan-500'
                        : isChildActive
                        ? 'text-cyan-300 border border-cyan-500/20 bg-cyan-500/5'
                        : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <span className={isActive || isChildActive ? '' : 'opacity-60'}>{item.icon}</span>
                    <span className="flex-1">{item.name}</span>
                    {hasChildren ? (
                      <svg
                        className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-90' : ''} ${isActive || isChildActive ? 'text-cyan-400' : 'text-gray-500'}`}
                        fill="none" viewBox="0 0 24 24" stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                      </svg>
                    ) : null}
                  </Link>
                  {hasChildren && expanded ? (
                    <div className="ml-3 pl-3 border-l border-gray-800 space-y-0.5">
                      {item.children!.map((child) => {
                        const childActive = pathname === child.href || pathname?.startsWith(child.href + '/');
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-all duration-200 ${
                              childActive
                                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                                : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                            }`}
                          >
                            {child.icon ? <span className={childActive ? '' : 'opacity-60'}>{child.icon}</span> : <span className="w-1 h-1 rounded-full bg-current opacity-50" />}
                            {child.name}
                          </Link>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>



            <button
              onClick={openProfileModal}
              className="w-full text-left p-2 hover:bg-white/5 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-sm font-bold shrink-0">
                  {session?.user?.name?.charAt(0) || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{session?.user?.name}</p>
                  <p className="text-[10px] text-gray-500">{session?.user?.plan} PLAN USER</p>
                </div>
                <svg className="w-4 h-4 text-gray-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
              </div>
            </button>
            {isAdmin && (
              <a
                href="/admin"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 w-full px-3 py-2.5 mt-2 text-sm font-medium rounded-xl transition-all duration-200 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 text-cyan-400 border border-cyan-500/20 hover:from-cyan-500/20 hover:to-blue-500/20 hover:border-cyan-500/40 hover:shadow-[0_0_15px_rgba(6,182,212,0.15)]"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                관리자 페이지
                <svg className="w-4 h-4 ml-auto opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </a>
            )}
            <Button
              variant="ghost"
              className="w-full mt-2 text-gray-500 hover:text-white hover:bg-white/5 border border-gray-800/30"
              onClick={() => signOut({ callbackUrl: '/' })}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              로그아웃
            </Button>
          </div>
        </div>

      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#111827] border border-gray-800 rounded-xl w-full max-w-lg mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-800">
              <h3 className="text-lg font-bold text-white">내 프로필</h3>
              <button onClick={() => setShowProfileModal(false)} className="text-gray-400 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {profileLoading ? (
              <div className="p-12 text-center">
                <div className="inline-block w-8 h-8 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
                <p className="text-gray-400 mt-3 text-sm">로딩 중...</p>
              </div>
            ) : profileData && (
              <div className="p-6 space-y-6">
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">기본 정보</h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">이름</label>
                      <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">이메일</label>
                      <input type="text" value={profileData.email || ''} disabled
                        className="w-full bg-[#080B11]/50 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-400" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">회사</label>
                      <input type="text" value={editCompany} onChange={(e) => setEditCompany(e.target.value)}
                        className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">연락처</label>
                      <input type="text" value={editPhone} onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-gray-400 block mb-1">플랜</label>
                        <p className="text-sm font-semibold text-cyan-400">{profileData.plan}</p>
                      </div>
                      <div>
                        <label className="text-xs text-gray-400 block mb-1">권한</label>
                        <p className="text-sm font-semibold text-gray-200">{profileData.role}</p>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">가입일</label>
                      <p className="text-sm text-gray-300">{new Date(profileData.createdAt).toLocaleDateString('ko-KR')}</p>
                    </div>
                  </div>
                  {profileSuccess && <p className="text-xs text-emerald-400 mt-2">{profileSuccess}</p>}
                  <Button variant="primary" className="mt-4 text-xs py-2 w-full" isLoading={profileSaving} onClick={handleUpdateProfile}>
                    프로필 저장
                  </Button>
                </div>

                <div className="border-t border-gray-800 pt-6">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">비밀번호 변경</h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">현재 비밀번호</label>
                      <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" placeholder="현재 비밀번호 입력" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">새 비밀번호</label>
                      <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" placeholder="최소 8자 이상" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">새 비밀번호 확인</label>
                      <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" placeholder="비밀번호 재입력" />
                    </div>
                    {pwError && <p className="text-xs text-red-400">{pwError}</p>}
                    {pwSuccess && <p className="text-xs text-emerald-400">{pwSuccess}</p>}
                    <Button variant="outline" className="text-xs py-2 w-full" isLoading={pwSaving} onClick={handleChangePassword}>
                      비밀번호 변경
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0D1321]/90 border-t border-gray-800 z-50">
        <div className="flex justify-around py-2">
          {navItems.slice(0, 5).map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center px-2 py-1 text-xs transition-colors ${
                pathname?.startsWith(item.href) ? 'text-cyan-400' : 'text-gray-400'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="mt-0.5">{item.name}</span>
            </Link>
          ))}
          <Link
            href="/assets/network-diagram"
            className={`flex flex-col items-center px-2 py-1 text-xs transition-colors ${
              pathname?.startsWith('/assets/network-diagram') ? 'text-cyan-400' : 'text-gray-400'
            }`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>
            <span className="mt-0.5">AI 구성도</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-col flex-1 w-0 overflow-hidden">
        <main className="flex-1 relative z-0 overflow-y-auto focus:outline-none p-6 md:p-10 pb-20 md:pb-10">
          {session?.user?.plan === 'FREE' && (
            <div className="max-w-5xl mx-auto mb-6">
              <UpgradeBanner plan="FREE" />
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
