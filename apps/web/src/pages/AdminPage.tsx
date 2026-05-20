import React, { useState, useEffect } from 'react';
import { admin as adminApi, assets as assetsApi, reports as reportsApi } from '../services/api';

type AdminTab = 'users' | 'signup' | 'recovery' | 'assets' | 'audit' | 'operations' | 'gap' | 'notices' | 'inquiries' | 'payments' | 'settings';

export default function AdminPage() {
  const [tab, setTab] = useState<AdminTab>('users');

  const tabs: { id: AdminTab; label: string; icon: string }[] = [
    { id: 'users', label: '👥 사용자', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
    { id: 'signup', label: '📝 가입 승인', icon: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H7v-1a6 6 0 00-9-5.197M13 16a3 3 0 100-6 3 3 0 000 6z' },
    { id: 'recovery', label: '🔐 계정 복구', icon: 'M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z' },
    { id: 'assets', label: '🖥️ 자산', icon: 'M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01' },
    { id: 'audit', label: '🔍 진단', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01' },
    { id: 'notices', label: '📢 공지', icon: 'M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z' },
    { id: 'inquiries', label: '💬 문의', icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' },
    { id: 'payments', label: '💳 결제', icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' },
    { id: 'settings', label: '⚙️ 설정', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">관리자 페이지</h1>
          <p className="text-sm text-gray-500">시스템 전반 설정 및 관리</p>
        </div>
        <div className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-xs font-medium">
          🔧 관리자 모드
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
              tab === t.id ? 'bg-slate-800 text-white shadow-lg' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'users' && <UsersTab />}
      {tab === 'signup' && <SignupRequestsTab />}
      {tab === 'recovery' && <RecoveryRequestsTab />}
      {tab === 'assets' && <AdminAssetsTab />}
      {tab === 'audit' && <AdminAuditTab />}
      {tab === 'operations' && <AdminOpsTab />}
      {tab === 'gap' && <AdminGapTab />}
      {tab === 'notices' && <AdminNoticesTab />}
      {tab === 'inquiries' && <AdminInquiriesTab />}
      {tab === 'payments' && <PaymentsTab />}
      {tab === 'settings' && <SettingsTab />}
    </div>
  );
}

function UsersTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => { adminApi.users().then(setUsers).catch(console.error).finally(() => setLoading(false)); }, []);

  const updateUser = async (id: string, data: any) => {
    await adminApi.updateUser(id, data);
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...data } : u));
  };

  const roleLabels: Record<string, string> = {
    admin: '관리자', organization_admin: '조직관리자', security_manager: '보안매니저', compliance_officer: '컴플라이언스', viewer: '뷰어'
  };

  const filteredUsers = search ? users.filter(u => u.name?.includes(search) || u.email?.includes(search)) : users;

  if (loading) return <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-base font-bold text-gray-900">사용자 관리</h3>
        <span className="text-sm text-gray-500">총 {users.length}명</span>
      </div>
      
      <div className="px-5 py-3 border-b border-gray-100">
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="사용자 검색..."
          className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 text-gray-500 font-medium border-b">
            <th className="p-4 text-left">사용자</th>
            <th className="p-4">역할</th>
            <th className="p-4">상태</th>
            <th className="p-4 text-right">마지막 로그인</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {filteredUsers.map(u => (
            <tr key={u.id} className="hover:bg-slate-50/40">
              <td className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm">
                    {u.name?.[0] || 'U'}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{u.name}</p>
                    <p className="text-xs text-gray-500">{u.email}</p>
                  </div>
                </div>
              </td>
              <td className="p-4">
                <select value={u.role} onChange={e => updateUser(u.id, { role: e.target.value })}
                  className="text-xs border border-gray-200 rounded-lg px-3 py-1.5 bg-white outline-none focus:border-blue-400">
                  {Object.entries(roleLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </td>
              <td className="p-4">
                <button onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                  className={`text-xs px-3 py-1.5 rounded-full font-medium ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                  {u.is_active ? '활성' : '비활성'}
                </button>
              </td>
              <td className="p-4 text-right text-gray-500 text-sm">
                {u.last_login_at ? new Date(u.last_login_at).toLocaleDateString('ko-KR') : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SignupRequestsTab() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = () => { setLoading(true); adminApi.signupRequests().then(setRequests).catch(console.error).finally(() => setLoading(false)); };
  useEffect(() => { fetch(); }, []);

  const handleRequest = async (id: string, status: string) => {
    const reason = status === 'rejected' ? prompt('거절 사유를 입력하세요:') : '';
    await adminApi.approveSignup(id, status, reason || '');
    fetch();
  };

  if (loading) return <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100"><h3 className="text-sm font-bold text-gray-900">가입 승인 요청</h3></div>
      {requests.length === 0 ? (
        <div className="p-12 text-center text-gray-400 text-sm">대기 중인 가입 요청이 없습니다.</div>
      ) : (
        <table className="w-full text-xs">
          <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-4 text-left">이름</th><th className="p-4 text-left">이메일</th><th className="p-4">조직</th><th className="p-4">상태</th><th className="p-4">요청일</th><th className="p-4">처리</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {requests.map(r => (
              <tr key={r.id} className="hover:bg-slate-50/40">
                <td className="p-4 font-medium text-gray-900">{r.name}</td>
                <td className="p-4 text-gray-500">{r.email}</td>
                <td className="p-4 text-gray-500">{r.organization_name || '-'}</td>
                <td className="p-4">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${r.status === 'pending' ? 'bg-amber-100 text-amber-700' : r.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {r.status === 'pending' ? '대기' : r.status === 'approved' ? '승인' : '거절'}
                  </span>
                </td>
                <td className="p-4 text-gray-500">{new Date(r.created_at).toLocaleDateString('ko-KR')}</td>
                <td className="p-4">
                  {r.status === 'pending' && (
                    <div className="flex gap-1">
                      <button onClick={() => handleRequest(r.id, 'approved')} className="px-2 py-1 bg-emerald-500 text-white rounded text-[10px] font-bold hover:bg-emerald-600">승인</button>
                      <button onClick={() => handleRequest(r.id, 'rejected')} className="px-2 py-1 bg-red-500 text-white rounded text-[10px] font-bold hover:bg-red-600">거절</button>
                    </div>
                  )}
                  {r.rejection_reason && <span className="text-[10px] text-red-500">{r.rejection_reason}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function RecoveryRequestsTab() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tempPasswords, setTempPasswords] = useState<Record<string, string>>({});

  const fetch = () => { setLoading(true); adminApi.recoveryRequests().then(setRequests).catch(console.error).finally(() => setLoading(false)); };
  useEffect(() => { fetch(); }, []);

  const handleRequest = async (id: string, status: string) => {
    if (status === 'approved') {
      const reason = prompt('복구 승인 시 임시 비밀번호가 생성됩니다. 계속하시겠습니까? (확인: 승인)');
      if (reason === null) return;
      const res = await adminApi.approveRecovery(id, 'approved');
      if (res.temp_password) setTempPasswords(prev => ({ ...prev, [id]: res.temp_password }));
    } else {
      const reason = prompt('거절 사유를 입력하세요:') || '';
      await adminApi.approveRecovery(id, 'rejected', reason);
    }
    fetch();
  };

  if (loading) return <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100"><h3 className="text-sm font-bold text-gray-900">계정 복구 요청</h3></div>
      {requests.length === 0 ? (
        <div className="p-12 text-center text-gray-400 text-sm">대기 중인 복구 요청이 없습니다.</div>
      ) : (
        <table className="w-full text-xs">
          <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-4 text-left">이메일</th><th className="p-4 text-left">사유</th><th className="p-4">상태</th><th className="p-4">요청일</th><th className="p-4">처리</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {requests.map(r => (
              <tr key={r.id} className="hover:bg-slate-50/40">
                <td className="p-4 font-medium text-gray-900">{r.email}</td>
                <td className="p-4 text-gray-500 max-w-[200px] truncate">{r.reason || '-'}</td>
                <td className="p-4">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${r.status === 'pending' ? 'bg-amber-100 text-amber-700' : r.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {r.status === 'pending' ? '대기' : r.status === 'approved' ? '승인' : '거절'}
                  </span>
                </td>
                <td className="p-4 text-gray-500">{new Date(r.created_at).toLocaleDateString('ko-KR')}</td>
                <td className="p-4">
                  {r.status === 'pending' && (
                    <div className="flex gap-1">
                      <button onClick={() => handleRequest(r.id, 'approved')} className="px-2 py-1 bg-emerald-500 text-white rounded text-[10px] font-bold hover:bg-emerald-600">승인</button>
                      <button onClick={() => handleRequest(r.id, 'rejected')} className="px-2 py-1 bg-red-500 text-white rounded text-[10px] font-bold hover:bg-red-600">거절</button>
                    </div>
                  )}
                  {tempPasswords[r.id] && (
                    <div className="mt-1 p-2 bg-blue-50 border border-blue-100 rounded text-[10px] text-blue-700">
                      임시 비밀번호: <strong>{tempPasswords[r.id]}</strong>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function AdminAssetsTab() {
  const [assetList, setAssetList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = () => { setLoading(true); assetsApi.list().then(setAssetList).catch(console.error).finally(() => setLoading(false)); };
  useEffect(() => { fetch(); }, []);

  const handleDelete = async (id: string) => { if (confirm('삭제하시겠습니까?')) { await assetsApi.remove(id); fetch(); } };

  if (loading) return <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex justify-between items-center">
        <h3 className="text-sm font-bold text-gray-900">자산 관리</h3>
        <span className="text-xs text-gray-500">총 {assetList.length}개</span>
      </div>
      <table className="w-full text-xs">
        <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-4 text-left">이름</th><th className="p-4">유형</th><th className="p-4">IP</th><th className="p-4">OS</th><th className="p-4">점수</th><th className="p-4">상태</th><th className="p-4">관리</th></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {assetList.map(a => (
            <tr key={a.id} className="hover:bg-slate-50/40">
              <td className="p-4 font-medium text-gray-900">{a.name}</td>
              <td className="p-4"><span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{a.type}</span></td>
              <td className="p-4 text-gray-500">{a.ip_address}</td>
              <td className="p-4 text-gray-500">{a.os}</td>
              <td className="p-4 font-bold" style={{ color: a.score < 60 ? '#EF4444' : a.score < 80 ? '#F59E0B' : '#10B981' }}>{a.score || '-'}</td>
              <td className="p-4"><span className={`text-[10px] px-2 py-0.5 rounded-full ${a.status === 'done' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{a.status}</span></td>
              <td className="p-4"><button onClick={() => handleDelete(a.id)} className="text-red-500 hover:text-red-600 text-[10px]">삭제</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminAuditTab() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsApi.list().then(setResults).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100"><h3 className="text-sm font-bold text-gray-900">서버 진단 이력</h3></div>
      <table className="w-full text-xs">
        <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-4 text-left">자산</th><th className="p-4">형식</th><th className="p-4">다운로드</th><th className="p-4 text-right">생성일</th></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {results.map(r => (
            <tr key={r.id} className="hover:bg-slate-50/40">
              <td className="p-4 font-medium text-gray-900">{r.asset_name || r.title}</td>
              <td className="p-4 text-center"><span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-[10px] font-bold uppercase">{r.format}</span></td>
              <td className="p-4 text-center text-gray-500">{r.download_count || 0}회</td>
              <td className="p-4 text-right text-gray-500">{new Date(r.created_at).toLocaleDateString('ko-KR')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminOpsTab() {
  return <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm"><p className="text-gray-400 font-medium">운영명세서 관리는 사이드바 메뉴에서 이용 가능합니다.</p></div>;
}

function AdminGapTab() {
  return <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm"><p className="text-gray-400 font-medium">갭 분석 관리는 사이드바 메뉴에서 이용 가능합니다.</p></div>;
}

function AdminNoticesTab() {
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', category: 'general', is_pinned: false });

  const fetch = () => { setLoading(true); adminApi.notices().then(setNotices).catch(console.error).finally(() => setLoading(false)); };
  useEffect(() => { fetch(); }, []);

  const handleCreate = async () => {
    if (!form.title || !form.content) return;
    await adminApi.createNotice(form);
    setShowNew(false); setForm({ title: '', content: '', category: 'general', is_pinned: false }); fetch();
  };

  const handleDelete = async (id: string) => { if (confirm('삭제하시겠습니까?')) { await adminApi.deleteNotice(id); fetch(); } };

  if (loading) return <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />;

  return (
    <div className="space-y-3">
      <button onClick={() => setShowNew(true)} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
        새 공지사항
      </button>

      {showNew && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-gray-900">새 공지사항</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div><label className="block text-gray-500 font-semibold mb-1">제목</label><input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" /></div>
            <div><label className="block text-gray-500 font-semibold mb-1">분류</label><select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white outline-none focus:border-blue-500"><option value="general">일반</option><option value="system">시스템</option><option value="security">보안</option><option value="update">업데이트</option></select></div>
          </div>
          <div className="text-xs"><label className="block text-gray-500 font-semibold mb-1">내용</label><textarea rows={4} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" /></div>
          <label className="flex items-center gap-2 text-xs text-gray-600"><input type="checkbox" checked={form.is_pinned} onChange={e => setForm(f => ({ ...f, is_pinned: e.target.checked }))} /> 상단 고정</label>
          <div className="flex gap-2 text-xs">
            <button onClick={() => setShowNew(false)} className="px-4 py-2 border border-gray-300 text-gray-600 font-bold rounded-lg hover:bg-gray-50">취소</button>
            <button onClick={handleCreate} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">등록</button>
          </div>
        </div>
      )}

      {notices.map(n => (
        <div key={n.id} className={`bg-white border rounded-xl p-5 shadow-sm ${n.is_pinned ? 'border-blue-200 bg-blue-50/30' : 'border-gray-200'}`}>
          <div className="flex items-center gap-2 mb-1">
            {n.is_pinned && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">공지</span>}
            <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{n.category}</span>
            <span className="text-[10px] text-gray-400 ml-auto">{new Date(n.created_at).toLocaleDateString('ko-KR')} | {n.author_name}</span>
          </div>
          <h3 className="text-sm font-bold text-gray-900">{n.title}</h3>
          <p className="text-xs text-gray-600 mt-1 whitespace-pre-wrap">{n.content}</p>
          <button onClick={() => handleDelete(n.id)} className="mt-2 text-[10px] text-red-500 hover:text-red-600">삭제</button>
        </div>
      ))}
    </div>
  );
}

function AdminInquiriesTab() {
  const [inquiryList, setInquiryList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = () => { setLoading(true); import('../services/api').then(m => m.inquiries.list()).then(setInquiryList).catch(console.error).finally(() => setLoading(false)); };
  useEffect(() => { fetch(); }, []);

  const handleAnswer = async (id: string, answer: string) => {
    await import('../services/api').then(m => m.inquiries.answer(id, answer, 'answered'));
    fetch();
  };

  if (loading) return <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />;

  return (
    <div className="space-y-3">
      {inquiryList.filter(i => i.status === 'pending').length > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700">
          미답변 문의 {inquiryList.filter(i => i.status === 'pending').length}건
        </div>
      )}
      {inquiryList.map(inq => (
        <div key={inq.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${inq.status === 'pending' ? 'bg-amber-100 text-amber-700' : inq.status === 'answered' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
              {inq.status === 'pending' ? '대기' : inq.status === 'answered' ? '답변완료' : '처리중'}
            </span>
            <span className="text-[10px] text-gray-500">{inq.user_name}</span>
            <span className="text-[10px] text-gray-400 ml-auto">{new Date(inq.created_at).toLocaleDateString('ko-KR')}</span>
          </div>
          <h3 className="text-sm font-bold text-gray-900">{inq.title}</h3>
          <p className="text-xs text-gray-600 mt-1 whitespace-pre-wrap">{inq.content}</p>
          {inq.answer && (
            <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-lg">
              <p className="text-[10px] text-blue-500 font-bold mb-1">답변</p>
              <p className="text-xs text-blue-900">{inq.answer}</p>
            </div>
          )}
          {inq.status !== 'answered' && <AdminAnswerForm inquiryId={inq.id} onAnswered={handleAnswer} />}
        </div>
      ))}
    </div>
  );
}

function AdminAnswerForm({ inquiryId, onAnswered }: { inquiryId: string; onAnswered: (id: string, answer: string) => void }) {
  const [answer, setAnswer] = useState('');
  return (
    <div className="mt-3 flex gap-2">
      <input type="text" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="답변 입력..." className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs outline-none focus:border-blue-500" />
      <button onClick={() => onAnswered(inquiryId, answer)} disabled={!answer} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition disabled:opacity-50">답변</button>
    </div>
  );
}

function PaymentsTab() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ user_id: '', plan_type: 'basic', amount: 0, status: 'approved', period_start: '', period_end: '' });

  const fetch = () => { setLoading(true); adminApi.payments().then(setPayments).catch(console.error).finally(() => setLoading(false)); };
  useEffect(() => { fetch(); }, []);

  const handleStatus = async (id: string, status: string) => { await adminApi.updatePayment(id, status); fetch(); };
  const handleCreate = async () => {
    if (!form.amount || !form.period_start) return;
    await adminApi.createPayment({ ...form, amount: parseFloat(String(form.amount)) });
    setShowNew(false); setForm({ user_id: '', plan_type: 'basic', amount: 0, status: 'approved', period_start: '', period_end: '' }); fetch();
  };

  if (loading) return <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex justify-between items-center">
        <h3 className="text-sm font-bold text-gray-900">결제 관리</h3>
        <button onClick={() => setShowNew(true)} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700">결제 등록</button>
      </div>
      {showNew && (
        <div className="p-5 border-b border-gray-100 bg-gray-50 space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
            <div><label className="block text-gray-500 font-semibold mb-1">사용자 ID</label><input type="text" value={form.user_id} onChange={e => setForm(f => ({ ...f, user_id: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none" /></div>
            <div><label className="block text-gray-500 font-semibold mb-1">요금제</label><select value={form.plan_type} onChange={e => setForm(f => ({ ...f, plan_type: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"><option value="basic">Basic</option><option value="pro">Pro</option><option value="enterprise">Enterprise</option></select></div>
            <div><label className="block text-gray-500 font-semibold mb-1">금액</label><input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none" /></div>
            <div><label className="block text-gray-500 font-semibold mb-1">시작일</label><input type="date" value={form.period_start} onChange={e => setForm(f => ({ ...f, period_start: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none" /></div>
            <div><label className="block text-gray-500 font-semibold mb-1">종료일</label><input type="date" value={form.period_end} onChange={e => setForm(f => ({ ...f, period_end: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none" /></div>
          </div>
          <div className="flex gap-2 text-xs"><button onClick={() => setShowNew(false)} className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg">취소</button><button onClick={handleCreate} className="px-4 py-2 bg-blue-600 text-white rounded-lg">등록</button></div>
        </div>
      )}
      <table className="w-full text-xs">
        <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-4 text-left">사용자</th><th className="p-4">요금제</th><th className="p-4 text-right">금액</th><th className="p-4">상태</th><th className="p-4">기간</th><th className="p-4">처리</th></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {payments.map(p => (
            <tr key={p.id} className="hover:bg-slate-50/40">
              <td className="p-4 font-medium text-gray-900">{p.user_name || p.user_id}</td>
              <td className="p-4"><span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 uppercase">{p.plan_type}</span></td>
              <td className="p-4 text-right font-bold">{Number(p.amount).toLocaleString()}원</td>
              <td className="p-4"><span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${p.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : p.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>{p.status}</span></td>
              <td className="p-4 text-gray-500">{p.period_start ? `${new Date(p.period_start).toLocaleDateString()}~${p.period_end ? new Date(p.period_end).toLocaleDateString() : ''}` : '-'}</td>
              <td className="p-4">{p.status === 'pending' && <div className="flex gap-1"><button onClick={() => handleStatus(p.id, 'approved')} className="px-2 py-1 bg-emerald-500 text-white rounded text-[10px]">승인</button><button onClick={() => handleStatus(p.id, 'rejected')} className="px-2 py-1 bg-red-500 text-white rounded text-[10px]">거절</button></div>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SettingsTab() {
  const [settings, setSettings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const fetch = () => { setLoading(true); adminApi.settings().then(setSettings).catch(console.error).finally(() => setLoading(false)); };
  useEffect(() => { fetch(); }, []);

  const handleSave = async () => {
    setSaving(true); setMsg('');
    try {
      await adminApi.updateSettings(settings.map(s => ({ key: s.setting_key, value: s.setting_value })));
      setMsg('설정이 저장되었습니다.');
    } catch (err: any) { setMsg(err.message); }
    finally { setSaving(false); }
  };

  const updateValue = (key: string, value: string) => {
    setSettings(prev => prev.map(s => s.setting_key === key ? { ...s, setting_value: value } : s));
  };

  if (loading) return <div className="animate-pulse h-32 bg-gray-200 rounded-xl" />;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100"><h3 className="text-sm font-bold text-gray-900">시스템 설정</h3></div>
      <div className="p-5 space-y-4">
        {settings.map(s => (
          <div key={s.setting_key} className="flex items-center justify-between py-2 border-b border-gray-50">
            <div className="flex-1">
              <label className="text-xs font-semibold text-gray-700">{s.description || s.setting_key}</label>
              <p className="text-[10px] text-gray-400">{s.setting_key}</p>
            </div>
            {s.setting_type === 'boolean' ? (
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={s.setting_value === 'true'} onChange={e => updateValue(s.setting_key, String(e.target.checked))}
                  className="sr-only peer" />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600" />
              </label>
            ) : s.setting_type === 'number' ? (
              <input type="number" value={s.setting_value} onChange={e => updateValue(s.setting_key, e.target.value)}
                className="w-24 px-3 py-1.5 text-xs border border-gray-300 rounded-lg outline-none focus:border-blue-500 text-right" />
            ) : (
              <input type="text" value={s.setting_value} onChange={e => updateValue(s.setting_key, e.target.value)}
                className="w-48 px-3 py-1.5 text-xs border border-gray-300 rounded-lg outline-none focus:border-blue-500 text-right" />
            )}
          </div>
        ))}
        <div className="flex items-center gap-3 pt-4">
          <button onClick={handleSave} disabled={saving}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition disabled:opacity-50">
            {saving ? '저장 중...' : '설정 저장'}
          </button>
          {msg && <span className={`text-xs font-medium ${msg.includes('저장') ? 'text-emerald-600' : 'text-red-500'}`}>{msg}</span>}
        </div>
      </div>
    </div>
  );
}
