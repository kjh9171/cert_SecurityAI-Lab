'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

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

  if (loading) return <div className="text-center py-12 text-neutral-textSecondary">로딩 중...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">조치 가이드 체크리스트</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">취약점별 단계별 조치 가이드를 완료해주세요.</p>
        </div>
      </div>

              {checklists.length === 0 ? (
                <Card className="text-center py-12">
                  <p className="text-neutral-textSecondary">완료된 체크리스트가 없습니다.</p>
                </Card>
              ) : (
                checklists.map(checklist => (
                  <Card key={checklist.vulnerabilityId} className="mb-4">
                    <div className="p-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-neutral-textPrimary">{checklist.title || '취약점 조치 가이드'}</h3>
                          <Badge level={(checklist.severity as any) || 'medium'}>{(checklist.severity as any) || '중등도'}</Badge>
                        </div>
                        <Button 
                          variant="outline" 
                          className="text-xs py-1.5 h-auto" 
                          onClick={handleReScan}
                          disabled={checklist.steps.every(s => s.completed)}
                        >
                          재스캔하기
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {checklist.steps.map((step) => (
                          <label key={step.id} className="flex items-start gap-3 p-2 bg-slate-50 rounded hover:bg-slate-100 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={step.completed}
                              onChange={() => toggleStep(checklist.vulnerabilityId, step.stepIndex)}
                              className="mt-1 w-4 h-4 text-brand-primary rounded border-gray-300 focus:ring-brand-primary"
                            />
                            <span className={`flex-1 text-sm ${step.completed ? 'line-through text-neutral-textSecondary' : 'text-neutral-textPrimary'}`}>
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
