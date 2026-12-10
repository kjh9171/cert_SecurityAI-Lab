'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from '@/lib/router-navigation';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { lineDiff, diffStats } from '@/lib/diff';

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
  draft: { label: '작성중', color: 'bg-[#d4d4d4]' },
  submitted: { label: '검토대기', color: 'bg-amber-400' },
  published: { label: '승인 완료', color: 'bg-emerald-400' },
  archived: { label: '보관', color: 'bg-[#e5e5e5]' },
};

export default function ReviewManualDetail() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [manual, setManual] = useState<ManualDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reviewComment, setReviewComment] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [diffLoading, setDiffLoading] = useState(false);
  const [diff, setDiff] = useState<{
    lines: Array<{ type: 'same' | 'added' | 'removed'; text: string }>;
    added: number;
    removed: number;
    baseVersion: string;
  } | null>(null);

  const loadDiff = async () => {
    if (!manual) return;
    setDiffLoading(true);
    setDiff(null);
    try {
      const res = await fetch(`/api/manual/versions?manualId=${id}`);
      if (!res.ok) {
        alert('버전 이력을 불러오지 못했습니다.');
        return;
      }
      const data = await res.json();
      const versions = (data.versions || []) as Array<{ content: string; version: string; createdAt: string }>;
      if (versions.length < 2) {
        alert('비교할 이전 버전이 없습니다.');
        return;
      }
      const base = versions[1]; // 최근 두 번째 버전
      const lines = lineDiff(base.content, manual.content);
      const stats = diffStats(lines);
      setDiff({ lines, added: stats.added, removed: stats.removed, baseVersion: base.version });
    } catch {
      alert('서버 오류가 발생했습니다.');
    } finally {
      setDiffLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadManual();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once when id is available; loadManual is recreated each render
  }, [id]);

  const loadManual = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/manual/review?manualId=${id}`);
      if (res.ok) {
        const data = await res.json();
        setManual(data.manual || null);
      } else {
        // Fallback: try loading from user's own manuals
        const myRes = await fetch('/api/manual');
        if (myRes.ok) {
          const myData = await myRes.json();
          const myFound = (myData.manuals || []).find((m: ManualDetail) => m.id === id);
          setManual(myFound || null);
        }
      }
    } catch (error) {
      console.error('[Load Review Error]', error);
    }
    setLoading(false);
  };

  const handleReview = async (status: 'published' | 'draft') => {
    if (status === 'draft' && !rejectReason.trim()) {
      alert('반려 사유를 입력해주세요.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/manual/review', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status,
          adminComment: status === 'draft' ? rejectReason : reviewComment,
        }),
      });

      if (res.ok) {
        alert(status === 'published' ? '✅ 승인되었습니다.' : '반려 처리되었습니다.');
        router.push('/manual/review');
      } else {
        const data = await res.json();
        alert(data.message || '오류가 발생했습니다.');
      }
    } catch {
      alert('서버 오류가 발생했습니다.');
    }
    setSaving(false);
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p></div>;
  }

  if (!manual) {
    return (
      <div className="mx-auto max-w-5xl py-12 text-center">
        <p className="mb-4 text-[11px] text-[#7d7d7d]">운영명세서를 찾을 수 없습니다.</p>
        <Button variant="outline" onClick={() => router.push('/manual/review')}>목록으로</Button>
      </div>
    );
  }

  // Parse content: stored as JSON array of {sectionTitle, content} or plain text
  const renderContent = () => {
    try {
      const parsed = JSON.parse(manual.content);
      if (Array.isArray(parsed) && parsed.length > 0 && 'sectionTitle' in parsed[0]) {
        return parsed.map((section: { sectionTitle: string; content: string }, idx: number) => (
          <div key={idx} className="mb-4">
            {section.sectionTitle && (
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">
                {section.sectionTitle}
              </p>
            )}
            <p className="whitespace-pre-wrap border border-[#e2e8f0] bg-[#fafafa] p-3 text-[11px] leading-relaxed text-[#666666]">
              {section.content || '(내용 없음)'}
            </p>
          </div>
        ));
      }
      if (typeof parsed === 'object' && parsed !== null) {
        return Object.entries(parsed).map(([key, value]) => (
          <div key={key} className="mb-4">
            <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">
              {key.replace(/_/g, ' ')}
            </p>
            <p className="border border-[#e2e8f0] bg-[#fafafa] p-3 text-[11px] leading-relaxed text-[#666666]">
              {typeof value === 'string' ? value : JSON.stringify(value)}
            </p>
          </div>
        ));
      }
    } catch {
      // Plain text fallback
      return (
        <div className="whitespace-pre-wrap border border-[#e2e8f0] bg-[#fafafa] p-3 text-[11px] leading-relaxed text-[#666666]">
          {manual.content || '(내용 없음)'}
        </div>
      );
    }
    return <p className="text-[11px] text-[#888888]">내용이 비어있습니다.</p>;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 break-keep">
      <div className="flex items-end justify-between gap-4">
        <div>
          <button
            onClick={() => router.push('/manual/review')}
            className="mb-2 flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d] transition-colors hover:text-[#10b981]"
          >
            <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            목록으로
          </button>
          <h1 className="text-[1.35rem] font-semibold leading-tight tracking-[-0.02em] text-[#333333]">운영명세서 검토</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Spec Content */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-semibold tracking-tight text-[#333333]">{manual.title}</h2>
                  <p className="mt-1 text-[11px] text-[#7d7d7d]">
                    {manual.domain && `${manual.domain} > `}{manual.area}
                  </p>
                </div>
                <Badge variant="neutral">v{manual.version}</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-[#e2e8f0] pt-3 font-mono text-[10px] text-[#888888]">
                <span>작성자: {manual.user.name || manual.user.email}</span>
                <span>작성일: {new Date(manual.createdAt).toLocaleDateString('ko-KR')}</span>
                {manual.submittedAt && (
                  <span>검토요청: {new Date(manual.submittedAt).toLocaleDateString('ko-KR')}</span>
                )}
              </div>
              {manual.rejectReason && manual.status === 'draft' && (
                <div className="mt-2 border border-red-500/25 bg-red-500/[0.06] p-2">
                  <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-red-600">반려 사유</p>
                  <p className="text-[11px] text-red-600">{manual.rejectReason}</p>
                </div>
              )}

              <div className="border-t border-[#e2e8f0] pt-4">
                <h3 className="mb-3 text-[13px] font-semibold text-[#333333]">명세서 내용</h3>
                <div className="space-y-3">
                  {renderContent()}
                </div>
              </div>
            </div>
          </Card>

          {/* Diff vs previous version */}
          <Card>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[13px] font-semibold text-[#333333]">이전 버전과 비교 (Diff)</h3>
              <Button size="sm" variant="outline" onClick={loadDiff} isLoading={diffLoading}>비교 실행</Button>
            </div>
            {diff && (
              <>
                <p className="mt-2 font-mono text-[10px] text-[#888888]">
                  기준 버전 v{diff.baseVersion} · <span className="text-emerald-600">+{diff.added}</span> / <span className="text-red-600">-{diff.removed}</span>
                </p>
                <pre className="mt-2 max-h-72 overflow-auto border border-[#e2e8f0] bg-[#f8fafc] p-3 font-mono text-[11px] leading-5">
                  {diff.lines.map((line, i) => (
                    <div key={i} className={line.type === 'added' ? 'bg-emerald-500/[0.06] text-emerald-600' : line.type === 'removed' ? 'bg-red-500/[0.06] text-red-600' : 'text-[#888888]'}>
                      {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '} {line.text}
                    </div>
                  ))}
                </pre>
              </>
            )}
          </Card>
        </div>

        {/* Right: Review Panel */}
        <div className="space-y-4">
          <Card>
            <h3 className="mb-4 text-[13px] font-semibold text-[#333333]">검토 패널</h3>

            <div className="mb-4">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#888888]">현재 상태</p>
              <span className={`inline-flex items-center border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] ${
                manual.status === 'published' ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-600' :
                manual.status === 'submitted' ? 'border-amber-500/30 bg-amber-500/[0.06] text-amber-600' :
                'border-[#d9dde3] bg-[#f7f7f7] text-[#6b6b6b]'
              }`}>
                {STATUS_LABELS[manual.status]?.label || manual.status}
              </span>
            </div>

            {manual.status === 'submitted' && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">검토 의견</label>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full border border-[#e2e8f0] bg-transparent p-2 text-[11px] text-[#333333] outline-none transition-colors placeholder:text-[#9c9c9c] focus:border-[#10b981]"
                    rows={3}
                    placeholder="검토 의견을 입력하세요 (선택사항)"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-[#7d7d7d]">반려 사유</label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full border border-[#e2e8f0] bg-transparent p-2 text-[11px] text-[#333333] outline-none transition-colors placeholder:text-[#9c9c9c] focus:border-[#10b981]"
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
                <div className="border border-emerald-500/30 bg-emerald-500/[0.05] p-3 text-center">
                  <p className="text-[13px] font-semibold text-emerald-600">승인 완료</p>
                </div>
                <div className="space-y-2 border border-[#e2e8f0] bg-[#fafafa] p-3 text-[11px]">
                  <p className="text-[#737373]">
                    <span className="text-[#929292]">승인자:</span>{' '}
                    <span className="text-[#4a4a4a]">{manual.approvedBy || manual.approver?.name || '-'}</span>
                  </p>
                  {manual.approvedAt && (
                    <p className="text-[#737373]">
                      <span className="text-[#929292]">승인일:</span>{' '}
                      <span className="text-[#4a4a4a]">{new Date(manual.approvedAt).toLocaleDateString('ko-KR')}</span>
                    </p>
                  )}
                  {manual.signature && (
                    <p className="text-[#737373]">
                      <span className="text-[#929292]">서명:</span>{' '}
                      <span className="font-semibold text-[#4a4a4a]">{manual.signature}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {manual.status === 'draft' && (
              <div className="border border-[#e2e8f0] bg-[#fafafa] p-3 text-center">
                <p className="text-[11px] text-[#7d7d7d]">아직 검토 요청되지 않음</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
