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
  company: string | null;
  phone: string | null;
  createdAt: string;
  _count: { assets: number; scanUploads: number };
}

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

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?tab=users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch {}
    setLoading(false);
  };

  const handleSaveUser = async (userId: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateUser', userId, plan: editPlan, role: editRole }),
      });
      if (res.ok) { setEditingUser(null); loadUsers(); }
    } catch {}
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
    } catch {}
  };

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cyan-400">회원 관리</h1>
      <Card>
        <h3 className="text-sm font-bold mb-4 text-slate-300">전체 회원 목록 ({users.length}명)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="px-3 py-2">이름</th><th className="px-3 py-2">이메일</th><th className="px-3 py-2">권한</th>
                <th className="px-3 py-2">플랜</th><th className="px-3 py-2">자산</th><th className="px-3 py-2">진단</th>
                <th className="px-3 py-2">가입일</th><th className="px-3 py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  <td className="px-3 py-2 font-medium text-white">{user.name || '-'}</td>
                  <td className="px-3 py-2 text-slate-400">{user.email}</td>
                  <td className="px-3 py-2">
                    {editingUser === user.id ? (
                      <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                        <option value="USER">USER</option><option value="ADMIN">ADMIN</option>
                      </select>
                    ) : <Badge level={user.role === 'ADMIN' ? 'critical' : 'neutral'}>{user.role}</Badge>}
                  </td>
                  <td className="px-3 py-2">
                    {editingUser === user.id ? (
                      <select value={editPlan} onChange={(e) => setEditPlan(e.target.value)} className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                        <option value="FREE">FREE</option><option value="PRO">PRO</option><option value="ENTERPRISE">ENTERPRISE</option>
                      </select>
                    ) : <Badge level={user.plan === 'ENTERPRISE' ? 'high' : user.plan === 'PRO' ? 'medium' : 'low'}>{user.plan}</Badge>}
                  </td>
                  <td className="px-3 py-2 text-slate-300">{user._count.assets}</td>
                  <td className="px-3 py-2 text-slate-300">{user._count.scanUploads}</td>
                  <td className="px-3 py-2 text-slate-400">{new Date(user.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2">
                    {editingUser === user.id ? (
                      <div className="flex gap-1">
                        <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" isLoading={saving} onClick={() => handleSaveUser(user.id)}>저장</Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingUser(null)}>취소</Button>
                      </div>
                    ) : (
                      <div className="flex gap-1">
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setEditingUser(user.id); setEditPlan(user.plan); setEditRole(user.role); }}>수정</Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => handleResetPasswordClick(user.id)}>비밀번호 초기화</Button>
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteUser(user.id)}>삭제</Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && <div className="text-center py-8 text-slate-500">가입된 회원이 없습니다.</div>}
        </div>
      </Card>

      {showResetPwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#111827] border border-gray-800 rounded-xl w-full max-w-md mx-4 p-6">
            <h3 className="text-lg font-bold text-white mb-4">비밀번호 초기화</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-400 block mb-1">새 비밀번호</label>
                <input type="password" value={resetPwNewPassword} onChange={(e) => setResetPwNewPassword(e.target.value)}
                  className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" placeholder="최소 8자 이상" />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">새 비밀번호 확인</label>
                <input type="password" value={resetPwConfirmPassword} onChange={(e) => setResetPwConfirmPassword(e.target.value)}
                  className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" placeholder="비밀번호 재입력" />
              </div>
              {resetPwError && <p className="text-xs text-red-400">{resetPwError}</p>}
              <div className="flex gap-2">
                <Button variant="primary" className="flex-1 text-xs py-2" onClick={handleResetPasswordConfirm}>초기화</Button>
                <Button variant="outline" className="flex-1 text-xs py-2" onClick={() => setShowResetPwModal(false)}>취소</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
