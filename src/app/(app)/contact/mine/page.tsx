'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Badge } from '@/app/(app)/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import Link from '@/lib/router-link';

interface Inquiry {
  id: string;
  title: string;
  content: string;
  status: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
}

const STATUS_CONFIG: Record<string, { label: string; level: 'critical' | 'high' | 'medium' | 'low' | 'neutral' }> = {
  PENDING: { label: '대기중', level: 'low' },
  ANSWERED: { label: '답변완료', level: 'medium' },
  CLOSED: { label: '종료', level: 'neutral' },
};

export default function ContactMinePage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Inquiry | null>(null);

  useEffect(() => {
    fetch('/api/inquiries')
      .then((r) => r.json())
      .then((d) => setInquiries(d.inquiries || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (selected) {
    const statusInfo = STATUS_CONFIG[selected.status] || STATUS_CONFIG.PENDING;
    return (
      <div className="max-w-3xl space-y-6 break-keep">
        <button
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373] transition-colors hover:text-[#03c75a]"
        >
          ← 목록으로
        </button>
        <Card className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-lg font-semibold tracking-tight text-[#1a1a1a]">{selected.title}</h2>
            <Badge variant={statusInfo.level}>{statusInfo.label}</Badge>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#888888]">
            {new Date(selected.createdAt).toLocaleString('ko-KR')}
          </p>
          <div className="border border-[#e5e7eb] bg-[#fafafa] p-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#555555]">{selected.content}</p>
          </div>
          {selected.answer && (
            <div className="border-t border-[#e5e7eb] pt-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge variant="medium">관리자 답변</Badge>
                {selected.answeredAt && (
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#888888]">
                    {new Date(selected.answeredAt).toLocaleString('ko-KR')}
                  </span>
                )}
              </div>
              <div className="border-l border-[#c0c0c0] bg-[#fafafa] p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#555555]">{selected.answer}</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 break-keep">
      <PageHeader
        eyebrow="CONTACT"
        title="내 문의 내역"
        description="접수한 문의의 처리 상태와 답변을 확인합니다."
        items={[{ label: '문의' }, { label: '내 문의 내역' }]}
        actions={
          <Link
            href="/contact"
            className="inline-flex items-center gap-1 border border-[#d1d5db] px-4 py-2 text-[13px] text-[#3a3a3a] transition-colors hover:border-[#03c75a] hover:text-[#03c75a]"
          >
            새 문의하기 →
          </Link>
        }
      />

      {loading ? (
        <div className="flex h-32 items-center justify-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p>
        </div>
      ) : inquiries.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="mb-1 text-sm font-medium text-[#1a1a1a]">문의 내역이 없습니다</p>
          <p className="mb-5 text-[13px] text-[#7d7d7d]">문의사항이 있으시면 언제든 남겨주세요.</p>
          <Link
            href="/contact"
            className="inline-block border border-[#03c75a] bg-[#03c75a] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-transparent hover:text-[#03c75a]"
          >
            문의하기
          </Link>
        </Card>
      ) : (
        <div className="divide-y divide-[#e5e7eb] border border-[#e5e7eb]">
          {inquiries.map((inquiry) => {
            const statusInfo = STATUS_CONFIG[inquiry.status] || STATUS_CONFIG.PENDING;
            return (
              <div
                key={inquiry.id}
                onClick={() => setSelected(inquiry)}
                className="cursor-pointer p-5 transition-colors hover:bg-[#fafafa]"
              >
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-medium text-[#1a1a1a]">{inquiry.title}</h3>
                  <Badge variant={statusInfo.level}>{statusInfo.label}</Badge>
                </div>
                <p className="mb-2 line-clamp-2 text-[13px] leading-relaxed text-[#6b6b6b]">{inquiry.content}</p>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#888888]">
                    {new Date(inquiry.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                  {inquiry.answer && (
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#666666]">답변 완료</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
