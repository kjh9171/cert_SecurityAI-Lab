'use client';

import { useEffect, useState } from 'react';
import { Search, Filter, MoreVertical, UserCheck, UserX, Shield, Mail } from 'lucide-react';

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
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      } else {
        setUsers(mockUsers);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setUsers(mockUsers);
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
      const res = await fetch(`/api/admin/users/${userId}/toggle-active`, {
        method: 'POST',
      });
      if (res.ok) {
        setUsers(users.map(u => 
          u.id === userId ? { ...u, isActive: !u.isActive } : u
        ));
      }
    } catch (err) {
      console.error('Failed to toggle user status:', err);
    }
  };

  const handleChangeRole = async (userId: string, newRole: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        setUsers(users.map(u => 
          u.id === userId ? { ...u, role: newRole as User['role'] } : u
        ));
      }
    } catch (err) {
      console.error('Failed to change role:', err);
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">유저 관리</h1>
          <p className="mt-1 text-slate-400">전체 {users.length}명의 사용자를 관리합니다</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="이름 또는 이메일 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">전체 역할</option>
          <option value="USER">일반 사용자</option>
          <option value="ADMIN">관리자</option>
          <option value="SUPER_ADMIN">슈퍼 관리자</option>
        </select>

        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">전체 플랜</option>
          <option value="FREE">FREE</option>
          <option value="STANDARD">STANDARD</option>
          <option value="PREMIUM">PREMIUM</option>
        </select>
      </div>

      {/* Users Table */}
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
              <tr key={user.id} className="hover:bg-slate-800/30">
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-900/30 text-cyan-400 font-medium">
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-white">{user.name}</p>
                      <p className="text-sm text-slate-500">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    user.role === 'SUPER_ADMIN' ? 'bg-purple-900/30 text-purple-400' :
                    user.role === 'ADMIN' ? 'bg-red-900/30 text-red-400' :
                    'bg-slate-700 text-slate-300'
                  }`}>
                    {user.role === 'SUPER_ADMIN' ? '슈퍼 관리자' :
                     user.role === 'ADMIN' ? '관리자' : '사용자'}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    user.plan === 'PREMIUM' ? 'bg-yellow-900/30 text-yellow-400' :
                    user.plan === 'STANDARD' ? 'bg-cyan-900/30 text-cyan-400' :
                    'bg-slate-700 text-slate-300'
                  }`}>
                    {user.plan}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm text-slate-300">{user.reportsCount}</td>
                <td className="px-4 py-4">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    user.isActive ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                  }`}>
                    {user.isActive ? <><span className="h-1.5 w-1.5 rounded-full bg-green-400" /> 활성</> :
                     <><span className="h-1.5 w-1.5 rounded-full bg-red-400" /> 비활성</>}
                  </span>
                </td>
                <td className="px-4 py-4 text-sm text-slate-500">
                  {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('ko-KR') : '-'}
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleToggleActive(user.id)}
                      className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-white"
                      title={user.isActive ? '비활성화' : '활성화'}
                    >
                      {user.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => setSelectedUser(user)}
                      className="rounded-lg p-2 hover:bg-slate-800 text-slate-400 hover:text-white"
                      title="상세 정보"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </div>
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
    </div>
  );
}

const mockUsers: User[] = [
  {
    id: '1',
    name: '김대표',
    email: 'ceo@example.com',
    role: 'SUPER_ADMIN',
    plan: 'PREMIUM',
    createdAt: '2025-01-15',
    lastLoginAt: '2026-05-13',
    isActive: true,
    reportsCount: 45,
  },
  {
    id: '2',
    name: '이관리',
    email: 'admin@example.com',
    role: 'ADMIN',
    plan: 'PREMIUM',
    createdAt: '2025-02-01',
    lastLoginAt: '2026-05-12',
    isActive: true,
    reportsCount: 23,
  },
  {
    id: '3',
    name: '박사용',
    email: 'user@example.com',
    role: 'USER',
    plan: 'STANDARD',
    createdAt: '2025-03-10',
    lastLoginAt: '2026-05-10',
    isActive: true,
    reportsCount: 12,
  },
  {
    id: '4',
    name: '최고객',
    email: 'customer@example.com',
    role: 'USER',
    plan: 'FREE',
    createdAt: '2025-04-20',
    lastLoginAt: null,
    isActive: false,
    reportsCount: 1,
  },
];