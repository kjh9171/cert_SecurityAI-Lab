// ============================================================
// 관리자 유저 관리 페이지
// CRUD 연동, 역할 변경 (USER ↔ ADMIN), 플랜 업그레이드/다운그레이드,
// 세션 관리 (로그아웃 강제)
// ============================================================

'use client';

import { useState } from 'react';
import { Users, Edit, Trash2, Shield, ShieldAlert, RefreshCw, LogOut } from 'lucide-react';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([
    { id: '1', email: 'user@example.com', name: '홍길동', role: 'USER', plan: 'PREMIUM', status: 'ACTIVE', loginCount: 45, lastLogin: '2026-05-18 14:30', sessions: 2 },
    { id: '2', email: 'admin@example.com', name: '이관리', role: 'ADMIN', plan: 'ENTERPRISE', status: 'ACTIVE', loginCount: 128, lastLogin: '2026-05-19 09:15', sessions: 1 },
    { id: '3', email: 'test@example.com', name: '김테스트', role: 'USER', plan: 'FREE', status: 'ACTIVE', loginCount: 8, lastLogin: '2026-05-17 16:20', sessions: 3 },
    { id: '4', email: 'pending@example.com', name: '박대기', role: 'USER', plan: 'STANDARD', status: 'PENDING_VERIFICATION', loginCount: 2, lastLogin: '2026-05-19 08:00', sessions: 1 },
    { id: '5', email: 'inactive@example.com', name: '최비활성화', role: 'USER', plan: 'FREE', status: 'INACTIVE', loginCount: 5, lastLogin: '2026-04-10 10:30', sessions: 0 },
  ]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold">유저 관리</h1>
            <p className="mt-1 text-sm text-slate-500">이용자 계정 생성, 편집, 삭제 및 권한 관리</p>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-sky-50 rounded-lg text-blue-700 font-medium text-sm hover:bg-sky-100 transition-colors">
            <Users size={16} /> 유저 생성
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <input type="text" placeholder='이메일 검색...' className="flex-1 min-w-[200px] px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
          <select className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20">
            <option>전체</option>
            <option>USER</option>
            <option>ADMIN</option>
          </select>
          <select className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20">
            <option>전체</option>
            <option>ACTIVE</option>
            <option>PENDING_VERIFICATION</option>
            <option>SUSPENDED</option>
          </select>
        </section>

        {/* 유저 목록 테이블 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-slate-200">
                  <th className="px-3 py-3 text-left text-slate-500 font-medium">이메일</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium">이름</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[100px]">역할</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[110px]">플랜</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[90px]">상태</th>
                  <th className="px-3 py-3 text-right text-slate-500 font-medium w-[80px]">로그인 횟수</th>
                  <th className="px-3 py-3 text-right text-slate-500 font-medium w-[120px]">마지막 로그인</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[80px]">세션 수</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[140px]">작업</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-slate-100">
                    <td className="px-3 py-3">{user.email}</td>
                    <td className="px-3 py-3">{user.name || '-'}</td>
                    <td className="px-3 py-3 text-center">
                      {user.role === 'ADMIN' ? (
                        <span className="inline-flex items-center gap-1.5 bg-sky-50 text-blue-700 px-2 py-1 rounded text-xs font-medium">
                          <Shield size={12} /> ADMIN
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs">
                          <ShieldAlert size={12} /> USER
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">{user.plan}</td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs ${user.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : user.status === 'PENDING_VERIFICATION' ? 'bg-yellow-50 text-yellow-800' : 'bg-slate-100 text-slate-600'}`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-medium">{user.loginCount}</td>
                    <td className="px-3 py-3 text-right text-xs text-slate-500">{user.lastLogin}</td>
                    <td className="px-3 py-3 text-center font-medium">{user.sessions}개</td>
                    <td className="px-3 py-3 text-center">
                      <div className="flex gap-1 justify-center">
                        <button onClick={() => {}} title="편집" className="p-1 bg-slate-100 border-none rounded hover:bg-slate-200 transition-colors text-slate-600">
                          <Edit size={14} />
                        </button>
                        <button onClick={() => {}} title="플랜 변경" className="p-1 bg-sky-50 rounded hover:bg-sky-100 transition-colors text-blue-700">
                          <RefreshCw size={14} />
                        </button>
                        {user.status === 'ACTIVE' && (
                          <>
                            <button onClick={() => {}} title="세션 무효화" className="p-1 bg-red-50 rounded hover:bg-red-100 transition-colors text-red-600">
                              <LogOut size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 페이지네이션 */}
          <div className="flex justify-between items-center mt-4 pt-4">
            <span className="text-sm text-slate-500">총 5件中 보기</span>
            <div className="flex gap-1">
              <button disabled className="px-3 py-1.5 border border-slate-300 rounded-md text-sm bg-white cursor-not-allowed text-slate-400">&lt; 이전</button>
              <button className="px-3 py-1.5 border border-slate-300 rounded-md text-sm bg-sky-50 text-blue-700 hover:bg-sky-100 transition-colors">다음 &gt;</button>
            </div>
          </div>
        </section>

        {/* KPI 요약 */}
        <section className="grid grid-cols-[repeat(4,1fr)] gap-4 mt-6">
          <KPICard label='총 유저 수' value={users.length.toString()} color='#378ADD' />
          <KPICard label='ADMIN' value={(users.filter((u) => u.role === 'ADMIN').length).toString()} color='#1E40AF' />
          <KPICard label='ACTIVE' value={(users.filter((u) => u.status === 'ACTIVE').length).toString()} color='#639922' />
          <KPICard label='평균 로그인' value={`${Math.round(users.reduce((sum, u) => sum + u.loginCount, 0) / users.length)}회`} color='#EF9F27' />
        </section>
      </main>
    </div>
  );
}

function KPICard({ label, value, color }: any) {
  return (
    <div style={{ background: '#fff', borderRadius: '12px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: '700', color: color, marginBottom: '4px' }}>{value}</div>
    </div>
  );
}
