'use client';

import { useEffect, useState } from 'react';
import { Search, Settings, User, Shield, Check, X, Loader2, Crown, Edit3, Activity, RotateCcw, Eye, Trash2 } from 'lucide-react';

interface DiagnosisReport {
  id: string;
  title: string | null;
  status: string;
  score: number | null;
  riskLevel: string | null;
  createdAt: string;
}

interface ActivityLog {
  id: string;
  userId: string;
  actionType: string;
  targetResource: string | null;
  targetId: string | null;
  method: string | null;
  statusCode: number | null;
  metadata: any;
  createdAt: string;
}

interface User {
  id: string;
  name: string | null;
  email: string;
  role: string;
  status: string;
  planType: string;
  isActive: boolean;
  loginCount: number;
  diagnosisCount: number;
  maxDiagnosisCount: number;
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
  
  // 진단 관리
  const [showDiagnosisModal, setShowDiagnosisModal] = useState(false);
  const [selectedUserForDiagnosis, setSelectedUserForDiagnosis] = useState<User | null>(null);
  const [diagnosisHistory, setDiagnosisHistory] = useState<DiagnosisReport[]>([]);
  const [diagnosisLoading, setDiagnosisLoading] = useState(false);
  const [diagnosisCountForm, setDiagnosisCountForm] = useState({ maxCount: 1, resetCount: false });

