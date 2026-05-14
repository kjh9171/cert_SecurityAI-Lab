'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Search, MoreVertical, UserCheck, UserX, Key, Loader2, CheckCircle,
  Mail, Calendar, Shield, Activity, Clock, X, AlertTriangle, UserPlus,
} from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  plan: 'FREE' | 'STANDARD' | 'PREMIUM';
  createdAt: string;
  lastLoginAt: string | null;
  isActive: boolean;
  reportsCount: number;
}

export default function UsersPage() {
  const { data: session } = useSession();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetResult, setResetResult] = useState<{ tempPassword: string } | null>(null);
  const [resetError, setResetError] = useState('');
  const [roleError, setRoleError] = useState('');

  const currentUserId = (session?.user as any)?.id;
  const currentUserRole = (session?.user as any)?.role;

  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addRole, setAddRole] = useState('USER');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');

  useEffect(() => { fetchUsers(); }, []);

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

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesPlan = planFilter === 'all' || user.plan === planFilter;
    return matchesSearch && matchesRole && matchesPlan;
  });

  const handleToggleActive = async (userId: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}/toggle-active`, { method: 'PATCH' });
      if (res.ok) {
        setUsers(users.map(u => u.id === userId ? { ...u, isActive: !u.isActive } : u));
      }
    } catch (err) {
      console.error('Failed to toggle user status:', err);
    }
  };

  const handleChangeRole = async (userId: string, newRole: string) => {
    if (userId === currentUserId && newRole !== currentUserRole && currentUserRole !== 'SUPER_ADMIN') {
      setRoleError('자기 자신의 역할을 변경할 수 없습니다.');
      setTimeout(() => setRoleError(''), 3000);
      return;
    }
    setRoleError('');
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(users.map(u => u.id === userId ? { ...u, role: newRole as User['role'] } : u));
      } else {
        setRoleError(data.error || '역할 변경 실패');
        setTimeout(() => setRoleError(''), 3000);
      }
    } catch (err) {
      console.error('Failed to change role:', err);
    }
  };

  const handleResetPassword = async () => {
    if (!resetUser) return;
    setResetting(true);
    setResetError('');
    setResetResult(null);
    try {
      const res = await fetch(`/api/admin/users/${resetUser.id}/reset-password`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setResetError(data.error || '비밀번호 초기화에 실패했습니다.');
        return;
      }
      setResetResult({ tempPassword: data.tempPassword });
    } catch (err) {
      setResetError('비밀번호 초기화 중 오류가 발생했습니다.');
    } finally {
      setResetting(false);
    }
  };

  const closeResetModal = () => {
    setResetUser(null);
    setResetResult(null);
    setResetError('');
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">유저 관리</h1>
          <p className="mt-1 text-slate-400">전체 {users.length}명의 사용자를 관리합니다</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
        >
          <UserPlus className="h-4 w-4" />
          사용자 추가
        </button>
      </div>

      {roleError && (
        <div className="rounded-lg border border-red-900 bg-red-900/20 p-3 text-sm text-red-400 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" /> {roleError}
        </div>
      )}

      <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input type="text" placeholder="이름 또는 이메일 검색..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
          <option value="all">전체 역할</option>
          <option value="USER">일반 사용자</option>
          <option value="ADMIN">관리자</option>
          <option value="SUPER_ADMIN">슈퍼 관리자</option>
        </select>
        <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
          <option value="all">전체 플랜</option>
          <option value="FREE">FREE</option>
          <option value="STANDARD">STANDARD</option>
          <option value="PREMIUM">PREMIUM</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-800/50">
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">사용자</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">역할</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">플랜</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">진단 횟수</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">상태</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">최종 로그인</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-slate-400 uppercase">작업</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredUsers.map((user) => (
              <tr key={user.id} className={`hover:bg-slate-800/30 ${user.id === currentUserId ? 'bg-cyan-900/10' : ''}`}>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full font-medium ${user.id === currentUserId ? 'bg-red-900/30 text-red-400' : 'bg-cyan-900/30 text-cyan-400'}`}>{user.name.charAt(0)}</div>
                    <div>
                      <p className="font-medium text-white">
                        {user.name}
                        {user.id === currentUserId && <span className="ml-2 text-xs text-red-400">(나)</span>}
                      </p>
                      <p className="text-sm text-slate-500">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <select value={user.role} onChange={(e) => handleChangeRole(user.id, e.target.value)}
                    className={`rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-medium focus:outline-none focus:border-cyan-500 ${
                      user.role === 'SUPER_ADMIN' ? 'text-purple-400' : user.role === 'ADMIN' ? 'text-red-400' : 'text-slate-300'
                    }`}>
                    <option value="USER">사용자</option>
                    <option value="ADMIN">관리자</option>
                    <option value="SUPER_ADMIN">슈퍼 관리자</option>
                  </select>
                </td>
                <td className="px-4 py-4">
                  <select value={user.plan} onChange={async (e) => {
                    const res = await fetch(`/api/admin/users/${user.id}/toggle-active`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ planType: e.target.value }),
                    });
                    if (res.ok) fetchUsers();
                  }}
                    className={`rounded-lg border px-2 py-1 text-xs font-medium focus:outline-none focus:border-cyan-500 ${
                      user.plan === 'PREMIUM' ? 'bg-yellow-900/30 text-yellow-400 border-yellow-800' :
                      user.plan === 'STANDARD' ? 'bg-cyan-900/30 text-cyan-400 border-cyan-800' : 'bg-slate-700 text-slate-300 border-slate-600'
                    }`}>
                    <option value="FREE">FREE</option>
                    <option value="STANDARD">STANDARD</option>
                    <option value="PREMIUM">PREMIUM</option>
                  </select>
                </td>
                <td className="px-4 py-4 text-sm text-slate-300">{user.reportsCount}</td>
                <td className="px-4 py-4">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    user.isActive ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                  }`}>
                    {user.isActive ? <><span className="h-1.5 w-1.5 rounded-full bg-green-400" /> 활성</> : <><span className="h-1.5 w-1.5 rounded-full bg-red-400" /> 비활성</>}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm text-slate-500">
                  {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('ko-KR') : '-'}
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => setResetUser(user)}
                      className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-yellow-400" title="비밀번호 초기화">
                      <Key className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleToggleActive(user.id)}
                      className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-white"
                      title={user.isActive ? '비활성화' : '활성화'}>
                      {user.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                    </button>
                    <button onClick={() => setSelectedUser(user)}
                      className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-white" title="상세 정보">
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredUsers.length === 0 && <div className="py-12 text-center text-slate-500">검색 결과가 없습니다</div>}
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-white">사용자 상세 정보</h2>
              <button onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex items-center gap-4 mb-6 p-4 rounded-lg bg-slate-800/50">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cyan-900/30 text-2xl text-cyan-400 font-bold">
                {selectedUser.name.charAt(0)}
              </div>
              <div>
                <p className="text-lg font-bold text-white">{selectedUser.name}</p>
                <p className="text-sm text-slate-400">{selectedUser.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-slate-800/30 p-3">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1"><Shield className="h-3 w-3" /> 역할</div>
                <p className={`text-sm font-bold ${selectedUser.role === 'SUPER_ADMIN' ? 'text-purple-400' : selectedUser.role === 'ADMIN' ? 'text-red-400' : 'text-white'}`}>
                  {selectedUser.role === 'SUPER_ADMIN' ? '슈퍼 관리자' : selectedUser.role === 'ADMIN' ? '관리자' : '일반 사용자'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-800/30 p-3">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1"><Activity className="h-3 w-3" /> 플랜</div>
                <p className="text-sm font-bold text-white">{selectedUser.plan}</p>
              </div>
              <div className="rounded-lg bg-slate-800/30 p-3">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1"><Calendar className="h-3 w-3" /> 가입일</div>
                <p className="text-sm text-white">{new Date(selectedUser.createdAt).toLocaleDateString('ko-KR')}</p>
              </div>
              <div className="rounded-lg bg-slate-800/30 p-3">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1"><Clock className="h-3 w-3" /> 최종 로그인</div>
                <p className="text-sm text-white">{selectedUser.lastLoginAt ? new Date(selectedUser.lastLoginAt).toLocaleString('ko-KR') : '-'}</p>
              </div>
              <div className="rounded-lg bg-slate-800/30 p-3">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1"><Activity className="h-3 w-3" /> 진단 횟수</div>
                <p className="text-sm font-bold text-white">{selectedUser.reportsCount}회</p>
              </div>
              <div className="rounded-lg bg-slate-800/30 p-3">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-1"><Mail className="h-3 w-3" /> 이메일</div>
                <p className="text-sm text-white truncate">{selectedUser.email}</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button onClick={() => setSelectedUser(null)}
                className="rounded-lg bg-cyan-600 px-6 py-2 text-sm font-medium text-white hover:bg-cyan-500">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-white">사용자 추가</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            {addError && <div className="mb-4 rounded-lg bg-red-950/50 border border-red-900 p-3 text-sm text-red-400">{addError}</div>}
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">이름</label>
                <input type="text" value={addName} onChange={(e) => setAddName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="이름을 입력하세요" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">이메일 <span className="text-red-400">*</span></label>
                <input type="email" value={addEmail} onChange={(e) => setAddEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="email@example.com" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">임시 비밀번호 <span className="text-red-400">*</span></label>
                <input type="text" value={addPassword} onChange={(e) => setAddPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="초기 비밀번호를 입력하세요" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">권한</label>
                <select value={addRole} onChange={(e) => setAddRole(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                  <option value="USER">일반 사용자</option>
                  <option value="ADMIN">관리자</option>
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
              <button onClick={async () => {
                if (!addEmail || !addPassword) { setAddError('이메일과 비밀번호는 필수입니다.'); return; }
                setAdding(true); setAddError('');
                try {
                  const res = await fetch('/api/admin/users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: addName, email: addEmail, password: addPassword, role: addRole }),
                  });
                  if (res.ok) {
                    setShowAddModal(false); setAddName(''); setAddEmail(''); setAddPassword(''); setAddRole('USER');
                    fetchUsers();
                  } else {
                    const data = await res.json();
                    setAddError(data.error || '사용자 생성에 실패했습니다.');
                  }
                } catch { setAddError('네트워크 오류가 발생했습니다.'); }
                finally { setAdding(false); }
              }} disabled={adding}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {adding ? <><Loader2 className="h-4 w-4 animate-spin" /> 추가 중...</> : <><UserPlus className="h-4 w-4" /> 사용자 추가</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
            {!resetResult ? (
              <>
                <h2 className="text-lg font-bold text-white mb-2">비밀번호 초기화</h2>
                <p className="text-sm text-slate-400 mb-4">
                  <strong className="text-white">{resetUser.name}</strong> ({resetUser.email})님의 비밀번호를 초기화하시겠습니까?
                </p>
                {resetError && <div className="mb-4 rounded-lg bg-red-950/50 border border-red-900 p-3 text-sm text-red-400">{resetError}</div>}
                <p className="text-xs text-yellow-400 mb-6">⚠️ 초기화 후 사용자의 모든 세션이 종료되며, 임시 비밀번호가 생성됩니다.</p>
                <div className="flex justify-end gap-3">
                  <button onClick={closeResetModal} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
                  <button onClick={handleResetPassword} disabled={resetting}
                    className="flex items-center gap-2 rounded-lg bg-yellow-600 px-4 py-2 text-sm font-medium text-white hover:bg-yellow-500 disabled:opacity-50">
                    {resetting ? <><Loader2 className="h-4 w-4 animate-spin" /> 초기화 중...</> : <><Key className="h-4 w-4" /> 비밀번호 초기화</>}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-center mb-4"><CheckCircle className="h-16 w-16 text-green-400 mx-auto" /></div>
                <h2 className="text-lg font-bold text-white text-center mb-2">초기화 완료</h2>
                <p className="text-sm text-slate-400 text-center mb-4">{resetUser.name}님의 비밀번호가 초기화되었습니다.</p>
                <div className="rounded-lg bg-slate-800 p-4 mb-4">
                  <p className="text-xs text-slate-500 mb-1">임시 비밀번호</p>
                  <p className="text-xl font-mono font-bold text-cyan-400 text-center tracking-wider">{resetResult.tempPassword}</p>
                </div>
                <p className="text-xs text-slate-500 text-center mb-6">이 비밀번호를 사용자에게 안전하게 전달해주세요. 게시판 문의글에 답변을 남기거나 별도 연락처로 공유하시기 바랍니다.</p>
                <button onClick={closeResetModal} className="w-full rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">확인</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
