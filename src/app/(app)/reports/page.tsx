'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import Link from 'next/link';

interface Report {
  id: string;
  title: string;
  type: string;
  content: string;
  status: string;
  version: string;
  createdAt: string;
  asset: { name: string; type: string; address: string } | null;
}

const TYPE_LABELS: Record<string, string> = {
  summary: '요약',
  detailed: '상세',
  gap: '갭분석',
  compliance: '컴플라이언스',
};

export default function Reports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Report | null>(null);

  useEffect(() => { loadReports(); }, []);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  if (selected) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <button onClick={() => setSelected(null)} className="text-sm text-brand-accent hover:underline">
          ← 목록으로
        </button>
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Badge level={selected.status === 'published' ? 'low' : selected.status === 'archived' ? 'neutral' : 'medium'}>
              {selected.status === 'published' ? '게시됨' : selected.status === 'archived' ? '아카이브' : '임시'}
            </Badge>
            <span className="text-xs text-neutral-textSecondary">v{selected.version}</span>
          </div>
          <h1 className="text-2xl font-bold text-brand-primary mb-2">{selected.title}</h1>
          {selected.asset && (
            <p className="text-sm text-neutral-textSecondary mb-4">
              자산: {selected.asset.name} ({selected.asset.address})
            </p>
          )}
          <p className="text-xs text-neutral-textSecondary mb-6">
            {new Date(selected.createdAt).toLocaleDateString('ko-KR')}
          </p>
          <div className="whitespace-pre-wrap text-neutral-textLeading-relaxed">
            {selected.content}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">보고서</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">AI 분석 결과를 기반으로 한 보고서입니다.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-neutral-textSecondary">로딩 중...</div>
      ) : reports.length > 0 ? (
        <div className="space-y-3">
          {reports.map((r) => (
            <Card
              key={r.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelected(r)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Badge level={r.status === 'published' ? 'low' : 'medium'}>
                    {TYPE_LABELS[r.type] || r.type}
                  </Badge>
                  <div>
                    <h3 className="font-medium text-neutral-textPrimary">{r.title}</h3>
                    {r.asset && (
                      <p className="text-xs text-neutral-textSecondary">
                        {r.asset.name} • {r.asset.address}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-neutral-textSecondary">v{r.version}</span>
                  <span className="text-xs text-neutral-textSecondary">
                    {new Date(r.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">📄</div>
          <h3 className="text-lg font-medium text-neutral-textPrimary mb-2">보고서가 없습니다</h3>
          <p className="text-sm text-neutral-textSecondary mb-6">서버진단 후 AI 분석을 실행하면 보고서가 자동 생성됩니다.</p>
          <Link href="/scan">
            <Button variant="primary">서버진단 하러가기</Button>
          </Link>
        </Card>
      )}
    </div>
  );
}
