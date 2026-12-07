'use client';
import { useState, useEffect } from 'react';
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
  draft: { label: '작성중', color: 'bg-white/25' },
  submitted: { label: '검토대기', color: 'bg-amber-400' },
  published: { label: '승인', color: 'bg-emerald-400' },
  archived: { label: '보관', color: 'bg-white/15' },
};

export default function ReviewListPage() {
  const router = useRouter();
  const [manuals, setManuals] = useState<ManualRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter] = useState('submitted');

  useEffect(() => {
    loadManuals();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount; loadManuals is recreated each render
  }, []);

  const loadManuals = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/manual/review');
      if (res.ok) {
        const data = await res.json();
        let filtered = data.manuals || [];
        if (statusFilter) {
          filtered = filtered.filter((m: ManualRecord) => m.status === statusFilter);
        }
        setManuals(filtered);
      } else if (res.status === 403) {
        setManuals([]);
      }
    } catch (error) {
      console.error('[Review List Load Error]', error);
    }
    setLoading(false);
  };

  const statusLabel = (s: string) => STATUS_STYLES[s]?.label || s;
  const statusColor = (s: string) => {
    const st = STATUS_STYLES[s] || { label: s, color: 'bg-white/15' };
    return st.color;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 break-keep">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
            <span aria-hidden className="inline-block h-[3px] w-[3px] bg-white/50" />
            MANUAL REVIEW
          </p>
          <h1 className="text-[1.35rem] font-semibold leading-tight tracking-[-0.02em] text-white/85">운영명세서 검토</h1>
          <p className="mt-1 text-[11px] text-white/35">정보보호책임자 권한으로 제출된 운영명세서를 검토합니다.</p>
        </div>
      </div>

      <div className="border border-white/[0.08] bg-[#111114]">
        {loading ? (
          <div className="py-8 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">로딩 중...</div>
        ) : manuals.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-4 h-8 w-8 border border-white/15" />
            <h3 className="mb-2 text-[13px] font-medium text-white/70">검토할 운영명세서가 없습니다</h3>
            <p className="text-[11px] text-white/35">검토 대기 중인 운영명세서가 없습니다.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[11px]">
              <thead>
                <tr className="border-b border-white/[0.08]">
                  <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">작성자</th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">회사</th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">제목</th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">도메인</th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">상태</th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">버전</th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">제출일</th>
                  <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.1em] text-white/35">액션</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {manuals.map((m) => (
                  <tr key={m.id} className="transition-colors hover:bg-white/[0.02]">
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-white/85">{m.user.name || '-'}</p>
                      <p className="font-mono text-[10px] text-white/30">{m.user.email}</p>
                    </td>
                    <td className="px-3 py-2.5 text-white/40">{m.user.company || '-'}</td>
                    <td className="px-3 py-2.5 font-medium text-white/70">{m.title}</td>
                    <td className="px-3 py-2.5 text-white/40">{m.domain || '-'}</td>
                    <td className="px-3 py-2.5">
                      <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${statusColor(m.status)}`} />
                      <span className="text-white/50">{statusLabel(m.status)}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-white/40">v{m.version}</td>
                    <td className="px-3 py-2.5 text-white/40">
                      {new Date(m.createdAt).toLocaleDateString('ko-KR')}
                    </td>
                    <td className="px-3 py-2.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/manual/review/${m.id}`)}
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
      </div>
    </div>
  );
}
