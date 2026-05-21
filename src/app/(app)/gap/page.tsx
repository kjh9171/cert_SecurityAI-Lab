'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';

interface ComplianceItem {
  id: string;
  code: string;
  category: string;
  title: string;
  description: string;
  requirement: string;
  order: number;
  gap: {
    id: string;
    status: string;
    evidence: string | null;
    notes: string | null;
  } | null;
}

interface Summary {
  total: number;
  assessed: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  notAssessed: number;
  complianceRate: number;
}

const CATEGORY_NAMES: Record<string, string> = {
  HO: '관리체계 수립',
  PH: '보호대책',
  PI: '개인정보 보호',
};

export default function GapAnalysis() {
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ status: 'compliant', evidence: '', notes: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [itemsRes, summaryRes] = await Promise.all([
        fetch('/api/gap'),
        fetch('/api/gap/summary'),
      ]);
      if (itemsRes.ok) {
        const data = await itemsRes.json();
        setItems(data.items);
      }
      if (summaryRes.ok) {
        const data = await summaryRes.json();
        setSummary(data);
      }
    } catch {
      // silently fail
    }
    setLoading(false);
  };

  const handleEdit = (item: ComplianceItem) => {
    setEditingId(item.id);
    setEditForm({
      status: item.gap?.status || 'compliant',
      evidence: item.gap?.evidence || '',
      notes: item.gap?.notes || '',
    });
  };

  const handleSave = async (itemId: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/gap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complianceItemId: itemId,
          status: editForm.status,
          evidence: editForm.evidence || null,
          notes: editForm.notes || null,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        loadData();
      }
    } catch {
      // silently fail
    }
    setSaving(false);
  };

  const filteredItems = activeCategory === 'all'
    ? items
    : items.filter((i) => i.category === activeCategory);

  const categories = ['all', 'HO', 'PH', 'PI'];

  const getStatusBadge = (status: string | null) => {
    if (!status) return <Badge level="neutral">미평가</Badge>;
    switch (status) {
      case 'compliant':
        return <Badge level="low">충족</Badge>;
      case 'partial':
        return <Badge level="medium">부분충족</Badge>;
      case 'non_compliant':
        return <Badge level="critical">미충족</Badge>;
      default:
        return <Badge level="neutral">미평가</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-textSecondary">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">ISMS-P 갭 분석</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">
            102개 통제항목의 충족 여부를 평가하고 인증 준비도를 확인하세요.
          </p>
        </div>
      </div>

      {/* 요약 대시보드 */}
      {summary && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">전체 항목</p>
              <p className="text-2xl font-bold text-brand-primary">{summary.total}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">평가 완료</p>
              <p className="text-2xl font-bold text-brand-accent">{summary.assessed}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">충족</p>
              <p className="text-2xl font-bold text-status-low">{summary.compliant}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">부분충족</p>
              <p className="text-2xl font-bold text-status-medium">{summary.partial}</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs text-neutral-textSecondary mb-1">미충족</p>
              <p className="text-2xl font-bold text-status-critical">{summary.nonCompliant}</p>
            </Card>
          </div>

          <Card>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-medium text-neutral-textPrimary">인증 준비도</h3>
              <span className="text-2xl font-bold text-brand-primary">{summary.complianceRate}%</span>
            </div>
            <ProgressBar progress={summary.complianceRate} label="충족률" />
            <div className="mt-3 text-sm text-neutral-textSecondary">
              미평가 항목: {summary.notAssessed}개
            </div>
          </Card>
        </>
      )}

      {/* 카테고리 필터 */}
      <div className="flex gap-2">
        {categories.map((cat) => (
          <Button
            key={cat}
            variant={activeCategory === cat ? 'primary' : 'outline'}
            onClick={() => setActiveCategory(cat)}
            className="text-sm"
          >
            {cat === 'all' ? '전체' : `${CATEGORY_NAMES[cat]} (${cat})`}
          </Button>
        ))}
      </div>

      {/* 통제항목 목록 */}
      <div className="space-y-3">
        {filteredItems.map((item) => (
          <Card key={item.id} className={editingId === item.id ? 'ring-2 ring-brand-accent' : ''}>
            {editingId === item.id ? (
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-mono text-brand-accent bg-brand-accent/10 px-2 py-0.5 rounded">
                      {item.code}
                    </span>
                    <h4 className="font-medium text-lg text-neutral-textPrimary mt-1">{item.title}</h4>
                  </div>
                  <button
                    onClick={() => setEditingId(null)}
                    className="text-neutral-textSecondary hover:text-neutral-textPrimary"
                  >
                    ✕
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-textSecondary mb-2">
                    평가 상태
                  </label>
                  <div className="flex gap-2">
                    {[
                      { value: 'compliant', label: '충족', color: 'bg-green-100 text-green-800 border-green-300' },
                      { value: 'partial', label: '부분충족', color: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
                      { value: 'non_compliant', label: '미충족', color: 'bg-red-100 text-red-800 border-red-300' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setEditForm({ ...editForm, status: opt.value })}
                        className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                          editForm.status === opt.value
                            ? opt.color
                            : 'bg-gray-50 text-gray-500 border-gray-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-textSecondary mb-1">
                    증거 자료 설명
                  </label>
                  <textarea
                    value={editForm.evidence}
                    onChange={(e) => setEditForm({ ...editForm, evidence: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    rows={2}
                    placeholder="구현 현황, 증거 문서 위치 등을 기록하세요."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-textSecondary mb-1">
                    비고
                  </label>
                  <textarea
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    rows={2}
                    placeholder="추가 메모나 계획 등을 기록하세요."
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setEditingId(null)}>
                    취소
                  </Button>
                  <Button variant="primary" isLoading={saving} onClick={() => handleSave(item.id)}>
                    저장
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-brand-accent bg-brand-accent/10 px-2 py-0.5 rounded">
                      {item.code}
                    </span>
                    <span className="text-xs text-neutral-textSecondary">
                      {CATEGORY_NAMES[item.category]}
                    </span>
                  </div>
                  <h4 className="font-medium text-neutral-textPrimary">{item.title}</h4>
                  <p className="text-sm text-neutral-textSecondary mt-1 line-clamp-2">
                    {item.description}
                  </p>
                  {item.gap?.evidence && (
                    <div className="mt-2 text-xs text-neutral-textSecondary bg-gray-50 p-2 rounded">
                      <span className="font-medium">증거:</span> {item.gap.evidence}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  {getStatusBadge(item.gap?.status || null)}
                  <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={() => handleEdit(item)}>
                    평가
                  </Button>
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12 text-neutral-textSecondary">
          해당 카테고리의 통제항목이 없습니다.
        </div>
      )}
    </div>
  );
}
