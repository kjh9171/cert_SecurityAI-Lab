'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

interface Inquiry {
  id: string;
  title: string;
  content: string;
  status: string;
  answer: string | null;
  createdAt: string;
  updatedAt: string;
  user?: { name: string | null; email: string | null };
  guestName?: string | null;
  guestEmail?: string | null;
}

const STATUS_CONFIG: Record<string, { label: string; level: 'critical' | 'high' | 'medium' | 'low' | 'neutral' }> = {
  PENDING: { label: '대기중', level: 'low' },
  ANSWERED: { label: '답변완료', level: 'medium' },
  CLOSED: { label: '종료', level: 'neutral' },
};

const inputClass =
  'w-full border border-white/[0.12] bg-transparent px-4 py-2.5 text-sm text-[#ededef] placeholder:text-white/20 transition-colors focus:border-white focus:outline-none';

export default function InquiryPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Inquiry | null>(null);

  useEffect(() => {
    loadInquiries();
  }, []);

  const loadInquiries = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/inquiries');
      if (res.ok) {
        const data = await res.json();
        setInquiries(data.inquiries || []);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content }),
      });
      const data = await res.json();
      if (res.ok) {
        setTitle('');
        setContent('');
        setShowForm(false);
        toast.success('문의가 정상적으로 접수되었습니다.');
        loadInquiries();
      } else {
        toast.error(data.message || '문의 제출에 실패했습니다.');
      }
    } catch {
      toast.error('서버 오류가 발생했습니다.');
    }
    setSaving(false);
  };

  if (selected) {
    const statusInfo = STATUS_CONFIG[selected.status] || STATUS_CONFIG.PENDING;
    return (
      <div className="mx-auto max-w-4xl space-y-6 break-keep">
        <button
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40 transition-colors hover:text-white"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          목록으로
        </button>
        <div className="border border-white/[0.08] bg-[#111114] p-6 lg:p-8">
          <div className="mb-2 flex items-start justify-between gap-4">
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#ededef]">{selected.title}</h1>
            <Badge variant={statusInfo.level}>{statusInfo.label}</Badge>
          </div>
          <p className="mb-6 font-mono text-[10px] uppercase tracking-[0.12em] text-white/30">
            {new Date(selected.createdAt).toLocaleDateString('ko-KR', {
              year: 'numeric', month: 'long', day: 'numeric',
            })}
          </p>
          <div className="mb-6 border border-white/[0.08] bg-white/[0.02] p-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/60">{selected.content}</p>
          </div>
          {selected.answer && (
            <div className="border-t border-white/[0.08] pt-6">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge variant="medium">관리자 답변</Badge>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/30">
                  {selected.updatedAt !== selected.createdAt
                    ? new Date(selected.updatedAt).toLocaleDateString('ko-KR')
                    : ''}
                </span>
              </div>
              <div className="border-l border-white/30 bg-white/[0.02] p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/60">{selected.answer}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 break-keep">
      <PageHeader
        eyebrow="SUPPORT"
        title="문의사항"
        description="궁금한 점을 문의하세요."
        items={[{ label: '지원' }, { label: '문의사항' }]}
        actions={
          <Button variant="primary" onClick={() => setShowForm(true)} className="text-sm">
            + 문의하기
          </Button>
        }
      />

      {loading ? (
        <div className="py-16 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">로딩 중...</div>
      ) : inquiries.length > 0 ? (
        <div className="divide-y divide-white/[0.08] border border-white/[0.08]">
          {inquiries.map((inq) => {
            const statusInfo = STATUS_CONFIG[inq.status] || STATUS_CONFIG.PENDING;
            return (
              <div
                key={inq.id}
                onClick={() => setSelected(inq)}
                className="cursor-pointer p-5 transition-colors hover:bg-white/[0.02]"
              >
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-medium text-[#ededef]">{inq.title}</h3>
                  <Badge variant={statusInfo.level}>{statusInfo.label}</Badge>
                </div>
                <p className="mb-2 line-clamp-2 text-[13px] leading-relaxed text-white/45">{inq.content}</p>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/30">
                    {new Date(inq.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                  {inq.answer && (
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">답변 완료</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="border border-white/[0.08] bg-[#111114] py-16 text-center">
          <MessageSquare className="mx-auto mb-4 h-8 w-8 text-white/20" strokeWidth={1.4} />
          <h3 className="mb-2 text-lg font-semibold tracking-tight text-[#ededef]">문의 내역이 없습니다</h3>
          <p className="mb-6 text-sm text-white/35">궁금한 점을 물어보세요.</p>
          <Button variant="primary" onClick={() => setShowForm(true)}>첫 문의하기</Button>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md border border-white/[0.12] bg-[#111114] p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#ededef]">문의 작성</h3>
              <button
                onClick={() => setShowForm(false)}
                aria-label="닫기"
                className="flex h-7 w-7 items-center justify-center text-white/40 transition-colors hover:text-white"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-3.5">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-white/35">제목</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                  placeholder="문의 제목"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-white/35">내용</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className={`${inputClass} resize-none`}
                  rows={5}
                  placeholder="문의 내용을 자세히 작성해주세요."
                  required
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" className="h-11 flex-1" onClick={() => setShowForm(false)}>취소</Button>
              <Button variant="primary" className="h-11 flex-1" isLoading={saving} onClick={handleSubmit}>제출</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
