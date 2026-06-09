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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editingInquiry, setEditingInquiry] = useState<string | null>(null);
  const [inquiryAnswer, setInquiryAnswer] = useState('');

  useEffect(() => { loadInquiries(); }, []);

  const loadInquiries = async () => {
    setLoading(true);
    setLoadError(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('/api/admin?tab=inquiries', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const d = await res.json();
        setInquiries(d.inquiries || []);
      } else {
        setLoadError(`API 오류 (${res.status}): 데이터를 불러올 수 없습니다.`);
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        setLoadError('요청 시간이 초과되었습니다. 서버 상태를 확인해주세요.');
      } else {
        setLoadError('서버 연결에 실패했습니다.');
        console.error('Failed to load inquiries:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-cyan-400">문의사항 관리</h1>
        <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-red-500/10 mx-auto flex items-center justify-center mb-4">
            <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <p className="text-red-400 font-semibold mb-2">데이터 로딩 실패</p>
          <p className="text-sm text-slate-400 mb-4">{loadError}</p>
          <button onClick={() => { setLoadError(null); loadInquiries(); }} className="px-4 py-2 bg-cyan-500 text-white rounded-lg text-sm font-bold hover:bg-cyan-600 transition">다시 시도</button>
        </div>
      </div>
    );
  }

  const handleAnswerInquiry = async (inquiryId: string) => {
    if (!inquiryAnswer.trim()) return;
    try {
      const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateInquiry', id: inquiryId, answer: inquiryAnswer, status: 'ANSWERED' }) });
      if (res.ok) { setEditingInquiry(null); setInquiryAnswer(''); loadInquiries(); }
    } catch (error) { console.error("[SilentError]", error); }
  };

  const handleDeleteInquiry = async (inquiryId: string) => {
    if (!confirm('정말 이 문의사항을 삭제하시겠습니까?')) return;
    try { const res = await fetch(`/api/admin?inquiryId=${inquiryId}`, { method: 'DELETE' }); if (res.ok) loadInquiries(); } catch (error) { console.error("[SilentError]", error); }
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
