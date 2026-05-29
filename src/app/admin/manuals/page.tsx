'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface ManualRecord {
  id: string; title: string; domain: string | null; area: string | null; status: string;
  approvedBy: string | null; createdAt: string;
  user: { name: string | null; email: string | null };
}

const STATUS_STYLES: Record<string, { label: string; color: string }> = {
  draft: { label: '작성중', color: 'bg-slate-600' },
  submitted: { label: '검토대기', color: 'bg-blue-500' },
  published: { label: '승인', color: 'bg-green-500' },
  archived: { label: '보관', color: 'bg-gray-500' },
};

export default function AdminManualsPage() {
  const [manuals, setManuals] = useState<ManualRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [editingManualId, setEditingManualId] = useState<string | null>(null);
  const [editingManualStatus, setEditingManualStatus] = useState('');

  useEffect(() => { loadManuals(); }, [statusFilter]);

  const loadManuals = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?tab=manuals');
      if (res.ok) {
        const data = await res.json();
        let filtered = data.manuals || [];
        if (statusFilter) filtered = filtered.filter((m: ManualRecord) => m.status === statusFilter);
        setManuals(filtered);
      }
    } catch {}
    setLoading(false);
  };

  const handleUpdateManualStatus = async (manualId: string) => {
    try {
      const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateManual', manualId, status: editingManualStatus }) });
      if (res.ok) { setEditingManualId(null); loadManuals(); }
    } catch {}
  };

  const handleDeleteManual = async (manualId: string) => {
    if (!confirm('정말 이 운영명세서를 삭제하시겠습니까?')) return;
    try { const res = await fetch(`/api/admin?manualId=${manualId}`, { method: 'DELETE' }); if (res.ok) loadManuals(); } catch {}
  };

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cyan-400">운영명세서 관리</h1>
      <div className="flex gap-2 mb-4">
        {['', 'draft', 'submitted', 'published', 'archived'].map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${statusFilter === s ? 'bg-cyan-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
            {s === '' ? '전체' : STATUS_STYLES[s]?.label || s}
          </button>
        ))}
      </div>
      <Card>
        <h3 className="text-sm font-bold mb-4 text-slate-300">운영명세서 목록 ({manuals.length}건)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="px-3 py-2">이용자</th><th className="px-3 py-2">제목</th><th className="px-3 py-2">도메인</th>
                <th className="px-3 py-2">상태</th><th className="px-3 py-2">생성일</th><th className="px-3 py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {manuals.map((manual) => (
                <tr key={manual.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  <td className="px-3 py-2 text-slate-300">{manual.user?.name || manual.user?.email || '-'}</td>
                  <td className="px-3 py-2 font-medium text-white">{manual.title}</td>
                  <td className="px-3 py-2 text-slate-400">{manual.domain || '-'}</td>
                  <td className="px-3 py-2">
                    {editingManualId === manual.id ? (
                      <select value={editingManualStatus} onChange={(e) => setEditingManualStatus(e.target.value)}
                        className="bg-slate-800 border border-slate-600 rounded px-1 py-0.5 text-[10px] text-white">
                        <option value="draft">작성중</option><option value="submitted">검토대기</option><option value="published">승인</option><option value="archived">보관</option>
                      </select>
                    ) : <span className={`${STATUS_STYLES[manual.status]?.color || 'bg-gray-500'} text-white px-2 py-0.5 rounded text-[10px]`}>{STATUS_STYLES[manual.status]?.label || manual.status}</span>}
                  </td>
                  <td className="px-3 py-2 text-slate-400">{new Date(manual.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      {editingManualId === manual.id ? (
                        <>
                          <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" onClick={() => handleUpdateManualStatus(manual.id)}>저장</Button>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => setEditingManualId(null)}>취소</Button>
                        </>
                      ) : (
                        <>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                            onClick={() => { setEditingManualId(manual.id); setEditingManualStatus(manual.status); }}>수정</Button>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteManual(manual.id)}>삭제</Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {manuals.length === 0 && <div className="text-center py-8 text-slate-500">운영명세서가 없습니다.</div>}
        </div>
      </Card>
    </div>
  );
}
