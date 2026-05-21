'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface Inquiry {
  id: string;
  title: string;
  content: string;
  status: string;
  answer: string | null;
  createdAt: string;
  updatedAt: string;
  user?: { name: string | null; email: string | null };
}

export default function Inquiries() {
  const { data: session } = useSession();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Inquiry | null>(null);

  useEffect(() => {
    if (session?.user) {
      setName(session.user.name || '');
      setEmail(session.user.email || '');
    }
    loadInquiries();
  }, [session]);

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
    if (!name.trim() || !email.trim() || !title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, title, content }),
      });
      if (res.ok) {
        setTitle('');
        setContent('');
        setShowForm(false);
        loadInquiries();
      }
    } catch { /* ignore */ }
    setSaving(false);
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'ANSWERED': return <Badge level="low">답변완료</Badge>;
      case 'CLOSED': return <Badge level="neutral">종료</Badge>;
      default: return <Badge level="medium">대기중</Badge>;
    }
  };

  if (selected) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <button onClick={() => setSelected(null)} className="text-sm text-brand-accent hover:underline">
          ← 목록으로
        </button>
        <Card>
          <div className="flex items-center gap-2 mb-4">
            {statusBadge(selected.status)}
          </div>
          <h1 className="text-2xl font-bold text-brand-primary mb-2">{selected.title}</h1>
          <p className="text-xs text-neutral-textSecondary mb-4">
            {new Date(selected.createdAt).toLocaleDateString('ko-KR')}
          </p>
          <div className="whitespace-pre-wrap text-neutral-textPrimary mb-6">{selected.content}</div>
          {selected.answer && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm font-bold text-blue-800 mb-2">답변</p>
              <div className="whitespace-pre-wrap text-sm text-blue-700">{selected.answer}</div>
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">문의사항</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">궁금한 점을 문의하세요. 관리자 답변 및 Telegram 알림이 발송됩니다.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)}>+ 문의하기</Button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-neutral-textSecondary">로딩 중...</div>
      ) : inquiries.length > 0 ? (
        <div className="space-y-3">
          {inquiries.map((inq) => (
            <Card
              key={inq.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelected(inq)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {statusBadge(inq.status)}
                  <h3 className="font-medium text-neutral-textPrimary">{inq.title}</h3>
                </div>
                <span className="text-xs text-neutral-textSecondary">
                  {new Date(inq.createdAt).toLocaleDateString('ko-KR')}
                </span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">💬</div>
          <h3 className="text-lg font-medium text-neutral-textPrimary mb-2">문의 내역이 없습니다</h3>
          <p className="text-sm text-neutral-textSecondary mb-6">궁금한 점을 물어보세요.</p>
          <Button variant="primary" onClick={() => setShowForm(true)}>첫 문의하기</Button>
        </Card>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-brand-primary">문의하기</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-neutral-textSecondary mb-1">이름</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent" placeholder="홍길동" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-textSecondary mb-1">이메일</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent" placeholder="example@company.com" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-textSecondary mb-1">제목</label>
                <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent" placeholder="문의 제목" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-textSecondary mb-1">내용</label>
                <textarea value={content} onChange={(e) => setContent(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent" rows={5} placeholder="문의 내용을 자세히 작성해주세요." required />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowForm(false)}>취소</Button>
              <Button variant="primary" className="flex-1" isLoading={saving} onClick={handleSubmit}>제출</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
