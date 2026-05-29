'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { useRouter } from 'next/navigation';

interface ManualRecord {
  id: string;
  title: string;
  domain: string | null;
  area: string | null;
  status: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  user: { id: string; name: string | null; email: string | null; company: string | null };
}

const STATUS_STYLES: Record<string, { label: string; color: string }> = {
  draft: { label: '작성중', color: 'bg-slate-600' },
  submitted: { label: '검토대기', color: 'bg-blue-500' },
  published: { label: '승인', color: 'bg-green-500' },
  archived: { label: '보관', color: 'bg-gray-500' },
};

export default function AdminIsmsSpecs() {
  const router = useRouter();
  const [manuals, setManuals] = useState<ManualRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadManuals();
  }, [statusFilter]);

  const loadManuals = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/isms-specs');
      if (res.ok) {
        const data = await res.json();
        let filtered = data.manuals || [];
        if (statusFilter) {
          filtered = filtered.filter((m: ManualRecord) => m.status === statusFilter);
        }
        setManuals(filtered);
      }
    } catch (error) {
      console.error('[Admin ISMS Specs Load Error]', error);
    }
    setLoading(false);
  };

  const statusColor = (status: string) => {
    const s = STATUS_STYLES[status] || { label: status, color: 'bg-gray-500' };
    return s.color;
  };

  const statusLabel = (status: string) => {
    return STATUS_STYLES[status]?.label || status;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">운영명세서 검토</h1>
      </div>

      <div className="flex gap-2 mb-4">
        {['', 'submitted', 'published', 'draft'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              statusFilter === s
                ? 'bg-cyan-500 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            {s === '' ? '전체' : statusLabel(s)}
          </button>
        ))}
      </div>

      <Card>
        {loading ? (
          <div className="text-center py-8 text-slate-400">로딩 중...</div>
        ) : manuals.length === 0 ? (
          <div className="text-center py-8 text-slate-500">검토 대기 중인 운영명세서가 없습니다.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
                <tr>
                  <th className="px-3 py-2 text-slate-300">이용자</th>
                  <th className="px-3 py-2 text-slate-300">제목</th>
                  <th className="px-3 py-2 text-slate-300">도메인</th>
                  <th className="px-3 py-2 text-slate-300">상태</th>
                  <th className="px-3 py-2 text-slate-300">버전</th>
                  <th className="px-3 py-2 text-slate-300">제출일</th>
                  <th className="px-3 py-2 text-slate-300">액션</th>
                </tr>
              </thead>
              <tbody>
                {manuals.map((m) => (
                  <tr key={m.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                    <td className="px-3 py-2">
                      <div>
                        <p className="font-medium text-white">{m.user.name || m.user.company || '-'}</p>
                        <p className="text-[10px] text-slate-400">{m.user.email}</p>
                      </div>
                    </td>
                    <td className="px-3 py-2 font-medium text-white">{m.title}</td>
                    <td className="px-3 py-2 text-slate-400">{m.domain || '-'}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-block w-2 h-2 rounded-full ${statusColor(m.status)} mr-1.5`} />
                      <span className="text-slate-300">{statusLabel(m.status)}</span>
                    </td>
                    <td className="px-3 py-2 text-slate-400">v{m.version}</td>
                    <td className="px-3 py-2 text-slate-400">
                      {new Date(m.createdAt).toLocaleDateString('ko-KR')}
                    </td>
                    <td className="px-3 py-2">
                      <Button
                        variant="outline"
                        className="text-[10px] py-1 h-auto"
                        onClick={() => router.push(`/admin/isms-specs/${m.id}/review`)}
                      >
                        검토하기
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
