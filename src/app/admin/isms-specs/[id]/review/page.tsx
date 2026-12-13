'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from '@/lib/router-navigation';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import toast from 'react-hot-toast';

interface ManualDetail {
  id: string;
  title: string;
  domain: string | null;
  area: string | null;
  content: string;
  status: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  signature: string | null;
  rejectReason: string | null;
  user: { name: string | null; email: string | null; company: string | null };
  approver: { name: string | null; email: string | null } | null;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  draft: { label: '작성중', color: 'border-[#d9dde3] bg-[#f7f7f7] text-[#666666]' },
  submitted: { label: '검토대기', color: 'border-amber-500/40 bg-amber-500/10 text-amber-600' },
  published: { label: '승인 완료', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600' },
  archived: { label: '보관', color: 'border-[#d9dde3] bg-[#f7f7f7] text-[#737373]' },
};

const FIELD_CLASS = 'w-full border border-[#e2e8f0] bg-transparent p-2 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none';

export default function ReviewIsmsSpec() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [manual, setManual] = useState<ManualDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [adminComment, setAdminComment] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    if (id) loadManual();
    // loadManual is re-created each render; this effect intentionally reloads only when the route id changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadManual = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/isms-specs');
      if (res.ok) {
        const data = await res.json();
        const found = (data.manuals || []).find((m: ManualDetail) => m.id === id);
        setManual(found || null);
      }
    } catch (error) {
      console.error('[Load Review Error]', error);
    }
    setLoading(false);
  };

  const handleReview = async (status: 'published' | 'draft') => {
    if (status === 'draft' && !rejectReason.trim()) {
      toast.error('반려 사유를 입력해주세요.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/isms-specs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status,
          adminComment: status === 'draft' ? rejectReason : adminComment,
        }),
      });

      if (res.ok) {
        toast.success(status === 'published' ? '✅ 승인되었습니다.' : '반려 처리되었습니다.');
        router.push('/admin/isms-specs');
      } else {
        const data = await res.json();
        toast.error(data.message || '오류가 발생했습니다.');
      }
    } catch {
      toast.error('서버 오류가 발생했습니다.');
    }
    setSaving(false);
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p></div>;
  }

  if (!manual) {
    return (
      <div className="py-12 text-center">
        <p className="mb-4 text-[12px] text-[#888888]">운영명세서를 찾을 수 없습니다.</p>
        <Button variant="outline" onClick={() => router.push('/admin/isms-specs')}>목록으로</Button>
      </div>
    );
  }

  let content: Record<string, unknown> = {};
  try {
    content = JSON.parse(manual.content);
  } catch {
    content = { raw: manual.content };
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button
            onClick={() => router.push('/admin/isms-specs')}
            className="mb-2 flex items-center gap-1 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888] transition-colors hover:text-[#10b981]"
          >
            <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            목록으로
          </button>
          <h1 className="text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">운영명세서 검토</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Spec Content */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="break-keep text-[15px] font-semibold tracking-[-0.02em] text-[#1a1a1a]">{manual.title}</h2>
                  <p className="mt-1 text-[12px] text-[#888888]">
                    {manual.domain && `${manual.domain} > `}{manual.area}
                  </p>
                </div>
                <Badge variant="neutral">v{manual.version}</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#e2e8f0] pt-3 text-[12px] text-[#888888]">
                <span>작성자: {manual.user.name || manual.user.email}</span>
                <span>작성일: {new Date(manual.createdAt).toLocaleDateString('ko-KR')}</span>
                {manual.submittedAt && (
                  <span>검토요청: {new Date(manual.submittedAt).toLocaleDateString('ko-KR')}</span>
                )}
              </div>
              {manual.rejectReason && manual.status === 'draft' && (
                <div className="mt-2 border border-[#dc2626]/30 bg-[#dc2626]/[0.04] p-3">
                  <p className="mb-1 font-mono text-[12px] uppercase tracking-[0.14em] text-[#dc2626]">반려 사유</p>
                  <p className="break-keep text-[12px] text-[#dc2626]/80">{manual.rejectReason}</p>
                </div>
              )}

              <div className="border-t border-[#e2e8f0] pt-4">
                <h3 className="mb-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">명세서 내용</h3>
                <div className="space-y-3">
                  {Object.entries(content).map(([key, value]) => (
                    <div key={key}>
                      <p className="mb-1 font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">
                        {key.replace(/_/g, ' ')}
                      </p>
                      <p className="whitespace-pre-wrap break-keep border border-[#f0f0f0] bg-[#fafafa] p-3 text-[12px] leading-relaxed text-[#555555]">
                        {typeof value === 'string' ? value : JSON.stringify(value)}
                      </p>
                    </div>
                  ))}
                  {Object.keys(content).length === 0 && (
                    <p className="text-[12px] text-[#888888]">내용이 비어있습니다.</p>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Review Panel */}
        <div className="space-y-4">
          <Card>
            <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">검토 패널</h3>

            <div className="mb-4">
              <p className="mb-1 font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">현재 상태</p>
              <span className={`inline-flex items-center border px-3 py-1 font-mono text-[12px] uppercase tracking-[0.08em] ${
                manual.status === 'published' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600' :
                manual.status === 'submitted' ? 'border-amber-500/40 bg-amber-500/10 text-amber-600' :
                'border-[#d9dde3] bg-[#f7f7f7] text-[#666666]'
              }`}>
                {STATUS_LABELS[manual.status]?.label || manual.status}
              </span>
            </div>

            {manual.status === 'submitted' && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">검토 의견</label>
                  <textarea
                    value={adminComment}
                    onChange={(e) => setAdminComment(e.target.value)}
                    className={FIELD_CLASS}
                    rows={3}
                    placeholder="검토 의견을 입력하세요 (선택사항)"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">반려 사유</label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className={FIELD_CLASS}
                    rows={2}
                    placeholder="반려 시 사유를 입력하세요 (필수)"
                  />
                </div>

                <div className="space-y-2">
                  <Button
                    variant="primary"
                    className="w-full"
                    isLoading={saving}
                    onClick={() => handleReview('published')}
                  >
                    승인
                  </Button>
                  <Button
                    variant="danger"
                    className="w-full"
                    isLoading={saving}
                    onClick={() => handleReview('draft')}
                  >
                    반려
                  </Button>
                </div>
              </div>
            )}

            {manual.status === 'published' && (
              <div className="space-y-3">
                <div className="border border-emerald-500/30 bg-emerald-500/[0.06] p-3 text-center">
                  <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-emerald-600">✅ 승인 완료</p>
                </div>
                <div className="space-y-2 border border-[#e2e8f0] bg-[#fafafa] p-3 text-[12px]">
                  <p className="text-[#888888]">
                    <span className="text-[#9c9c9c]">승인자:</span>{' '}
                    <span className="text-[#4a4a4a]">{manual.approvedBy || manual.approver?.name || '-'}</span>
                  </p>
                  {manual.approvedAt && (
                    <p className="text-[#888888]">
                      <span className="text-[#9c9c9c]">승인일:</span>{' '}
                      <span className="text-[#4a4a4a]">{new Date(manual.approvedAt).toLocaleDateString('ko-KR')}</span>
                    </p>
                  )}
                  {manual.signature && (
                    <p className="text-[#888888]">
                      <span className="text-[#9c9c9c]">서명:</span>{' '}
                      <span className="font-mono text-[#4a4a4a]">{manual.signature}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {manual.status === 'draft' && (
              <div className="border border-[#e2e8f0] bg-[#fafafa] p-3 text-center">
                <p className="text-[12px] text-[#888888]">아직 검토 요청되지 않음</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
