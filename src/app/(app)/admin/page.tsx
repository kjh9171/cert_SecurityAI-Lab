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
  createdAt: string;
  updatedAt: string;
  _count: {
    scanHistories: number;
    checklistAnswers: number;
    gapAnalyses: number;
    scanUploads: number;
    operationManuals: number;
  };
}

interface Stats {
  totalUsers: number;
  freeUsers: number;
  proUsers: number;
  enterpriseUsers: number;
  totalScans: number;
  totalChecklists: number;
  totalGapAnalyses: number;
  mrr: number;
}

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [editPlan, setEditPlan] = useState('');
  const [editRole, setEditRole] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
        setStats(data.stats);
      }
    } catch {
      // silently fail
    }
    setLoading(false);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user.id);
    setEditPlan(user.plan);
    setEditRole(user.role);
  };

  const handleSave = async (userId: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          plan: editPlan,
          role: editRole,
        }),
      });
      if (res.ok) {
        setEditingUser(null);
        loadData();
      }
    } catch {
      // silently fail
    }
    setSaving(false);
  };

  const handleDelete = async (userId: string) => {
    if (!confirm('정말 이 사용자를 삭제하시겠습니까? 모든 데이터가 삭제됩니다.')) return;
    try {
      const res = await fetch(`/api/admin?userId=${userId}`, { method: 'DELETE' });
      if (res.ok) {
        loadData();
      }
    } catch {
      // silently fail
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-textSecondary">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand-primary">관리자 대시보드</h1>

      {/* 통계 */}
      {stats && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">전체 회원</p>
              <p className="text-3xl font-bold text-brand-primary">{stats.totalUsers}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">Pro 구독자</p>
              <p className="text-3xl font-bold text-brand-accent">{stats.proUsers}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">Enterprise 구독자</p>
              <p className="text-3xl font-bold text-brand-primary">{stats.enterpriseUsers}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">월간 수익 (MRR)</p>
              <p className="text-3xl font-bold text-status-low">₩{stats.mrr.toLocaleString()}</p>
            </Card>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">총 스캔</p>
              <p className="text-2xl font-bold text-neutral-textPrimary">{stats.totalScans}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">총 체크리스트</p>
              <p className="text-2xl font-bold text-neutral-textPrimary">{stats.totalChecklists}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">갭 분석</p>
              <p className="text-2xl font-bold text-neutral-textPrimary">{stats.totalGapAnalyses}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">Free 사용자</p>
              <p className="text-2xl font-bold text-neutral-textSecondary">{stats.freeUsers}</p>
            </Card>
          </div>
        </>
      )}

      {/* 사용자 목록 */}
      <Card>
        <h3 className="text-lg font-medium mb-4 text-neutral-textSecondary">전체 회원 목록</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="text-xs text-neutral-textSecondary uppercase bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3">이름</th>
                <th className="px-4 py-3">이메일</th>
                <th className="px-4 py-3">권한</th>
                <th className="px-4 py-3">플랜</th>
                <th className="px-4 py-3">활동</th>
                <th className="px-4 py-3">가입일</th>
                <th className="px-4 py-3">관리</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="bg-white border-b hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-neutral-textPrimary">{user.name || '-'}</td>
                  <td className="px-4 py-3 text-neutral-textSecondary">{user.email}</td>
                  <td className="px-4 py-3">
                    {editingUser === user.id ? (
                      <select
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value)}
                        className="border border-gray-300 rounded px-2 py-1 text-xs"
                      >
                        <option value="USER">USER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    ) : (
                      <Badge level={user.role === 'ADMIN' ? 'critical' : 'neutral'}>
                        {user.role}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {editingUser === user.id ? (
                      <select
                        value={editPlan}
                        onChange={(e) => setEditPlan(e.target.value)}
                        className="border border-gray-300 rounded px-2 py-1 text-xs"
                      >
                        <option value="FREE">FREE</option>
                        <option value="PRO">PRO</option>
                        <option value="ENTERPRISE">ENTERPRISE</option>
                      </select>
                    ) : (
                      <Badge level={
                        user.plan === 'ENTERPRISE' ? 'high' :
                        user.plan === 'PRO' ? 'medium' : 'low'
                      }>
                        {user.plan}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-textSecondary">
                    <div>스캔: {user._count.scanHistories}</div>
                    <div>체크: {user._count.checklistAnswers}</div>
                    <div>갭: {user._count.gapAnalyses}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-textSecondary">
                    {new Date(user.createdAt).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-4 py-3">
                    {editingUser === user.id ? (
                      <div className="flex gap-1">
                        <Button variant="primary" className="text-xs py-1 h-auto px-2" isLoading={saving} onClick={() => handleSave(user.id)}>
                          저장
                        </Button>
                        <Button variant="outline" className="text-xs py-1 h-auto px-2" onClick={() => setEditingUser(null)}>
                          취소
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-1">
                        <Button variant="outline" className="text-xs py-1 h-auto px-2" onClick={() => handleEdit(user)}>
                          수정
                        </Button>
                        <Button variant="outline" className="text-xs py-1 h-auto px-2 text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(user.id)}>
                          삭제
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <div className="text-center py-12 text-neutral-textSecondary">
              가입된 회원이 없습니다.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
