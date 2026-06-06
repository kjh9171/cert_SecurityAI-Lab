'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface InquiryRecord {
  id: string; title: string; content: string; status: string; answer: string | null;
  createdAt: string; user: { name: string | null; email: string | null };
}

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingInquiry, setEditingInquiry] = useState<string | null>(null);
  const [inquiryAnswer, setInquiryAnswer] = useState('');

  useEffect(() => { loadInquiries(); }, []);

  const loadInquiries = async () => {
    setLoading(true);
    try { const res = await fetch('/api/admin?tab=inquiries'); if (res.ok) { const d = await res.json(); setInquiries(d.inquiries || []); } } catch (err) {
      console.error('Failed to load inquiries:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerInquiry = async (inquiryId: string) => {
    if (!inquiryAnswer.trim()) return;
    try {
      const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateInquiry', id: inquiryId, answer: inquiryAnswer, status: 'ANSWERED' }) });
      if (res.ok) { setEditingInquiry(null); setInquiryAnswer(''); loadInquiries(); }
    } catch {}
  };

  const handleDeleteInquiry = async (inquiryId: string) => {
    if (!confirm('정말 이 문의사항을 삭제하시겠습니까?')) return;
    try { const res = await fetch(`/api/admin?inquiryId=${inquiryId}`, { method: 'DELETE' }); if (res.ok) loadInquiries(); } catch {}
  };

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cyan-400">문의사항 관리</h1>
      <Card>
        <h3 className="text-sm font-bold mb-4 text-slate-300">전체 문의사항 ({inquiries.length}건)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="px-3 py-2">제목</th><th className="px-3 py-2">작성자</th><th className="px-3 py-2">상태</th>
                <th className="px-3 py-2">답변</th><th className="px-3 py-2">생성일</th><th className="px-3 py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {inquiries.map((inquiry) => (
                <tr key={inquiry.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  <td className="px-3 py-2 font-medium text-white max-w-[200px] truncate">{inquiry.title}</td>
                  <td className="px-3 py-2 text-slate-400">{inquiry.user?.name || inquiry.user?.email || '-'}</td>
                  <td className="px-3 py-2">
                    <Badge variant={inquiry.status === 'ANSWERED' ? 'low' : inquiry.status === 'PENDING' ? 'medium' : 'neutral'}>
                      {inquiry.status === 'ANSWERED' ? '답변완료' : inquiry.status === 'PENDING' ? '대기' : '종료'}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-slate-400 max-w-[200px] truncate">{inquiry.answer || '-'}</td>
                  <td className="px-3 py-2 text-slate-400">{new Date(inquiry.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      {editingInquiry === inquiry.id ? (
                        <>
                          <Button variant="primary" className="text-[10px] py-0.5 h-auto px-1" onClick={() => handleAnswerInquiry(inquiry.id)}>저장</Button>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1" onClick={() => { setEditingInquiry(null); setInquiryAnswer(''); }}>취소</Button>
                        </>
                      ) : (
                        <>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1"
                            onClick={() => { setEditingInquiry(inquiry.id); setInquiryAnswer(inquiry.answer || ''); }}>답변</Button>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700" onClick={() => handleDeleteInquiry(inquiry.id)}>삭제</Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {inquiries.length === 0 && <div className="text-center py-8 text-slate-500">문의사항이 없습니다.</div>}
        </div>
      </Card>
      {editingInquiry && (
        <Card>
          <h3 className="text-sm font-bold mb-3 text-slate-300">답변 작성</h3>
          <textarea value={inquiryAnswer} onChange={(e) => setInquiryAnswer(e.target.value)}
            className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white" rows={4} placeholder="답변을 입력하세요" />
        </Card>
      )}
    </div>
  );
}
