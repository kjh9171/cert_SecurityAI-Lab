'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import Link from '@/lib/router-link';
import { IsmsChecklistPanel } from '@/components/security/IsmsChecklistPanel';

interface ChecklistStep {
  id: string;
  stepIndex: number;
  description: string;
  completed: boolean;
}

interface VulnerabilityChecklist {
  vulnerabilityId: string;
  steps: ChecklistStep[];
  title?: string;
  severity?: string;
}

const SEVERITY_VARIANTS = ['critical', 'high', 'medium', 'low', 'neutral'] as const;
type SeverityVariant = (typeof SEVERITY_VARIANTS)[number];

function toSeverityVariant(severity?: string): SeverityVariant {
  return SEVERITY_VARIANTS.find(v => v === severity) ?? 'medium';
}

export default function ChecklistPage() {
  const [checklists, setChecklists] = useState<VulnerabilityChecklist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChecklists = async () => {
      try {
        const res = await fetch('/api/checklist');
        if (res.ok) {
          const data = await res.json();
          setChecklists(data.checklists || []);
        }
      } catch (error) {
        console.error('Failed to fetch checklists:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchChecklists();
  }, []);

  const toggleStep = async (vulnId: string, stepIndex: number) => {
    try {
      const res = await fetch(`/api/checklist/${vulnId}/${stepIndex}`, { method: 'PATCH' });
      if (res.ok) {
        setChecklists(prev => prev.map(c => 
          c.vulnerabilityId === vulnId ? { ...c, steps: c.steps.map(s => 
            s.stepIndex === stepIndex ? { ...s, completed: !s.completed } : s
          )} : c
        ));
      }
    } catch (error) {
      console.error('Failed to update checklist:', error);
    }
  };

  const handleReScan = async () => {
    if (!confirm('모든 체크리스트가 완료되면 재스캔을 진행할까요?')) return;
    // Trigger re-scan logic here
    alert('재스캔이 시작됩니다...');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-3">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-none" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 break-keep">
      <PageHeader
        eyebrow="ACTION GUIDE"
        title="조치 가이드 체크리스트"
        description="진단에서 발견된 취약점별 단계별 조치 가이드를 순서대로 완료하세요."
        actions={
          <Link href="/scan">
            <Button variant="outline" size="sm">새 진단하기</Button>
          </Link>
        }
      />

      <IsmsChecklistPanel />

      {checklists.length === 0 ? (
        <Card>
          <EmptyState
            icon={
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            }
            title="생성된 조치 가이드가 없습니다"
            description="보안 진단을 실행하면 취약점별 조치 가이드가 자동으로 생성됩니다."
            action={
              <Link href="/scan">
                <Button variant="primary">진단 시작하기</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        checklists.map(checklist => (
          <Card key={checklist.vulnerabilityId}>
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <h3 className="text-sm font-semibold leading-snug text-[#333333]">
                    {checklist.title || '취약점 조치 가이드'}
                  </h3>
                  <Badge variant={toSeverityVariant(checklist.severity)}>
                    {checklist.severity || '중등도'}
                  </Badge>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReScan}
                  disabled={checklist.steps.every(s => s.completed)}
                >
                  재스캔하기
                </Button>
              </div>

              <div className="divide-y divide-[#e2e8f0] border-t border-[#e2e8f0]">
                {checklist.steps.map((step) => (
                  <label
                    key={step.id}
                    className="flex cursor-pointer items-start gap-3 py-3 transition-colors hover:bg-[#fafafa]"
                  >
                    <input
                      type="checkbox"
                      checked={step.completed}
                      onChange={() => toggleStep(checklist.vulnerabilityId, step.stepIndex)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#10b981]/40"
                    />
                    <span className={`flex-1 text-[13px] leading-relaxed ${step.completed ? 'text-[#888888] line-through' : 'text-[#4a4a4a]'}`}>
                      {step.description}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
