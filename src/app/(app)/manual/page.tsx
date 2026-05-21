'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface Manual {
  id: string;
  title: string;
  content: string;
  version: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function OperationManual() {
  const [manuals, setManuals] = useState<Manual[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [version, setVersion] = useState('1.0');
  const [status, setStatus] = useState('draft');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadManuals();
  }, []);

  const loadManuals = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/manual');
      if (res.ok) {
        const data = await res.json();
        setManuals(data.manuals);
      }
    } catch {
      // silently fail
    }
    setLoading(false);
  };

  const handleNew = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setVersion('1.0');
    setStatus('draft');
  };

  const handleEdit = (manual: Manual) => {
    setEditingId(manual.id);
    setTitle(manual.title);
    setContent(manual.content);
    setVersion(manual.version);
    setStatus(manual.status);
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          title,
          content,
          version,
          status,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        loadManuals();
      }
    } catch {
      // silently fail
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/manual?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadManuals();
      }
    } catch {
      // silently fail
    }
  };

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'published':
        return <Badge level="low">게시됨</Badge>;
      case 'archived':
        return <Badge level="neutral">아카이브</Badge>;
      default:
        return <Badge level="medium">임시저장</Badge>;
    }
  };

  if (editingId !== null || editingId === undefined) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex justify-between items-center border-b pb-4 border-gray-200">
          <h1 className="text-2xl font-bold text-brand-primary">
            {editingId ? '운영명세서 수정' : '새 운영명세서 작성'}
          </h1>
          <Button variant="outline" onClick={() => setEditingId(null)}>
            목록으로
          </Button>
        </div>

        <Card>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-textSecondary mb-1">
                제목
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                placeholder="운영명세서 제목을 입력하세요"
              />
            </div>

            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-neutral-textSecondary mb-1">
                  버전
                </label>
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  placeholder="1.0"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-neutral-textSecondary mb-1">
                  상태
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                >
                  <option value="draft">임시저장</option>
                  <option value="published">게시</option>
                  <option value="archived">아카이브</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-textSecondary mb-1">
                내용
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent font-mono"
                rows={20}
                placeholder={`운영명세서 내용을 입력하세요.\n\n예시:\n# 보안 운영 명세서\n\n## 1. 접근 통제\n- 모든 시스템은 2FA 적용\n- 분기별 권한 검토\n\n## 2. 로그 관리\n- 모든 접근 로그 1년 이상 보관\n- 이상 징후 모니터링`}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditingId(null)}>
                취소
              </Button>
              <Button variant="primary" isLoading={saving} onClick={handleSave}>
                저장
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">운영명세서</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">
            보안 정책, 운영 절차, 조치 계획 등을 문서화하세요.
          </p>
        </div>
        <Button variant="primary" onClick={handleNew}>
          + 새 명세서 작성
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-neutral-textSecondary">로딩 중...</div>
      ) : manuals.length > 0 ? (
        <div className="space-y-3">
          {manuals.map((m) => (
            <Card key={m.id} className="hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-lg text-neutral-textPrimary">{m.title}</h3>
                    {getStatusBadge(m.status)}
                  </div>
                  <p className="text-sm text-neutral-textSecondary line-clamp-2">
                    {m.content.substring(0, 150)}...
                  </p>
                  <div className="flex gap-4 mt-2 text-xs text-neutral-textSecondary">
                    <span>v{m.version}</span>
                    <span>수정: {new Date(m.updatedAt).toLocaleDateString('ko-KR')}</span>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0 ml-4">
                  <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={() => handleEdit(m)}>
                    수정
                  </Button>
                  <Button variant="outline" className="text-xs py-1.5 h-auto text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(m.id)}>
                    삭제
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">📄</div>
          <h3 className="text-lg font-medium text-neutral-textPrimary mb-2">
            아직 운영명세서가 없습니다
          </h3>
          <p className="text-sm text-neutral-textSecondary mb-6">
            보안 정책, 운영 절차, 조치 계획 등을 문서화하여 ISMS-P 인증에 대비하세요.
          </p>
          <Button variant="primary" onClick={handleNew}>
            첫 운영명세서 작성하기
          </Button>
        </Card>
      )}
    </div>
  );
}
