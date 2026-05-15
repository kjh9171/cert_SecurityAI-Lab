'use client';

import { useEffect, useState } from 'react';
import { Search, Settings, User, Shield, Check, X, Loader2, Crown, Edit3 } from 'lucide-react';

interface User {
  id: string;
  name: string | null;
  email: string;
  role: string;
  status: string;
  planType: string;
  isActive: boolean;
  loginCount: number;
  createdAt: string;
  lastLoginAt: string | null;
  permissions: Permission[];
}

interface Permission {
  pageKey: string;
  canRead: boolean;
  canWrite: boolean;
}

const PAGE_LABELS: Record<string, string> = {
  'dashboard': '대시보드',
  'diagnose': '서버 진단',
  'gap-analysis': '갭 분석',
  'operation-statement': '운영명세서',
  'documents': '인증 문서',
  'boards': '고객 센터',
  'billing': '빌링 & 플랜',
};

const ROLE_OPTIONS = [
  { value: 'USER', label: '일반 사용자', color: 'bg-slate-700 text-slate-300' },
  { value: 'ADMIN', label: '관리자', color: 'bg-red-900/30 text-red-400' },
  { value: 'SUPER_ADMIN', label: '슈퍼 관리자', color: 'bg-purple-900/30 text-purple-400' },
];

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingPermissions, setEditingPermissions] = useState<Permission[]>([]);
  const [saving, setSaving] = useState(false);
  const [changingRole, setChangingRole] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEditPermissions = (user: User) => {
    if (user.role === 'SUPER_ADMIN') return;
    setEditingUser(user);
    setEditingPermissions(user.permissions || []);
  };

  const togglePermission = (pageKey: string, action: 'canRead' | 'canWrite') => {
    setEditingPermissions(prev =>
      prev.map(p =>
        p.pageKey === pageKey ? { ...p, [action]: !p[action] } : p
      )
    );
  };

  const handleSavePermissions = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}/permissions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: editingPermissions }),
      });
      if (res.ok) {
        const updated = await res.json();
        setUsers(users.map(u =>
          u.id === editingUser.id ? { ...u, permissions: updated } : u
        ));
        setEditingUser(null);
      }
    } catch (err) {
      console.error('Failed to save permissions:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleChangeRole = async (userId: string, newRole: string) => {
    setChangingRole(userId);
    setRoleError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        setUsers(users.map(u =>
          u.id === userId ? { ...u, role: newRole } : u
        ));
      } else {
        const data = await res.json();
        setRoleError(data.error || '역할 변경 실패');
      }
    } catch (err) {
      setRoleError('역할 변경 중 오류 발생');
    } finally {
      setChangingRole(null);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'bg-red-900/30 text-red-400';
      case 'SUPER_ADMIN': return 'bg-purple-900/30 text-purple-400';
      default: return 'bg-slate-700 text-slate-300';
    }
  };

  const getPlanBadge = (plan: string) => {
    switch (plan) {
      case 'PREMIUM': return 'bg-yellow-900/30 text-yellow-400';
      case 'STANDARD': return 'bg-cyan-900/30 text-cyan-400';
      default: return 'bg-slate-700 text-slate-400';
    }
  };

  const getStatusBadge = (status: string, isActive: boolean) => {
    if (!isActive) return 'bg-slate-700 text-slate-400';
    switch (status) {
      case 'ACTIVE': return 'bg-green-900/30 text-green-400';
      case 'PENDING_VERIFICATION': return 'bg-yellow-900/30 text-yellow-400';
      case 'SUSPENDED': return 'bg-red-900/30 text-red-400';
      default: return 'bg-slate-700 text-slate-400';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">사용자 관리</h1>
        <p className="mt-1 text-slate-400">회원가입한 실제 사용자 목록 및 권한 관리</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder="이름 또는 이메일 검색..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
      </div>

      {roleError && (
        <div className="rounded-lg bg-red-900/30 border border-red-800 px-4 py-3 text-sm text-red-400">
          {roleError}
          <button onClick={() => setRoleError(null)} className="ml-2 text-red-300 hover:text-red-200">닫기</button>
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-800/50">
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">사용자</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">역할</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">플랜</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">상태</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">로그인</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">가입일</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-slate-400 uppercase">권한</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="hover:bg-slate-800/30">
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-900/50">
                      <User className="h-4 w-4 text-cyan-400" />
                    </div>
                    <div>
                      <p className="font-medium text-white">{user.name || '미지정'}</p>
                      <p className="text-sm text-slate-500">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getRoleBadge(user.role)}`}>
                      {user.role === 'SUPER_ADMIN' && <Crown className="h-3 w-3 mr-1" />}
                      {user.role}
                    </span>
                    <select
                      value={user.role}
                      onChange={(e) => handleChangeRole(user.id, e.target.value)}
                      disabled={changingRole === user.id}
                      className="text-xs rounded border border-slate-700 bg-slate-800 text-slate-300 px-2 py-1 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
                    >
                      {ROLE_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    {changingRole === user.id && <Loader2 className="h-3 w-3 animate-spin text-slate-400" />}
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getPlanBadge(user.planType || 'FREE')}`}>
                    {user.planType || 'FREE'}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadge(user.status, user.isActive)}`}>
                    {user.isActive ? user.status : '비활성'}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm text-slate-400">{user.loginCount}회</td>
                <td className="px-4 py-4 text-sm text-slate-500">
                  {new Date(user.createdAt).toLocaleDateString('ko-KR')}
                </td>
                <td className="px-4 py-4 text-right">
                  {user.role === 'SUPER_ADMIN' ? (
                    <span className="inline-flex items-center gap-1 text-xs text-purple-400">
                      <Shield className="h-3.5 w-3.5" />
                      전체 권한
                    </span>
                  ) : (
                    <button
                      onClick={() => handleEditPermissions(user)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-slate-300 hover:bg-cyan-900/30 hover:text-cyan-400"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      권한 관리
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredUsers.length === 0 && (
          <div className="py-12 text-center text-slate-500">
            검색 결과가 없습니다
          </div>
        )}
      </div>

      {/* Permission Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Shield className="h-5 w-5 text-cyan-400" />
                  권한 관리 - {editingUser.name || editingUser.email}
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  역할: {editingUser.role === 'ADMIN' ? '관리자' : '일반 사용자'} | 페이지별 읽기/쓰기 권한을 선택하세요
                </p>
              </div>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-white text-xl">✕</button>
            </div>

            <div className="rounded-lg border border-slate-800 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-800/50">
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">페이지</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">읽기</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-slate-400 uppercase">쓰기</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {editingPermissions.map((perm) => (
                    <tr key={perm.pageKey} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3 text-sm text-white font-medium">
                        {PAGE_LABELS[perm.pageKey] || perm.pageKey}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => togglePermission(perm.pageKey, 'canRead')}
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors ${
                            perm.canRead
                              ? 'bg-green-900/30 text-green-400'
                              : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {perm.canRead ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => togglePermission(perm.pageKey, 'canWrite')}
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors ${
                            perm.canWrite
                              ? 'bg-green-900/30 text-green-400'
                              : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {perm.canWrite ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 p-3 rounded-lg bg-slate-800/50 border border-slate-700">
              <p className="text-xs text-slate-400">
                <Shield className="h-3 w-3 inline mr-1" />
                SUPER_ADMIN은 모든 권한이 자동으로 부여되며 수정할 수 없습니다.
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setEditingUser(null)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white"
              >
                취소
              </button>
              <button
                onClick={handleSavePermissions}
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
              >
                {saving ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> 저장 중...</>
                ) : (
                  <><Edit3 className="h-4 w-4" /> 저장</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
