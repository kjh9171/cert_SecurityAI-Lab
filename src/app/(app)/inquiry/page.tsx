'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';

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

export default function InquiryPage() {
  const { data: session } = useSession();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [successMessage, setSuccessMessage] = useState('');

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
        setSuccessMessage('문의가 정상적으로 접수되었습니다.');
        setTimeout(() => setSuccessMessage(''), 5000);
        loadInquiries();
      } else {
        alert(data.message || '문의 제출에 실패했습니다.');
      }
    } catch {
      alert('서버 오류가 발생했습니다.');
    }
    setSaving(false);
  };

  if (selected) {
    const statusInfo = STATUS_CONFIG[selected.status] || STATUS_CONFIG.PENDING;
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <button
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-1 text-cyan-400 text-sm hover:text-cyan-300 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          목록으로
        </button>
        <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-6 lg:p-8">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-bold text-white">{selected.title}</h1>
            <Badge variant={statusInfo.level}>{statusInfo.label}</Badge>
          </div>
          <p className="text-xs text-slate-500 mb-6">
            {new Date(selected.createdAt).toLocaleDateString('ko-KR', {
              year: 'numeric', month: 'long', day: 'numeric',
            })}
          </p>
          <div className="bg-[#0A0E1A] border border-[rgba(0,212,255,0.08)] rounded-lg p-4 mb-6">
            <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{selected.content}</p>
          </div>
          {selected.answer && (
            <div className="border-t border-[rgba(255,255,255,0.05)] pt-6">
              <div className="flex items-center gap-2 mb-3">
                <Badge variant="medium">관리자 답변</Badge>
                <span className="text-xs text-slate-500">
                  {selected.updatedAt !== selected.createdAt
                    ? new Date(selected.updatedAt).toLocaleDateString('ko-KR')
                    : ''}
                </span>
              </div>
              <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-lg p-4">
                <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{selected.answer}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">문의사항</h1>
          <p className="text-slate-400 text-sm mt-1">궁금한 점을 문의하세요.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)} className="text-sm">
          + 문의하기
        </Button>
      </div>

      {successMessage && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-emerald-400 text-sm flex items-center justify-between">
          <span>{successMessage}</span>
          <button onClick={() => setSuccessMessage('')} className="underline text-emerald-300 hover:text-emerald-200 ml-2 shrink-0">
            닫기
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-16 text-slate-500">로딩 중...</div>
      ) : inquiries.length > 0 ? (
        <div className="space-y-3">
          {inquiries.map((inq) => {
            const statusInfo = STATUS_CONFIG[inq.status] || STATUS_CONFIG.PENDING;
            return (
              <div
                key={inq.id}
                onClick={() => setSelected(inq)}
                className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-5 cursor-pointer hover:border-[rgba(0,212,255,0.3)] hover:shadow-[0_0_20px_rgba(0,212,255,0.08)] transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-white font-semibold text-sm">{inq.title}</h3>
                  <Badge variant={statusInfo.level}>{statusInfo.label}</Badge>
                </div>
                <p className="text-slate-400 text-xs line-clamp-2 mb-2">{inq.content}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    {new Date(inq.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                  {inq.answer && (
                    <span className="text-xs text-cyan-400">답변 완료</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl py-16 text-center">
          <div className="text-4xl mb-4">💬</div>
          <h3 className="text-lg font-semibold text-white mb-2">문의 내역이 없습니다</h3>
          <p className="text-sm text-slate-400 mb-6">궁금한 점을 물어보세요.</p>
          <Button variant="primary" onClick={() => setShowForm(true)}>첫 문의하기</Button>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-white">문의 작성</h3>
              <button
                onClick={() => setShowForm(false)}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">제목</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-12 bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-lg px-4 text-sm text-white placeholder:text-slate-600 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all"
                  placeholder="문의 제목"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">내용</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-lg px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all resize-none"
                  rows={5}
                  placeholder="문의 내용을 자세히 작성해주세요."
                  required
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1 h-12" onClick={() => setShowForm(false)}>취소</Button>
              <Button variant="primary" className="flex-1 h-12" isLoading={saving} onClick={handleSubmit}>제출</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
