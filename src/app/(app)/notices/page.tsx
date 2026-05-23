'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Badge } from '@/app/(app)/ui/Badge';
import VideoViewer from '@/components/VideoViewer';

interface Notice {
  id: string;
  title: string;
  content: string;
  type: string;
  videoUrl?: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  GENERAL: '일반',
  UPDATE: '업데이트',
  SECURITY: '보안',
  MAINTENANCE: '점검',
  VIDEO: '영상',
};

export default function Notices() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Notice | null>(null);

  useEffect(() => {
    fetch('/api/notices')
      .then((r) => r.json())
      .then((d) => setNotices(d.notices || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (selected) {
    const isVideo = selected.type === 'VIDEO';
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <button onClick={() => setSelected(null)} className="text-sm text-brand-accent hover:underline">
          ← 목록으로
        </button>
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Badge level={isVideo ? 'medium' : selected.type === 'SECURITY' ? 'critical' : selected.type === 'UPDATE' ? 'medium' : 'neutral'}>
              {TYPE_LABELS[selected.type] || '일반'}
            </Badge>
            {selected.pinned && <Badge level="high">📌 고정</Badge>}
          </div>
          <h1 className="text-2xl font-bold text-brand-primary mb-2">{selected.title}</h1>
          <p className="text-xs text-neutral-textSecondary mb-6">
            {new Date(selected.createdAt).toLocaleDateString('ko-KR')}
          </p>
          {isVideo && selected.videoUrl ? (
            <div className="max-w-2xl mx-auto">
              <VideoViewer videoUrl={selected.videoUrl} />
              <div className="mt-4 prose prose-sm max-w-none text-neutral-textPrimary whitespace-pre-wrap">
                {selected.content}
              </div>
            </div>
          ) : (
            <div className="prose prose-sm max-w-none text-neutral-textPrimary whitespace-pre-wrap">
              {selected.content}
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
          <h1 className="text-2xl font-bold text-brand-primary">공지사항</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">서비스 공지 및 업데이트, 보안교육 영상을 확인하세요.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-neutral-textSecondary">로딩 중...</div>
      ) : notices.length > 0 ? (
        <div className="space-y-3">
          {notices.map((n) => (
            <Card
              key={n.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelected(n)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {n.pinned && <span className="text-red-500">📌</span>}
                  <Badge level={n.type === 'VIDEO' ? 'medium' : n.type === 'SECURITY' ? 'critical' : n.type === 'UPDATE' ? 'medium' : 'neutral'}>
                    {n.type === 'VIDEO' ? '🎬 ' : ''}{TYPE_LABELS[n.type] || '일반'}
                  </Badge>
                  <h3 className="font-medium text-neutral-textPrimary">{n.title}</h3>
                </div>
                <span className="text-xs text-neutral-textSecondary">
                  {new Date(n.createdAt).toLocaleDateString('ko-KR')}
                </span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">📢</div>
          <h3 className="text-lg font-medium text-neutral-textPrimary mb-2">공지사항이 없습니다</h3>
          <p className="text-sm text-neutral-textSecondary">새로운 공지가 올라오면 이곳에 표시됩니다.</p>
        </Card>
      )}
    </div>
  );
}
