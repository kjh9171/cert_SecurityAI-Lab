'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface User {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  plan: string;
  status?: string;
  company: string | null;
  phone: string | null;
  provider: string | null;
  createdAt: string;
  _count: { assets: number; scanUploads: number };
}

interface PageAccessOverride {
  id: string;
  userId: string;
  pagePath: string;
  access: string;
  reason: string | null;
  expiresAt: string | null;
  createdAt: string;
  user?: { id: string; name: string | null; email: string | null; plan: string };
}

const FIELD_CLASS = 'w-full border border-white/[0.08] bg-transparent px-3 py-2 text-[12px] text-white placeholder:text-white/20 focus:border-white/50 focus:outline-none';
const SMALL_FIELD_CLASS = 'border border-white/[0.08] bg-transparent px-1.5 py-1 text-[10px] text-white focus:border-white/50 focus:outline-none [&>option]:bg-[#111114]';
const LABEL_CLASS = 'mb-1 block font-mono text-[9px] uppercase tracking-[0.14em] text-white/30';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [editPlan, setEditPlan] = useState('');
  const [editRole, setEditRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [showResetPwModal, setShowResetPwModal] = useState(false);
  const [resetPwUserId, setResetPwUserId] = useState('');
  const [resetPwNewPassword, setResetPwNewPassword] = useState('');
  const [resetPwConfirmPassword, setResetPwConfirmPassword] = useState('');
  const [resetPwError, setResetPwError] = useState('');

  const [loadError, setLoadError] = useState<string | null>(null);
  // Page Access Override state
  const [showPageAccessModal, setShowPageAccessModal] = useState(false);
  const [pageAccessUserId, setPageAccessUserId] = useState('');
  const [pageAccessUserName, setPageAccessUserName] = useState('');
  const [userOverrides, setUserOverrides] = useState<PageAccessOverride[]>([]);
  const [loadingOverrides, setLoadingOverrides] = useState(false);
  const [newOverridePage, setNewOverridePage] = useState('/gap');
  const [newOverrideAccess, setNewOverrideAccess] = useState('ALLOW');
  const [newOverrideReason, setNewOverrideReason] = useState('');
  const [newOverrideExpiresAt, setNewOverrideExpiresAt] = useState('');
  const [savingOverride, setSavingOverride] = useState(false);
  // Suspend / Activate
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [suspendUserId, setSuspendUserId] = useState('');
  const [suspendUserName, setSuspendUserName] = useState('');
  const [suspendReason, setSuspendReason] = useState('');
  const [suspending, setSuspending] = useState(false);

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    setLoading(true);
    setLoadError(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('/api/admin?tab=users', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      } else {
        setLoadError(`API 오류 (${res.status}): 데이터를 불러올 수 없습니다.`);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof Error && err.name === 'AbortError') {
        setLoadError('요청 시간이 초과되었습니다. 서버 상태를 확인해주세요.');
      } else {
        setLoadError('서버 연결에 실패했습니다. 네트워크 상태를 확인해주세요.');
        console.error('Failed to load users:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">Admin / Users</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#ededef]">회원 관리</h1>
        </div>
        <div className="border border-[#e5484d]/30 bg-[#e5484d]/[0.04] p-8 text-center">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#f87171]">데이터 로딩 실패</p>
          <p className="mb-4 break-keep text-[12px] text-white/40">{loadError}</p>
          <button onClick={() => { setLoadError(null); loadUsers(); }} className="border border-white/20 bg-transparent px-4 py-2 text-[12px] font-medium text-white/80 transition-colors hover:border-white hover:text-white">다시 시도</button>
        </div>
      </div>
    );
  }

  const handleSaveUser = async (userId: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateUser', userId, plan: editPlan, role: editRole }),
      });
      if (res.ok) { setEditingUser(null); loadUsers(); }
    } catch (error) { console.error("[SilentError]", error); }
    setSaving(false);
  };

  const handleResetPasswordClick = (userId: string) => {
    setResetPwUserId(userId);
    setResetPwNewPassword('');
    setResetPwConfirmPassword('');
    setResetPwError('');
    setShowResetPwModal(true);
  };

  const handleResetPasswordConfirm = async () => {
    if (resetPwNewPassword.length < 8) { setResetPwError('비밀번호는 최소 8자 이상이어야 합니다.'); return; }
    if (resetPwNewPassword !== resetPwConfirmPassword) { setResetPwError('비밀번호가 일치하지 않습니다.'); return; }
    if (!confirm('정말 사용자의 비밀번호를 초기화하시겠습니까?')) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resetPassword', userId: resetPwUserId, newPassword: resetPwNewPassword }),
      });
      if (res.ok) { alert('비밀번호가 성공적으로 초기화되었습니다.'); setShowResetPwModal(false); }
      else { const err = await res.json(); setResetPwError(err.message || '비밀번호 초기화에 실패했습니다.'); }
    } catch { setResetPwError('비밀번호 초기화 중 오류가 발생했습니다.'); }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('정말 이 사용자를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin?userId=${userId}`, { method: 'DELETE' });
      if (res.ok) loadUsers();
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleSuspendClick = (userId: string, userName: string) => {
    setSuspendUserId(userId);
    setSuspendUserName(userName || '사용자');
    setSuspendReason('');
    setShowSuspendModal(true);
  };

  const handleSuspendConfirm = async () => {
    setSuspending(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'suspendUser', userId: suspendUserId, reason: suspendReason }),
      });
      if (res.ok) { setShowSuspendModal(false); loadUsers(); }
      else alert('정지 처리에 실패했습니다.');
    } catch { alert('정지 처리 중 오류가 발생했습니다.'); }
    setSuspending(false);
  };

  const handleActivateUser = async (userId: string, userName: string) => {
    if (!confirm(`${userName || '이 사용자'}를 활성화하시겠습니까?`)) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'activateUser', userId }),
      });
      if (res.ok) loadUsers();
    } catch (error) { console.error("[SilentError]", error); }
  };

  // Page Access Override handlers
  const handleOpenPageAccess = async (userId: string, userName: string) => {
    setPageAccessUserId(userId);
    setPageAccessUserName(userName || '사용자');
    setShowPageAccessModal(true);
    await loadUserOverrides(userId);
  };

  const loadUserOverrides = async (userId: string) => {
    setLoadingOverrides(true);
    try {
      const res = await fetch('/api/admin/page-access');
      if (res.ok) {
        const data = await res.json();
        const allOverrides = data.overrides || [];
        setUserOverrides(allOverrides.filter((o: PageAccessOverride) => o.userId === userId));
      }
    } catch (error) { console.error("[SilentError]", error); }
    setLoadingOverrides(false);
  };

  const handleAddOverride = async () => {
    if (!pageAccessUserId || !newOverridePage) return;
    setSavingOverride(true);
    try {
      const res = await fetch('/api/admin/page-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: pageAccessUserId,
          pagePath: newOverridePage,
          access: newOverrideAccess,
          reason: newOverrideReason || null,
          expiresAt: newOverrideExpiresAt || null,
        }),
      });
      if (res.ok) {
        setNewOverrideReason('');
        setNewOverrideExpiresAt('');
        await loadUserOverrides(pageAccessUserId);
      }
    } catch (error) { console.error("[SilentError]", error); }
    setSavingOverride(false);
  };

  const handleDeleteOverride = async (overrideId: string) => {
    if (!confirm('이 접근 권한 설정을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/page-access?id=${overrideId}`, { method: 'DELETE' });
      if (res.ok) await loadUserOverrides(pageAccessUserId);
    } catch (error) { console.error("[SilentError]", error); }
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">Admin / Users</p>
        <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#ededef]">회원 관리</h1>
      </div>
      <Card>
        <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">전체 회원 목록 ({users.length}명)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-[12px]">
            <thead className="border-b border-white/[0.08] font-mono text-[9px] uppercase tracking-[0.14em] text-white/35">
              <tr>
                <th className="px-3 py-2.5 font-normal">이름</th><th className="px-3 py-2.5 font-normal">이메일</th><th className="px-3 py-2.5 font-normal">가입 방식</th><th className="px-3 py-2.5 font-normal">권한</th>
                <th className="px-3 py-2.5 font-normal">플랜</th><th className="px-3 py-2.5 font-normal">상태</th><th className="px-3 py-2.5 font-normal">자산</th><th className="px-3 py-2.5 font-normal">진단</th>
                <th className="px-3 py-2.5 font-normal">가입일</th><th className="px-3 py-2.5 font-normal">관리</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-white/[0.08] transition-colors hover:bg-white/[0.02]">
                  <td className="whitespace-nowrap px-3 py-2.5 font-medium text-[#ededef]">{user.name || '-'}</td>
                  <td className="px-3 py-2.5 text-white/40">{user.email}</td>
                  <td className="px-3 py-2.5">
                    {user.provider === 'google' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-white/40">
                        <svg className="h-3 w-3" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                        Google
                      </span>
                    ) : user.provider === 'github' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-white/40">
                        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>
                        GitHub
                      </span>
                    ) : (
                      <span className="text-[10px] text-white/30">이메일</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {editingUser === user.id ? (
                      <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className={SMALL_FIELD_CLASS}>
                        <option value="USER">USER</option><option value="MANAGER">MANAGER</option><option value="ADMIN">ADMIN</option>
                      </select>
                    ) : <Badge variant={user.role === 'ADMIN' ? 'critical' : user.role === 'MANAGER' ? 'high' : 'neutral'}>{user.role}</Badge>}
                  </td>
                  <td className="px-3 py-2.5">
                    {editingUser === user.id ? (
                      <select value={editPlan} onChange={(e) => setEditPlan(e.target.value)} className={SMALL_FIELD_CLASS}>
                        <option value="FREE">FREE</option><option value="PRO">PRO</option><option value="ENTERPRISE">ENTERPRISE</option>
                      </select>
                    ) : <Badge variant={user.plan === 'ENTERPRISE' ? 'high' : user.plan === 'PRO' ? 'medium' : 'low'}>{user.plan}</Badge>}
                  </td>
                  <td className="px-3 py-2.5">
                    {user.status === 'SUSPENDED' ? (
                      <Badge variant="high">정지</Badge>
                    ) : (
                      <Badge variant="low">활성</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-white/50">{user._count.assets}</td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-white/50">{user._count.scanUploads}</td>
                  <td className="px-3 py-2.5 text-white/40">{new Date(user.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2.5">
                    {editingUser === user.id ? (
                      <div className="flex gap-1">
                        <Button variant="primary" size="sm" className="h-7 px-2 text-[10px]" isLoading={saving} onClick={() => handleSaveUser(user.id)}>저장</Button>
                        <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={() => setEditingUser(null)}>취소</Button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={() => { setEditingUser(user.id); setEditPlan(user.plan); setEditRole(user.role); }}>수정</Button>
                        <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={() => handleOpenPageAccess(user.id, user.name || user.email || '')}>접근권한</Button>
                        <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={() => handleResetPasswordClick(user.id)}>비밀번호 초기화</Button>
                        {user.status === 'SUSPENDED' ? (
                          <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={() => handleActivateUser(user.id, user.name || user.email || '')}>활성화</Button>
                        ) : (
                          <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]" onClick={() => handleSuspendClick(user.id, user.name || user.email || '')}>정지</Button>
                        )}
                        <Button variant="danger" size="sm" className="h-7 px-2 text-[10px]" onClick={() => handleDeleteUser(user.id)}>삭제</Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && <div className="py-8 text-center text-[12px] text-white/30">가입된 회원이 없습니다.</div>}
        </div>
      </Card>

      {/* Reset Password Modal */}
      {showSuspendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="mx-4 w-full max-w-md border border-white/[0.18] bg-[#111114] p-6">
            <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">사용자 정지</h3>
            <p className="mb-4 break-keep text-[12px] leading-relaxed text-white/40">
              <strong className="text-white/70">{suspendUserName}</strong>님의 계정을 정지합니다. 정지된 계정은 로그인할 수 없습니다.
            </p>
            <div className="mb-4">
              <label className={LABEL_CLASS}>정지 사유 (선택)</label>
              <textarea
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                rows={3}
                className={`${FIELD_CLASS} resize-none`}
                placeholder="정지 사유를 입력하세요..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowSuspendModal(false)}>취소</Button>
              <Button variant="danger" size="sm" isLoading={suspending} onClick={handleSuspendConfirm}>정지</Button>
            </div>
          </div>
        </div>
      )}

      {showResetPwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="mx-4 w-full max-w-md border border-white/[0.18] bg-[#111114] p-6">
            <h3 className="mb-4 text-[15px] font-semibold tracking-[-0.02em] text-[#ededef]">비밀번호 초기화</h3>
            <div className="space-y-3">
              <div>
                <label className={LABEL_CLASS}>새 비밀번호</label>
                <input type="password" value={resetPwNewPassword} onChange={(e) => setResetPwNewPassword(e.target.value)}
                  className={FIELD_CLASS} placeholder="최소 8자 이상" />
              </div>
              <div>
                <label className={LABEL_CLASS}>새 비밀번호 확인</label>
                <input type="password" value={resetPwConfirmPassword} onChange={(e) => setResetPwConfirmPassword(e.target.value)}
                  className={FIELD_CLASS} placeholder="비밀번호 재입력" />
              </div>
              {resetPwError && <p className="text-[11px] text-[#f87171]">{resetPwError}</p>}
              <div className="flex gap-2">
                <Button variant="primary" className="flex-1" onClick={handleResetPasswordConfirm}>초기화</Button>
                <Button variant="outline" className="flex-1" onClick={() => setShowResetPwModal(false)}>취소</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Page Access Override Modal */}
      {showPageAccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="mx-4 max-h-[80vh] w-full max-w-2xl overflow-y-auto border border-white/[0.18] bg-[#111114] p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="break-keep text-[15px] font-semibold tracking-[-0.02em] text-[#ededef]">서비스 접근 권한 관리 - {pageAccessUserName}</h3>
              <button onClick={() => setShowPageAccessModal(false)} className="shrink-0 text-white/30 transition-colors hover:text-white">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Add New Override */}
            <div className="mb-4 border border-white/[0.08] bg-white/[0.02] p-4">
              <h4 className="mb-3 text-[12px] font-medium text-white/70">새 접근 권한 추가</h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>페이지 경로</label>
                  <select value={newOverridePage} onChange={(e) => setNewOverridePage(e.target.value)}
                    className={`${FIELD_CLASS} [&>option]:bg-[#111114] [&>option]:text-white`}>
                    <option value="/gap">갭분석 (/gap)</option>
                    <option value="/manual">운영명세서 (/manual)</option>
                    <option value="/reports">보고서 (/reports)</option>
                    <option value="/scan">진단 (/scan)</option>
                    <option value="/dashboard">대시보드 (/dashboard)</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>접근 권한</label>
                  <select value={newOverrideAccess} onChange={(e) => setNewOverrideAccess(e.target.value)}
                    className={`${FIELD_CLASS} [&>option]:bg-[#111114] [&>option]:text-white`}>
                    <option value="ALLOW">허용 (ALLOW)</option>
                    <option value="DENY">차단 (DENY)</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>사유</label>
                  <input type="text" value={newOverrideReason} onChange={(e) => setNewOverrideReason(e.target.value)}
                    className={FIELD_CLASS} placeholder="설정 사유 (선택)" />
                </div>
                <div>
                  <label className={LABEL_CLASS}>만료일시</label>
                  <input type="datetime-local" value={newOverrideExpiresAt} onChange={(e) => setNewOverrideExpiresAt(e.target.value)}
                    className={`${FIELD_CLASS} [color-scheme:dark]`} />
                </div>
              </div>
              <div className="mt-3">
                <Button variant="primary" size="sm" isLoading={savingOverride} onClick={handleAddOverride}>
                  추가
                </Button>
              </div>
            </div>

            {/* Existing Overrides */}
            <div>
              <h4 className="mb-3 text-[12px] font-medium text-white/70">현재 설정된 접근 권한 ({userOverrides.length}건)</h4>
              {loadingOverrides ? (
                <p className="py-4 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">로딩 중...</p>
              ) : userOverrides.length === 0 ? (
                <p className="py-4 text-center text-[12px] text-white/30">설정된 접근 권한이 없습니다.</p>
              ) : (
                <div className="space-y-2">
                  {userOverrides.map((override) => (
                    <div key={override.id} className="flex items-center justify-between gap-3 border border-white/[0.08] bg-white/[0.02] p-3">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={override.access === 'ALLOW' ? 'low' : 'high'}>
                            {override.access === 'ALLOW' ? '허용' : '차단'}
                          </Badge>
                          <span className="font-mono text-[12px] font-medium text-white/70">{override.pagePath}</span>
                        </div>
                        {override.reason && <p className="mt-1 break-keep text-[11px] text-white/30">사유: {override.reason}</p>}
                        {override.expiresAt && (
                          <p className="mt-1 text-[11px] text-white/20">
                            만료: {new Date(override.expiresAt).toLocaleString('ko-KR')}
                            {new Date(override.expiresAt) < new Date() && <span className="ml-2 text-[#f87171]">(만료됨)</span>}
                          </p>
                        )}
                      </div>
                      <Button variant="danger" size="sm" className="h-7 shrink-0 px-2 text-[10px]"
                        onClick={() => handleDeleteOverride(override.id)}>
                        삭제
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-white/[0.08] pt-4">
              <Button variant="outline" size="sm" onClick={() => setShowPageAccessModal(false)}>닫기</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
