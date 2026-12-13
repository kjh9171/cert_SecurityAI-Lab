'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { useRouter } from '@/lib/router-navigation';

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
  draft: { label: '작성중', color: 'bg-[#cccccc]' },
  submitted: { label: '검토대기', color: 'bg-amber-400/70' },
  published: { label: '승인', color: 'bg-emerald-400/70' },
  archived: { label: '보관', color: 'bg-[#e5e5e5]' },
};

export default function AdminIsmsSpecs() {
  const router = useRouter();
  const [manuals, setManuals] = useState<ManualRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadManuals();
    // loadManuals is re-created each render; this effect intentionally re-runs only when the filter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    const s = STATUS_STYLES[status] || { label: status, color: 'bg-[#e5e5e5]' };
    return s.color;
  };

  const statusLabel = (status: string) => {
    return STATUS_STYLES[status]?.label || status;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / ISMS Specs</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">운영명세서 검토</h1>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {['', 'submitted', 'published', 'draft'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`border px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${
              statusFilter === s
                ? 'border-[#10b981] bg-[#10b981] text-white'
                : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'
            }`}
          >
            {s === '' ? '전체' : statusLabel(s)}
          </button>
        ))}
      </div>

      <Card>
        {loading ? (
          <div className="py-8 text-center font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</div>
        ) : manuals.length === 0 ? (
          <div className="py-8 text-center text-[12px] text-[#888888]">검토 대기 중인 운영명세서가 없습니다.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[12px]">
              <thead className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                <tr>
                  <th className="px-3 py-2.5 font-normal">이용자</th>
                  <th className="px-3 py-2.5 font-normal">제목</th>
                  <th className="px-3 py-2.5 font-normal">도메인</th>
                  <th className="px-3 py-2.5 font-normal">상태</th>
                  <th className="px-3 py-2.5 font-normal">버전</th>
                  <th className="px-3 py-2.5 font-normal">제출일</th>
                  <th className="px-3 py-2.5 font-normal">액션</th>
                </tr>
              </thead>
              <tbody>
                {manuals.map((m) => (
                  <tr key={m.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                    <td className="px-3 py-2.5">
                      <div>
                        <p className="font-medium text-[#1a1a1a]">{m.user.name || m.user.company || '-'}</p>
                        <p className="text-[12px] text-[#888888]">{m.user.email}</p>
                      </div>
                    </td>
                    <td className="break-keep px-3 py-2.5 font-medium text-[#1a1a1a]">{m.title}</td>
                    <td className="px-3 py-2.5 text-[#737373]">{m.domain || '-'}</td>
                    <td className="px-3 py-2.5">
                      <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${statusColor(m.status)}`} />
                      <span className="text-[#666666]">{statusLabel(m.status)}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[12px] text-[#737373]">v{m.version}</td>
                    <td className="px-3 py-2.5 text-[#737373]">
                      {new Date(m.createdAt).toLocaleDateString('ko-KR')}
                    </td>
                    <td className="px-3 py-2.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-[12px]"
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
