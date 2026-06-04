'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';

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
      <div className="max-w-3xl space-y-6">
        <button
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-1 text-cyan-400 text-sm hover:text-cyan-300 transition-colors"
        >
          ← 목록으로
        </button>
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">{selected.title}</h2>
            <Badge variant={statusInfo.level}>{statusInfo.label}</Badge>
          </div>
          <p className="text-xs text-slate-500">
            {new Date(selected.createdAt).toLocaleString('ko-KR')}
          </p>
          <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
            <p className="text-sm text-slate-300 whitespace-pre-wrap">{selected.content}</p>
          </div>
          {selected.answer && (
            <div className="border-t border-slate-700 pt-4">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="medium">관리자 답변</Badge>
                {selected.answeredAt && (
                  <span className="text-xs text-slate-500">
                    {new Date(selected.answeredAt).toLocaleString('ko-KR')}
                  </span>
                )}
              </div>
              <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-lg p-4">
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{selected.answer}</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">내 문의 내역</h1>
        <Link
          href="/contact"
          className="text-sm text-cyan-400 hover:text-cyan-300 font-medium transition-colors"
        >
          새 문의하기 →
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <p className="text-slate-400">로딩 중...</p>
        </div>
      ) : inquiries.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">📭</div>
          <p className="text-white font-semibold mb-1">문의 내역이 없습니다</p>
          <p className="text-slate-500 text-sm mb-4">문의사항이 있으시면 언제든 남겨주세요.</p>
          <Link
            href="/contact"
            className="inline-block px-4 py-2 bg-cyan-500 text-white text-sm font-bold rounded-lg hover:bg-cyan-600 transition-colors"
          >
            문의하기
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {inquiries.map((inquiry) => {
            const statusInfo = STATUS_CONFIG[inquiry.status] || STATUS_CONFIG.PENDING;
            return (
              <div
                key={inquiry.id}
                onClick={() => setSelected(inquiry)}
                className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-5 cursor-pointer hover:border-[rgba(0,212,255,0.3)] hover:shadow-[0_0_20px_rgba(0,212,255,0.08)] transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-white font-semibold text-sm">{inquiry.title}</h3>
                  <Badge variant={statusInfo.level}>{statusInfo.label}</Badge>
                </div>
                <p className="text-slate-400 text-xs line-clamp-2 mb-2">{inquiry.content}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-600">
                    {new Date(inquiry.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                  {inquiry.answer && (
                    <span className="text-xs text-cyan-400">답변 완료</span>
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
