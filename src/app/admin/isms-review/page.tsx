'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useRouter } from '@/lib/router-navigation';

interface ManualRecord {
  id: string; title: string; domain: string | null; area: string | null; status: string;
  version: string; createdAt: string; updatedAt: string;
  user: { id: string; name: string | null; email: string | null; company: string | null };
}

const STATUS_STYLES: Record<string, { label: string; color: string }> = {
  draft: { label: '작성중', color: 'border-white/15 bg-white/[0.03] text-white/50' },
  submitted: { label: '검토대기', color: 'border-amber-500/40 bg-amber-500/10 text-amber-400' },
  published: { label: '승인', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400' },
  archived: { label: '보관', color: 'border-white/15 bg-white/[0.03] text-white/40' },
};

export default function AdminIsmsReviewPage() {
  const router = useRouter();
  const [manuals, setManuals] = useState<ManualRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  // loadManuals is re-created each render; this effect intentionally re-runs only when the filter changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadManuals(); }, [statusFilter]);

  const loadManuals = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/isms-specs');
      if (res.ok) {
        const data = await res.json();
        let filtered = data.manuals || [];
        if (statusFilter) filtered = filtered.filter((m: ManualRecord) => m.status === statusFilter);
        setManuals(filtered);
      }
    } catch (error) { console.error("[SilentError]", error); }
    setLoading(false);
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/30">Admin / ISMS</p>
        <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#ededef]">ISMS 검토</h1>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {['', 'submitted', 'published', 'draft'].map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${statusFilter === s ? 'border-[#ededef] bg-[#ededef] text-[#09090b]' : 'border-white/20 bg-transparent text-white/50 hover:border-white/40 hover:text-white'}`}>
            {s === '' ? '전체' : STATUS_STYLES[s]?.label || s}
          </button>
        ))}
      </div>
      <Card>
        <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">검토 대기 목록 ({manuals.length}건)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-[12px]">
            <thead className="border-b border-white/[0.08] font-mono text-[9px] uppercase tracking-[0.14em] text-white/35">
              <tr>
                <th className="px-3 py-2.5 font-normal">이용자</th><th className="px-3 py-2.5 font-normal">제목</th><th className="px-3 py-2.5 font-normal">도메인</th>
                <th className="px-3 py-2.5 font-normal">상태</th><th className="px-3 py-2.5 font-normal">버전</th><th className="px-3 py-2.5 font-normal">생성일</th><th className="px-3 py-2.5 font-normal">관리</th>
              </tr>
            </thead>
            <tbody>
              {manuals.map((manual) => (
                <tr key={manual.id} className="border-b border-white/[0.08] transition-colors hover:bg-white/[0.02]">
                  <td className="px-3 py-2.5 text-white/50">{manual.user?.name || manual.user?.email || '-'}</td>
                  <td className="px-3 py-2.5 font-medium text-[#ededef]">{manual.title}</td>
                  <td className="px-3 py-2.5 text-white/40">{manual.domain || '-'}</td>
                  <td className="px-3 py-2.5"><span className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] ${STATUS_STYLES[manual.status]?.color || 'border-white/15 bg-white/[0.03] text-white/40'}`}>{STATUS_STYLES[manual.status]?.label || manual.status}</span></td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-white/40">v{manual.version}</td>
                  <td className="px-3 py-2.5 text-white/40">{new Date(manual.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2.5">
                    <Button variant="outline" size="sm" className="h-7 px-2 text-[10px]"
                      onClick={() => router.push(`/admin/isms-specs/${manual.id}/review`)}>검토</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {manuals.length === 0 && <div className="py-8 text-center text-[12px] text-white/30">검토 대기 중인 운영명세서가 없습니다.</div>}
        </div>
      </Card>
    </div>
  );
}
