'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  User, Mail, Shield, Crown, Key, Save, Loader2,
  AlertCircle, CheckCircle, Settings, LogOut,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { PLAN_LABELS } from '@/lib/plan-features';

interface UserProfile {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: string;
  planType: string;
  status: string;
  isActive: boolean;
  loginCount: number;
  diagnosisCount: number;
  maxDiagnosisCount: number;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    fetch('/api/me/profile')
      .then(res => res.json())
      .then(data => {
        setProfile(data);
        setName(data.name || '');
      })
      .catch(() => setError('프로필을 불러오는데 실패했습니다.'))
      .finally(() => setLoading(false));
  }, []);

  const handleUpdateProfile = async () => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const body: any = { name };
      if (newPassword) {
        if (newPassword !== confirmPassword) {
          setError('새 비밀번호가 일치하지 않습니다.');
          setSaving(false);
          return;
        }
        body.currentPassword = currentPassword;
        body.newPassword = newPassword;
      }

      const res = await fetch('/api/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '업데이트에 실패했습니다.');
        return;
      }

      setProfile(data);
      setSuccess('프로필이 업데이트되었습니다.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      setError('업데이트 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-64">
        <AlertCircle className="h-8 w-8 text-red-500 mr-2" />
        <p className="text-white">프로필을 불러올 수 없습니다.</p>
      </div>
    );
  }

  const planColors = {
    PREMIUM: 'bg-yellow-900/30 text-yellow-400 border-yellow-800',
    STANDARD: 'bg-cyan-900/30 text-cyan-400 border-cyan-800',
    FREE: 'bg-slate-800 text-slate-400 border-slate-700',
  };

  const roleLabels: Record<string, string> = {
    USER: '이용자',
    ADMIN: '관리자',
    SUPER_ADMIN: '최고 관리자',
  };

  const roleColors: Record<string, string> = {
    USER: 'bg-slate-800 text-slate-400 border-slate-700',
    ADMIN: 'bg-purple-900/30 text-purple-400 border-purple-800',
    SUPER_ADMIN: 'bg-red-900/30 text-red-400 border-red-800',
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">계정 설정</h1>
        <p className="text-slate-400 mt-1">개인 정보 및 비밀번호를 관리하세요.</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-lg bg-red-900/20 border border-red-800 text-red-400">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 p-4 rounded-lg bg-green-900/20 border border-green-800 text-green-400">
          <CheckCircle className="h-5 w-5 flex-shrink-0" />
          <p className="text-sm">{success}</p>
        </div>
      )}

      {/* 계정 정보 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">계정 정보</h2>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-900/50">
              <User className="h-6 w-6 text-cyan-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">{profile.name || '이름 없음'}</p>
              <p className="text-xs text-slate-500">{profile.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${planColors[profile.planType as keyof typeof planColors] || planColors.FREE}`}>
              {profile.planType === 'PREMIUM' && <Crown className="h-3 w-3" />}
              {PLAN_LABELS[profile.planType as keyof typeof PLAN_LABELS] || profile.planType}
            </span>
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${roleColors[profile.role] || roleColors.USER}`}>
              <Shield className="h-3 w-3" />
              {roleLabels[profile.role] || profile.role}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800">
            <div>
              <p className="text-xs text-slate-500">진단 횟수</p>
              <p className="text-sm font-medium text-white">{profile.diagnosisCount} / {profile.maxDiagnosisCount}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">로그인 횟수</p>
              <p className="text-sm font-medium text-white">{profile.loginCount}회</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">계정 상태</p>
              <p className="text-sm font-medium text-white">{profile.isActive ? '활성' : '비활성'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">가입일</p>
              <p className="text-sm font-medium text-white">{new Date(profile.createdAt).toLocaleDateString('ko-KR')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 프로필 수정 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">프로필 수정</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">이름</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              placeholder="이름을 입력하세요"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">이메일</label>
            <input
              type="email"
              value={profile.email}
              disabled
              className="w-full rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-2 text-sm text-slate-500 cursor-not-allowed"
            />
            <p className="text-xs text-slate-500 mt-1">이메일은 변경할 수 없습니다.</p>
          </div>
        </div>
      </div>

      {/* 비밀번호 변경 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">비밀번호 변경</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">현재 비밀번호</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              placeholder="현재 비밀번호를 입력하세요"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">새 비밀번호</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              placeholder="8자 이상 입력하세요"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">새 비밀번호 확인</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              placeholder="새 비밀번호를 다시 입력하세요"
            />
          </div>
        </div>
      </div>

      {/* 관리자 버튼 (관리자인 경우만) */}
      {(profile.role === 'ADMIN' || profile.role === 'SUPER_ADMIN') && (
        <div className="rounded-xl border border-purple-800 bg-purple-900/20 p-6">
          <h2 className="text-lg font-semibold text-white mb-2">관리자</h2>
          <p className="text-sm text-slate-400 mb-4">관리자 페이지로 이동하여 시스템 설정을 관리하세요.</p>
          <button
            onClick={() => router.push('/admin')}
            className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-500 transition-colors"
          >
            <Settings className="h-4 w-4" />
            관리자 페이지로 이동
          </button>
        </div>
      )}

      {/* 저장 버튼 */}
      <div className="flex justify-end gap-3">
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <LogOut className="h-4 w-4" />
          로그아웃
        </button>
        <button
          onClick={handleUpdateProfile}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          저장하기
        </button>
      </div>
    </div>
  );
}
