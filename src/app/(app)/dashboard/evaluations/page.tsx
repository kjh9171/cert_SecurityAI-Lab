'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';

interface EvalItem {
  id: string;
  diagnosticId: string;
  checkId: string;
  originalSeverity: string;
  adjustedSeverity: string | null;
  complianceStatus: string | null;
  isCompleted: boolean;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
  diagnostic: { ipAddress: string; hostname: string } | null;
  control: { title: string; domain: string } | null;
}

export default function EvaluationsList() {
  const [evals, setEvals] = useState<EvalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadEvaluations();
  }, []);

  const loadEvaluations = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/evaluations');
      if (res.ok) {
        const data = await res.json();
        setEvals(data.evaluations);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  const filteredEvals = evals.filter(e => {
    if (filter === 'completed') return e.isCompleted;
    if (filter === 'pending') return !e.isCompleted;
    if (filter === 'verified') return e.isVerified;
    return true;
  });

  const stats = {
    total: evals.length,
    completed: evals.filter(e => e.isCompleted).length,
    verified: evals.filter(e => e.isVerified).length,
    critical: evals.filter(e => e.originalSeverity === 'CRITICAL' || e.originalSeverity === 'critical').length,
    high: evals.filter(e => (e.originalSeverity === 'HIGH' || e.originalSeverity === 'high')).length,
  };

  const getSeverityBadge = (sev: string | null) => {
    const s = (sev || 'MEDIUM').toLowerCase();
    if (s === 'critical') return <Badge level="critical">치명</Badge>;
    if (s === 'high') return <Badge level="high">높음</Badge>;
    if (s === 'medium') return <Badge level="medium">보통</Badge>;
    return <Badge level="low">낮음</Badge>;
  };

  const getComplianceBadge = (status: string | null) => {
    if (status === 'compliant') return <Badge level="low">적합</Badge>;
    if (status === 'partial') return <Badge level="medium">부분적합</Badge>;
    if (status === 'non_compliant') return <Badge level="critical">부적합</Badge>;
    return <Badge level="neutral">미평가</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[--text-primary]">취약점 평가</h1>
          <p className="text-sm text-[--text-secondary] mt-1">진단 결과에 대한 CIS 평가 및 ISMS 연동</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">전체 평가항목</p>
          <p className="text-3xl font-bold text-brand-primary">{stats.total}</p>
        </Card>
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">평가완료</p>
          <p className="text-3xl font-bold text-[--accent-green]">{stats.completed}</p>
        </Card>
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">확인완료</p>
          <p className="text-3xl font-bold text-brand-accent">{stats.verified}</p>
        </Card>
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">치명/높음</p>
          <p className="text-3xl font-bold text-[--accent-red]">{stats.critical + stats.high}</p>
        </Card>
        <Card className="text-center p-4">
          <p className="text-xs text-text-secondary mb-1">진행률</p>
          <p className="text-3xl font-bold text-brand-accent">
            {stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0}%
          </p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: 'all', label: `전체 (${evals.length})` },
          { key: 'pending', label: `미평가 (${evals.filter(e => !e.isCompleted).length})` },
          { key: 'completed', label: `평가완료 (${evals.filter(e => e.isCompleted).length})` },
          { key: 'verified', label: `확인완료 (${evals.filter(e => e.isVerified).length})` },
        ].map(f => (
          <Button
            key={f.key}
            variant={filter === f.key ? 'primary' : 'outline'}
            onClick={() => setFilter(f.key)}
            className="text-xs"
          >
            {f.label}
          </Button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <Card className="text-center py-12">
          <p className="text-text-secondary">로딩 중...</p>
        </Card>
      ) : filteredEvals.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">🔬</div>
          <h3 className="text-lg font-medium text-text-primary mb-2">평가 항목이 없습니다</h3>
          <p className="text-sm text-text-secondary mb-6">서버 진단을 먼저 실행하고 결과를 평가해보세요.</p>
          <Link href="/scan">
            <Button variant="primary">서버 진단하기</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredEvals.map(ev => (
            <Link key={ev.id} href={`/dashboard/evaluations/${ev.diagnosticId}`}>
              <Card className="hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-[--bg-elevated] flex items-center justify-center text-xs font-bold">
                      {ev.control?.domain?.substring(0, 2) || '?'}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-text-primary">{ev.control?.title || ev.checkId}</span>
                        {getSeverityBadge(ev.adjustedSeverity || ev.originalSeverity)}
                        {getComplianceBadge(ev.complianceStatus)}
                      </div>
                      <p className="text-xs text-text-secondary mt-0.5">
                        {ev.diagnostic ? `${ev.diagnostic.ipAddress}` : '알수없음'}
                        {ev.control?.domain ? ` · ${ev.control.domain}` : ''}
                        {ev.control?.title ? ` · ${ev.control.title}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    {ev.isCompleted && ev.isVerified && (
                      <Badge level="low">확인완료</Badge>
                    )}
                    {ev.isCompleted && !ev.isVerified && (
                      <Badge level="medium">평가완료</Badge>
                    )}
                    {!ev.isCompleted && (
                      <Badge level="neutral">미평가</Badge>
                    )}
                    <span className="text-xs text-text-secondary">
                      {new Date(ev.updatedAt).toLocaleDateString('ko-KR')}
                    </span>
                    <span className="text-brand-accent text-lg ml-2">→</span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