  // 활동 로그
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [selectedUserForActivity, setSelectedUserForActivity] = useState<User | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityStats, setActivityStats] = useState<any[]>([]);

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

  const openDiagnosisManagement = async (user: User) => {
    setSelectedUserForDiagnosis(user);
    setDiagnosisCountForm({ maxCount: user.maxDiagnosisCount, resetCount: false });
    setDiagnosisLoading(true);
    setShowDiagnosisModal(true);
    
    try {
      const res = await fetch(`/api/admin/users/${user.id}/diagnoses`);
      if (res.ok) {
        const data = await res.json();
        setDiagnosisHistory(data);
      }
    } catch (err) {
      console.error('Failed to fetch diagnosis history:', err);
    } finally {
      setDiagnosisLoading(false);
    }
  };

  const handleUpdateDiagnosisCount = async () => {
    if (!selectedUserForDiagnosis) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/users/${selectedUserForDiagnosis.id}/diagnosis-count`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maxDiagnosisCount: diagnosisCountForm.maxCount,
          resetCount: diagnosisCountForm.resetCount,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setUsers(users.map(u => 
          u.id === selectedUserForDiagnosis.id ? { ...u, ...updated } : u
        ));
        setShowDiagnosisModal(false);
      }
    } catch (err) {
      console.error('Failed to update diagnosis count:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDiagnosis = async (reportId: string) => {
    if (!confirm('정말 이 진단 기록을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/reports/${reportId}`, { method: 'DELETE' });
      if (res.ok) {
        setDiagnosisHistory(diagnosisHistory.filter(d => d.id !== reportId));
      }
    } catch (err) {
      console.error('Failed to delete diagnosis:', err);
    }
  };

  const openActivityLog = async (user: User) => {
    setSelectedUserForActivity(user);
    setActivityLoading(true);
    setShowActivityModal(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/activity?limit=50`);
      if (res.ok) {
        const data = await res.json();
        setActivityLogs(data.logs || []);
        setActivityStats(data.stats || []);
      }
    } catch (err) {
      console.error('Failed to fetch activity logs:', err);
    } finally {
      setActivityLoading(false);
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
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">진단 횟수</th>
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
                  <button
                    onClick={() => openDiagnosisManagement(user)}
                    className="inline-flex items-center gap-1 rounded-lg bg-cyan-900/30 px-2 py-1 text-xs text-cyan-400 hover:bg-cyan-900/50"
                  >
                    <Activity className="h-3 w-3" />
                    {user.diagnosisCount || 0} / {user.maxDiagnosisCount || 1}
                  </button>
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
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => openActivityLog(user)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-slate-300 hover:bg-purple-900/30 hover:text-purple-400"
                      title="활동 로그"
                    >
                      <Activity className="h-3.5 w-3.5" />
                      활동
                    </button>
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
                        권한
                      </button>
                    )}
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

      {showDiagnosisModal && selectedUserForDiagnosis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-white">진단 관리</h2>
                <p className="text-sm text-slate-400">{selectedUserForDiagnosis.name || selectedUserForDiagnosis.email}</p>
              </div>
              <button onClick={() => setShowDiagnosisModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 진단 횟수 설정 */}
            <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4 mb-6">
              <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-cyan-400" />
                진단 횟수 설정
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400">월간 최대 진단 횟수</label>
                  <input
                    type="number"
                    min="1"
                    value={diagnosisCountForm.maxCount}
                    onChange={(e) => setDiagnosisCountForm(f => ({ ...f, maxCount: parseInt(e.target.value) || 1 }))}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <label className="text-xs text-slate-400">현재 사용량</label>
                    <p className="mt-1 text-lg font-bold text-cyan-400">{selectedUserForDiagnosis.diagnosisCount}회</p>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={diagnosisCountForm.resetCount}
                      onChange={(e) => setDiagnosisCountForm(f => ({ ...f, resetCount: e.target.checked }))}
                      className="rounded border-slate-700 bg-slate-800 text-cyan-600"
                    />
                    <span className="text-sm text-slate-300">초기화</span>
                  </label>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleUpdateDiagnosisCount}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                  설정 저장
                </button>
              </div>
            </div>

            {/* 진단 이력 */}
            <div>
              <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" />
                진단 이력 ({diagnosisHistory.length}건)
              </h3>
              {diagnosisLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-cyan-500" />
                </div>
              ) : diagnosisHistory.length > 0 ? (
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {diagnosisHistory.map((report) => (
                    <div key={report.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-700 bg-slate-800/30">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${report.status === 'COMPLETED' ? 'bg-green-500' : 'bg-yellow-500'}`} />
                        <div>
                          <p className="text-sm font-medium text-white">{report.title || '제목 없음'}</p>
                          <p className="text-xs text-slate-500">
                            {new Date(report.createdAt).toLocaleString('ko-KR')}
                            {report.score !== null && <span className="ml-2 text-cyan-400">점수: {report.score}</span>}
                            {report.riskLevel && <span className={`ml-2 px-1.5 py-0.5 rounded text-xs ${report.riskLevel === 'CRITICAL' ? 'bg-red-900/50 text-red-400' : report.riskLevel === 'HIGH' ? 'bg-orange-900/50 text-orange-400' : 'bg-yellow-900/50 text-yellow-400'}`}>{report.riskLevel}</span>}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => window.open(`/dashboard?report=${report.id}`, '_blank')}
                          className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-cyan-400 hover:bg-slate-700"
                          title="상세 보기"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteDiagnosis(report.id)}
                          className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-900/20"
                          title="삭제"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-500 border border-dashed border-slate-700 rounded-lg">
                  진단 이력이 없습니다
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Activity Log Modal */}
      {showActivityModal && selectedUserForActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Activity className="h-5 w-5 text-purple-400" />
                  활동 로그 - {selectedUserForActivity.name || selectedUserForActivity.email}
                </h2>
                <p className="text-sm text-slate-400 mt-1">RBAC 감사 추적: 모든 API 호출 및 행위 기록</p>
              </div>
              <button onClick={() => setShowActivityModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 활동 통계 */}
            {activityStats.length > 0 && (
              <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4 mb-6">
                <h3 className="text-sm font-medium text-white mb-3">행위별 통계</h3>
                <div className="flex flex-wrap gap-2">
                  {activityStats.map((stat, idx) => (
                    <div key={idx} className="rounded-lg bg-slate-800 px-3 py-2">
                      <p className="text-xs text-slate-400">{stat.actionType}</p>
                      <p className="text-sm font-bold text-cyan-400">{stat.count}회</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 활동 로그 목록 */}
            <div>
              <h3 className="text-sm font-medium text-white mb-3">
                최근 활동 ({activityLogs.length}건)
              </h3>
              {activityLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-cyan-500" />
                </div>
              ) : activityLogs.length > 0 ? (
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {activityLogs.map((log) => (
                    <div key={log.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-700 bg-slate-800/30">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-purple-500" />
                        <div>
                          <p className="text-sm font-medium text-white">{log.actionType}</p>
                          <p className="text-xs text-slate-500">
                            {log.targetResource && <span className="text-cyan-400">{log.targetResource}</span>}
                            {log.method && <span className="ml-2 text-slate-400">[{log.method}]</span>}
                            {log.statusCode && (
                              <span className={`ml-2 ${log.statusCode >= 400 ? 'text-red-400' : 'text-green-400'}`}>
                                {log.statusCode}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">
                            {new Date(log.createdAt).toLocaleString('ko-KR')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-500 border border-dashed border-slate-700 rounded-lg">
                  활동 로그가 없습니다
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
