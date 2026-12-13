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
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof Error && err.name === 'AbortError') {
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
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Inquiries</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">문의사항 관리</h1>
        </div>
        <div className="border border-[#dc2626]/30 bg-[#dc2626]/[0.04] p-8 text-center">
          <svg className="mx-auto mb-4 h-6 w-6 text-[#dc2626]/80" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.14em] text-[#dc2626]">데이터 로딩 실패</p>
          <p className="mb-4 break-keep text-[12px] text-[#737373]">{loadError}</p>
          <button onClick={() => { setLoadError(null); loadInquiries(); }} className="border border-[#d1d5db] bg-transparent px-4 py-2 text-[12px] font-medium text-[#3a3a3a] transition-colors hover:border-[#10b981] hover:text-[#10b981]">다시 시도</button>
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

  if (loading) return <div className="flex h-64 items-center justify-center"><p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Inquiries</p>
        <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">문의사항 관리</h1>
      </div>
      <Card>
        <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">전체 문의사항 ({inquiries.length}건)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-[12px]">
            <thead className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
              <tr>
                <th className="px-3 py-2.5 font-normal">제목</th><th className="px-3 py-2.5 font-normal">작성자</th><th className="px-3 py-2.5 font-normal">상태</th>
                <th className="px-3 py-2.5 font-normal">답변</th><th className="px-3 py-2.5 font-normal">생성일</th><th className="px-3 py-2.5 font-normal">관리</th>
              </tr>
            </thead>
            <tbody>
              {inquiries.map((inquiry) => (
                <tr key={inquiry.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                  <td className="max-w-[200px] truncate px-3 py-2.5 font-medium text-[#1a1a1a]">{inquiry.title}</td>
                  <td className="px-3 py-2.5 text-[#737373]">{inquiry.user?.name || inquiry.user?.email || '-'}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant={inquiry.status === 'ANSWERED' ? 'low' : inquiry.status === 'PENDING' ? 'medium' : 'neutral'}>
                      {inquiry.status === 'ANSWERED' ? '답변완료' : inquiry.status === 'PENDING' ? '대기' : '종료'}
                    </Badge>
                  </td>
                  <td className="max-w-[200px] truncate px-3 py-2.5 text-[#737373]">{inquiry.answer || '-'}</td>
                  <td className="px-3 py-2.5 text-[#737373]">{new Date(inquiry.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      {editingInquiry === inquiry.id ? (
                        <>
                          <Button variant="primary" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleAnswerInquiry(inquiry.id)}>저장</Button>
                          <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={() => { setEditingInquiry(null); setInquiryAnswer(''); }}>취소</Button>
                        </>
                      ) : (
                        <>
                          <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]"
                            onClick={() => { setEditingInquiry(inquiry.id); setInquiryAnswer(inquiry.answer || ''); }}>답변</Button>
                          <Button variant="danger" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleDeleteInquiry(inquiry.id)}>삭제</Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {inquiries.length === 0 && <div className="py-8 text-center text-[12px] text-[#888888]">문의사항이 없습니다.</div>}
        </div>
      </Card>
      {editingInquiry && (
        <Card>
          <h3 className="mb-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">답변 작성</h3>
          <textarea value={inquiryAnswer} onChange={(e) => setInquiryAnswer(e.target.value)}
            className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none" rows={4} placeholder="답변을 입력하세요" />
        </Card>
      )}
    </div>
  );
}
