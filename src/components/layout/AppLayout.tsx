'use client';

import React, { useEffect, useState } from 'react';
import { useSession } from '@/lib/auth-client';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { UpgradeBanner } from '@/components/monetization/UpgradeBanner';
import { AppSidebar } from './AppSidebar';
import { TopBar } from './TopBar';
import { MobileNav } from './MobileNav';
import { CommandPalette } from './CommandPalette';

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

function ProfileModal({
  onClose,
  session,
  update,
}: {
  onClose: () => void;
  session: ReturnType<typeof useSession>['data'];
  update: ReturnType<typeof useSession>['update'];
}) {
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [editName, setEditName] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/user/profile');
        if (res.ok && !cancelled) {
          const data = await res.json();
          setProfileData(data);
          setEditName(data.name || '');
          setEditCompany(data.company || '');
          setEditPhone(data.phone || '');
        }
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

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
    } catch {
      /* ignore */
    } finally {
      setProfileSaving(false);
    }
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
    } finally {
      setPwSaving(false);
    }
  };

  const inputClass =
    'w-full border border-[#e2e8f0] bg-transparent px-3 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px] animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden border border-[#e2e8f0] bg-white animate-scale-in">
        {/* 헤더 */}
        <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center border border-[#d1d5db] text-sm font-medium text-[#3a3a3a]">
              {session?.user?.name?.charAt(0) || 'U'}
            </span>
            <div>
              <h3 className="text-[13px] font-medium text-[#1a1a1a]">내 프로필</h3>
              <p className="mt-0.5 font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">{session?.user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 text-[#737373] transition-colors hover:text-[#10b981]"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {profileLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
              <p className="mt-3 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">Loading profile</p>
            </div>
          ) : (
            <div className="space-y-7">
              {/* 기본 정보 */}
              <section>
                <h4 className="mb-3 font-mono text-[12px] uppercase tracking-[0.16em] text-[#888888]">
                  기본 정보
                </h4>
                <div className="space-y-3">
                  <Field label="이름">
                    <input className={inputClass} value={editName} onChange={(e) => setEditName(e.target.value)} />
                  </Field>
                  <Field label="이메일">
                    <input className={`${inputClass} opacity-60`} value={profileData?.email || ''} disabled />
                  </Field>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="회사">
                      <input className={inputClass} value={editCompany} onChange={(e) => setEditCompany(e.target.value)} />
                    </Field>
                    <Field label="연락처">
                      <input className={inputClass} value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
                    </Field>
                  </div>
                  <div className="grid grid-cols-3 gap-3 border border-[#e2e8f0] p-3">
                    <InfoCell label="플랜" value={profileData?.plan || '-'} accent />
                    <InfoCell label="권한" value={profileData?.role || '-'} />
                    <InfoCell
                      label="가입일"
                      value={
                        profileData?.createdAt
                          ? new Date(profileData.createdAt).toLocaleDateString('ko-KR')
                          : '-'
                      }
                    />
                  </div>
                </div>
                {profileSuccess && <p className="mt-2 text-xs text-emerald-600">{profileSuccess}</p>}
                <Button variant="primary" className="mt-4 w-full" isLoading={profileSaving} onClick={handleUpdateProfile}>
                  프로필 저장
                </Button>
              </section>

              {/* 비밀번호 변경 */}
              <section className="border-t border-[#e2e8f0] pt-6">
                <h4 className="mb-3 font-mono text-[12px] uppercase tracking-[0.16em] text-[#888888]">
                  비밀번호 변경
                </h4>
                <div className="space-y-3">
                  <Field label="현재 비밀번호">
                    <input type="password" className={inputClass} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="현재 비밀번호 입력" />
                  </Field>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="새 비밀번호">
                      <input type="password" className={inputClass} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="최소 8자 이상" />
                    </Field>
                    <Field label="새 비밀번호 확인">
                      <input type="password" className={inputClass} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="비밀번호 재입력" />
                    </Field>
                  </div>
                  {pwError && <p className="text-xs text-red-600">{pwError}</p>}
                  {pwSuccess && <p className="text-xs text-emerald-600">{pwSuccess}</p>}
                  <Button variant="outline" className="w-full" isLoading={pwSaving} onClick={handleChangePassword}>
                    비밀번호 변경
                  </Button>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">{label}</span>
      {children}
    </label>
  );
}

function InfoCell({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#929292]">{label}</p>
      <p className={`mt-1 truncate text-[12px] ${accent ? 'text-[#1a1a1a]' : 'text-[#555555]'}`}>
        {value}
      </p>
    </div>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status, update } = useSession();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // ⌘K / Ctrl+K 전역 검색
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <main className="mx-auto max-w-4xl px-4 py-10">{children}</main>
      </div>
    );
  }

  if (status === 'loading') {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f8fafc]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Loading</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell flex h-screen overflow-hidden bg-[#f8fafc] text-[#1a1a1a] antialiased print:block print:h-auto print:overflow-visible print:bg-white">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        onOpenProfile={() => setShowProfileModal(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col print:block">
        <TopBar
          onOpenMobileNav={() => setMobileSheetOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main className="flex-1 overflow-y-auto pb-24 md:pb-0 print:overflow-visible">
          <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8 md:py-8 print:max-w-none print:p-0">
            {session?.user?.plan === 'FREE' && (
              <div className="mb-6 print:hidden">
                <UpgradeBanner plan="FREE" />
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      <MobileNav
        sheetOpen={mobileSheetOpen}
        onOpenSheet={() => setMobileSheetOpen(true)}
        onCloseSheet={() => setMobileSheetOpen(false)}
      />

      <CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {showProfileModal && (
        <ProfileModal
          onClose={() => setShowProfileModal(false)}
          session={session}
          update={update}
        />
      )}
    </div>
  );
}
