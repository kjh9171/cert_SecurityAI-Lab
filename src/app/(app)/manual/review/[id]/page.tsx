'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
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
  draft: { label: '작성중', color: 'bg-slate-600' },
  submitted: { label: '검토대기', color: 'bg-blue-500' },
  published: { label: '승인 완료', color: 'bg-green-500' },
  archived: { label: '보관', color: 'bg-gray-500' },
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
    return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;
  }

  if (!manual) {
    return (
      <div className="text-center py-12 max-w-5xl mx-auto">
        <p className="text-slate-400 mb-4">운영명세서를 찾을 수 없습니다.</p>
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
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                {section.sectionTitle}
              </p>
            )}
            <p className="text-sm text-slate-300 bg-slate-900/50 rounded-lg p-3 whitespace-pre-wrap">
              {section.content || '(내용 없음)'}
            </p>
          </div>
        ));
      }
      if (typeof parsed === 'object' && parsed !== null) {
        return Object.entries(parsed).map(([key, value]) => (
          <div key={key} className="mb-4">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
              {key.replace(/_/g, ' ')}
            </p>
            <p className="text-sm text-slate-300 bg-slate-900/50 rounded-lg p-3">
              {typeof value === 'string' ? value : JSON.stringify(value)}
            </p>
          </div>
        ));
      }
    } catch {
      // Plain text fallback
      return (
        <div className="text-sm text-slate-300 bg-slate-900/50 rounded-lg p-3 whitespace-pre-wrap">
          {manual.content || '(내용 없음)'}
        </div>
      );
    }
    return <p className="text-sm text-slate-500">내용이 비어있습니다.</p>;
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => router.push('/manual/review')}
            className="text-xs text-slate-400 hover:text-cyan-400 mb-2 flex items-center gap-1"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            목록으로
          </button>
          <h1 className="text-2xl font-bold text-brand-primary">운영명세서 검토</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Spec Content */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">{manual.title}</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {manual.domain && `${manual.domain} > `}{manual.area}
                  </p>
                </div>
                <Badge variant="neutral">v{manual.version}</Badge>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-400 border-t border-slate-800 pt-3">
                <span>작성자: {manual.user.name || manual.user.email}</span>
                <span>작성일: {new Date(manual.createdAt).toLocaleDateString('ko-KR')}</span>
                {manual.submittedAt && (
                  <span>검토요청: {new Date(manual.submittedAt).toLocaleDateString('ko-KR')}</span>
                )}
              </div>
              {manual.rejectReason && manual.status === 'draft' && (
                <div className="mt-2 p-2 bg-red-900/20 border border-red-800/50 rounded-lg">
                  <p className="text-[10px] font-bold text-red-400 uppercase mb-1">반려 사유</p>
                  <p className="text-xs text-red-300">{manual.rejectReason}</p>
                </div>
              )}

              <div className="border-t border-slate-800 pt-4">
                <h3 className="text-sm font-bold text-white mb-3">명세서 내용</h3>
                <div className="space-y-3">
                  {renderContent()}
                </div>
              </div>
            </div>
          </Card>

          {/* Diff vs previous version */}
          <Card>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white">이전 버전과 비교 (Diff)</h3>
              <Button size="sm" variant="outline" onClick={loadDiff} isLoading={diffLoading}>비교 실행</Button>
            </div>
            {diff && (
              <>
                <p className="text-[11px] text-slate-500 mt-2">
                  기준 버전 v{diff.baseVersion} · <span className="text-emerald-400">+{diff.added}</span> / <span className="text-red-400">-{diff.removed}</span>
                </p>
                <pre className="mt-2 max-h-72 overflow-auto text-[11px] leading-5 font-mono bg-slate-950 rounded-lg p-3 border border-slate-800">
                  {diff.lines.map((line, i) => (
                    <div key={i} className={line.type === 'added' ? 'text-emerald-300 bg-emerald-500/5' : line.type === 'removed' ? 'text-red-300 bg-red-500/5' : 'text-slate-500'}>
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
            <h3 className="text-sm font-bold text-white mb-4">검토 패널</h3>

            <div className="mb-4">
              <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">현재 상태</p>
              <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold ${
                manual.status === 'published' ? 'bg-green-900/50 text-green-400' :
                manual.status === 'submitted' ? 'bg-blue-900/50 text-blue-400' :
                'bg-slate-700 text-slate-300'
              }`}>
                {STATUS_LABELS[manual.status]?.label || manual.status}
              </span>
            </div>

            {manual.status === 'submitted' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">검토 의견</label>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-xs text-white"
                    rows={3}
                    placeholder="검토 의견을 입력하세요 (선택사항)"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">반려 사유</label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-xs text-white"
                    rows={2}
                    placeholder="반려 시 사유를 입력하세요 (필수)"
                  />
                </div>

                <div className="space-y-2">
                  <Button
                    variant="primary"
                    className="w-full !bg-emerald-600 hover:!bg-emerald-500"
                    isLoading={saving}
                    onClick={() => handleReview('published')}
                  >
                    승인
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full !border-red-700 !text-red-400 hover:!bg-red-900/30"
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
                <div className="p-3 bg-green-900/30 border border-green-700/50 rounded-lg text-center">
                  <p className="text-sm text-green-400 font-bold">✅ 승인 완료</p>
                </div>
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-3 space-y-2 text-xs">
                  <p className="text-slate-400">
                    <span className="text-slate-500">승인자:</span>{' '}
                    <span className="text-white">{manual.approvedBy || manual.approver?.name || '-'}</span>
                  </p>
                  {manual.approvedAt && (
                    <p className="text-slate-400">
                      <span className="text-slate-500">승인일:</span>{' '}
                      <span className="text-white">{new Date(manual.approvedAt).toLocaleDateString('ko-KR')}</span>
                    </p>
                  )}
                  {manual.signature && (
                    <p className="text-slate-400">
                      <span className="text-slate-500">서명:</span>{' '}
                      <span className="text-cyan-400 font-bold">{manual.signature}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {manual.status === 'draft' && (
              <div className="p-3 bg-slate-800/50 border border-slate-600 rounded-lg text-center">
                <p className="text-sm text-slate-400">아직 검토 요청되지 않음</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
