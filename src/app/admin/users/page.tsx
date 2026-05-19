'use client';

import { useState } from 'react';
import { Users, Edit, Trash2, Shield, ShieldAlert, RefreshCw, LogOut, Search, Plus, X } from 'lucide-react';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([
    { id: '1', email: 'user@example.com', name: '홍길동', role: 'USER', plan: 'PREMIUM', status: 'ACTIVE', loginCount: 45, lastLogin: '2026-05-18 14:30', sessions: 2, assets: 5, diagnoses: 12 },
    { id: '2', email: 'admin@example.com', name: '이관리', role: 'ADMIN', plan: 'PREMIUM', status: 'ACTIVE', loginCount: 128, lastLogin: '2026-05-19 09:15', sessions: 1, assets: 10, diagnoses: 45 },
    { id: '3', email: 'test@example.com', name: '김테스트', role: 'USER', plan: 'FREE', status: 'ACTIVE', loginCount: 8, lastLogin: '2026-05-17 16:20', sessions: 3, assets: 2, diagnoses: 1 },
    { id: '4', email: 'pending@example.com', name: '박대기', role: 'USER', plan: 'STANDARD', status: 'PENDING', loginCount: 2, lastLogin: '2026-05-19 08:00', sessions: 1, assets: 0, diagnoses: 0 },
    { id: '5', email: 'inactive@example.com', name: '최비활성', role: 'USER', plan: 'FREE', status: 'INACTIVE', loginCount: 5, lastLogin: '2026-04-10 10:30', sessions: 0, assets: 1, diagnoses: 0 },
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [showPlanModal, setShowPlanModal] = useState<string | null>(null);
  const [showRoleModal, setShowRoleModal] = useState<string | null>(null);

  const filteredUsers = users.filter(user => {
    if (searchQuery && !user.email.toLowerCase().includes(searchQuery.toLowerCase()) && !user.name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterRole !== 'ALL' && user.role !== filterRole) return false;
    if (filterStatus !== 'ALL' && user.status !== filterStatus) return false;
    return true;
  });

  const handlePlanChange = (userId: string, newPlan: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, plan: newPlan } : u));
    setShowPlanModal(null);
  };

  const handleRoleChange = (userId: string, newRole: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    setShowRoleModal(null);
  };

  const handleToggleStatus = (userId: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : u));
  };

  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.status === 'ACTIVE').length;
  const adminUsers = users.filter(u => u.role === 'ADMIN').length;
  const premiumUsers = users.filter(u => u.plan === 'PREMIUM').length;

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-gray-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">유저 관리</h1>
            <p className="mt-1 text-sm text-gray-500">이용자 계정 생성, 편집, 삭제 및 권한 관리</p>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-50 rounded-lg text-indigo-700 font-medium text-sm hover:bg-indigo-100 transition-colors">
            <Plus size={16} /> 유저 생성
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* KPI 요약 */}
        <section className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">총 유저 수</div>
            <div className="text-3xl font-bold text-gray-700">{totalUsers}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">활성 유저</div>
            <div className="text-3xl font-bold text-green-600">{activeUsers}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">관리자</div>
            <div className="text-3xl font-bold text-indigo-600">{adminUsers}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">Premium</div>
            <div className="text-3xl font-bold text-purple-600">{premiumUsers}</div>
          </div>
        </section>

        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <div className="flex-1 relative min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="이메일 또는 이름 검색..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <select value={filterRole} onChange={e => setFilterRole(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">전체 역할</option>
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">전체 상태</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="PENDING">PENDING</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </section>

        {/* 유저 목록 테이블 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-200">
                  <th className="px-3 py-3 text-left text-gray-500 font-medium">이메일</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium">이름</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-24">역할</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-28">플랜</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-24">상태</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">자산</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">진단</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-20">로그인</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-32">마지막 로그인</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-36">작업</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 font-medium text-xs">{user.email}</td>
                    <td className="px-3 py-3 text-xs">{user.name || '-'}</td>
                    <td className="px-3 py-3 text-center">
                      {user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' ? (
                        <span className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-2 py-1 rounded text-xs font-medium">
                          <Shield size={12} /> {user.role}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs">
                          <ShieldAlert size={12} /> USER
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                        user.plan === 'PREMIUM' ? 'bg-purple-50 text-purple-700' :
                        user.plan === 'STANDARD' ? 'bg-blue-50 text-blue-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {user.plan}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs ${
                        user.status === 'ACTIVE' ? 'bg-green-50 text-green-700' :
                        user.status === 'PENDING' ? 'bg-yellow-50 text-yellow-800' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center text-xs">{user.assets}</td>
                    <td className="px-3 py-3 text-center text-xs">{user.diagnoses}</td>
                    <td className="px-3 py-3 text-right text-xs font-medium">{user.loginCount}</td>
                    <td className="px-3 py-3 text-right text-xs text-gray-500">{user.lastLogin}</td>
                    <td className="px-3 py-3 text-center">
                      <div className="flex gap-1 justify-center">
                        <button onClick={() => setShowRoleModal(user.id)} title="역할 변경" className="p-1 bg-indigo-50 rounded hover:bg-indigo-100 transition-colors text-indigo-700">
                          <Shield size={14} />
                        </button>
                        <button onClick={() => setShowPlanModal(user.id)} title="플랜 변경" className="p-1 bg-purple-50 rounded hover:bg-purple-100 transition-colors text-purple-700">
                          <RefreshCw size={14} />
                        </button>
                        <button onClick={() => handleToggleStatus(user.id)} title={user.status === 'ACTIVE' ? '비활성화' : '활성화'} className={`p-1 rounded transition-colors ${user.status === 'ACTIVE' ? 'bg-red-50 hover:bg-red-100 text-red-600' : 'bg-green-50 hover:bg-green-100 text-green-600'}`}>
                          <LogOut size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center mt-4 pt-4">
            <span className="text-sm text-gray-500">총 {filteredUsers.length}명 표시</span>
            <div className="flex gap-1">
              <button disabled className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white cursor-not-allowed text-gray-400">&lt; 이전</button>
              <button className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors">다음 &gt;</button>
            </div>
          </div>
        </section>
      </main>

      {/* 플랜 변경 모달 */}
      {showPlanModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-[400px] max-w-[90%]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">플랜 변경</h3>
              <button onClick={() => setShowPlanModal(null)} className="p-1 hover:bg-gray-100 rounded"><X size={18} /></button>
            </div>
            <div className="space-y-2">
              {['FREE', 'STANDARD', 'PREMIUM'].map(plan => (
                <button
                  key={plan}
                  onClick={() => handlePlanChange(showPlanModal, plan)}
                  className={`w-full px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors ${
                    users.find(u => u.id === showPlanModal)?.plan === plan
                      ? 'bg-indigo-50 text-indigo-700 border-2 border-indigo-200'
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border-2 border-transparent'
                  }`}
                >
                  {plan}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 역할 변경 모달 */}
      {showRoleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-[400px] max-w-[90%]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">역할 변경</h3>
              <button onClick={() => setShowRoleModal(null)} className="p-1 hover:bg-gray-100 rounded"><X size={18} /></button>
            </div>
            <div className="space-y-2">
              {['USER', 'ADMIN', 'SUPER_ADMIN'].map(role => (
                <button
                  key={role}
                  onClick={() => handleRoleChange(showRoleModal, role)}
                  className={`w-full px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors ${
                    users.find(u => u.id === showRoleModal)?.role === role
                      ? 'bg-indigo-50 text-indigo-700 border-2 border-indigo-200'
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border-2 border-transparent'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
