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
  draft: { label: '작성중', color: 'border-hover' },
  submitted: { label: '검토대기', color: 'bg-amber-400' },
  published: { label: '승인', color: 'bg-emerald-400' },
  archived: { label: '보관', color: 'border-default' },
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
    const st = STATUS_STYLES[s] || { label: s, color: 'border-default' };
    return st.color;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 break-keep">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.16em] text-secondary">
            <span aria-hidden className="inline-block h-[3px] w-[3px] text-accent" />
            MANUAL REVIEW
          </p>
          <h1 className="text-[1.35rem] font-semibold leading-tight tracking-[-0.02em] text-primary">운영명세서 검토</h1>
          <p className="mt-1 text-[12px] text-safe">정보보호책임자 권한으로 제출된 운영명세서를 검토합니다.</p>
        </div>
      </div>

      <div className="border border-default bg-white">
        {loading ? (
          <div className="py-8 text-center font-mono text-[12px] uppercase tracking-[0.14em] text-muted">로딩 중...</div>
        ) : manuals.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-4 h-8 w-8 border border-hover" />
            <h3 className="mb-2 text-[13px] font-medium text-secondary">검토할 운영명세서가 없습니다</h3>
            <p className="text-[12px] text-safe">검토 대기 중인 운영명세서가 없습니다.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[12px]">
              <thead>
                <tr className="border-b border-default">
                  <th className="px-3 py-2.5 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">작성자</th>
                  <th className="px-3 py-2.5 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">회사</th>
                  <th className="px-3 py-2.5 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">제목</th>
                  <th className="px-3 py-2.5 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">도메인</th>
                  <th className="px-3 py-2.5 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">상태</th>
                  <th className="px-3 py-2.5 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">버전</th>
                  <th className="px-3 py-2.5 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">제출일</th>
                  <th className="px-3 py-2.5 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">액션</th>
                </tr>
              </thead>
              <tbody className="divide-y border-default">
                {manuals.map((m) => (
                  <tr key={m.id} className="transition-colors hover:bg-base">
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-primary">{m.user.name || '-'}</p>
                      <p className="font-mono text-[12px] text-muted">{m.user.email}</p>
                    </td>
                    <td className="px-3 py-2.5 text-secondary">{m.user.company || '-'}</td>
                    <td className="px-3 py-2.5 font-medium text-secondary">{m.title}</td>
                    <td className="px-3 py-2.5 text-secondary">{m.domain || '-'}</td>
                    <td className="px-3 py-2.5">
                      <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${statusColor(m.status)}`} />
                      <span className="text-secondary">{statusLabel(m.status)}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-secondary">v{m.version}</td>
                    <td className="px-3 py-2.5 text-secondary">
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
