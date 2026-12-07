'use client';

import { useEffect, useState } from 'react';

interface ControlCategory {
  standard: string;
  category: string;
  progress: number;
  totalItems: number;
  completedItems: number;
  status: 'compliant' | 'partial' | 'non-compliant';
}

interface EvaluationSummary {
  overallScore: number;
  totalControls: number;
  compliantCount: number;
  partialCount: number;
  nonCompliantCount: number;
  categories: ControlCategory[];
}

function ScoreRing({ score }: { score: number }) {
  const r = 46;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score, 0), 100);
  const offset = circ - (pct / 100) * circ;

  const getColor = (s: number) => {
    if (s >= 80) return '#10B981';
    if (s >= 60) return '#F59E0B';
    return '#E5484D';
  };

  const getGrade = (s: number) => {
    if (s >= 90) return 'A+';
    if (s >= 80) return 'A';
    if (s >= 70) return 'B+';
    if (s >= 60) return 'B';
    return 'C';
  };

  const c = getColor(pct);
  const grade = getGrade(pct);

  return (
    <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle cx="55" cy="55" r={r} fill="none" stroke={c} strokeWidth="8.5"
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[9px] uppercase tracking-[0.16em]" style={{ color: c }}>등급</span>
        <span className="text-2xl font-medium tracking-[-0.02em] text-[#ededef]">{grade}</span>
        <span className="mt-0.5 font-mono text-[10px] text-white/30">{Math.round(pct)}점</span>
      </div>
    </div>
  );
}

function ProgressBar({ progress, status }: { progress: number; status: string }) {
  const getColor = (s: string, p: number) => {
    if (s === 'compliant') return 'bg-emerald-500';
    if (s === 'partial') return 'bg-amber-500';
    if (p >= 50) return 'bg-white/50';
    return 'bg-[#e5484d]';
  };

  return (
    <div className="h-1.5 w-full overflow-hidden bg-white/10">
      <div
        className={`h-full transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${getColor(status, progress)}`}
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export default function ControlItemEvaluationTab() {
  const [summary, setSummary] = useState<EvaluationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSummary() {
      try {
        const res = await fetch('/api/gap/summary');
        if (res.ok) {
          const data = await res.json();
          setSummary(data);
        } else {
          setError('데이터를 불러오는데 실패했습니다.');
        }
      } catch {
        setError('서버 연결 오류가 발생했습니다.');
      } finally {
        setLoading(false);
      }
    }
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border border-white/30 border-t-transparent" />
        <p className="ml-3 text-sm text-white/35">데이터를 불러오는 중입니다...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-20 text-center">
        <p className="text-sm text-[#f87171]">{error}</p>
      </div>
    );
  }

  const data = summary || {
    overallScore: 0,
    totalControls: 0,
    compliantCount: 0,
    partialCount: 0,
    nonCompliantCount: 0,
    categories: [],
  };

  return (
    <div className="space-y-6 break-keep">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium tracking-[-0.01em] text-[#ededef]">통제항목 평가</h2>
          <p className="mt-1 text-xs text-white/35">ISMS-P 인증 규격 연동 통제항목 평가 현황을 확인할 수 있습니다.</p>
        </div>
      </div>

      {/* Overall Score Section */}
      <div className="border border-white/[0.08] bg-[#111114] p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="mb-1 text-sm font-medium text-[#ededef]">종합 평가 점수</h3>
              <p className="text-xs text-white/35">전체 통제항목 대비 준수율을 100점 만점으로 환산한 점수입니다.</p>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-medium tracking-[-0.04em] text-[#ededef]">{Math.round(data.overallScore)}</span>
              <span className="font-mono text-lg text-white/25">/ 100</span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-4">
              <div className="border border-emerald-500/25 p-3">
                <div className="text-2xl font-medium text-emerald-400">{data.compliantCount}</div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-emerald-500/80">준수</div>
              </div>
              <div className="border border-amber-500/25 p-3">
                <div className="text-2xl font-medium text-amber-400">{data.partialCount}</div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-amber-500/80">부분준수</div>
              </div>
              <div className="border border-[#e5484d]/30 p-3">
                <div className="text-2xl font-medium text-[#f87171]">{data.nonCompliantCount}</div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-[#f87171]/80">미준수</div>
              </div>
            </div>
          </div>

          <ScoreRing score={data.overallScore} />
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="border border-white/[0.08] bg-[#111114] p-6">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-sm font-medium text-[#ededef]">카테고리별 평가 현황</h3>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-white/30">총 {data.totalControls}개 항목</span>
        </div>

        {data.categories.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center">
              <svg className="h-8 w-8 text-white/20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-medium text-[#ededef]">평가 데이터가 없습니다</h3>
            <p className="text-sm text-white/35">Gap 분석을 진행하면 평가 결과가 표시됩니다.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.categories.map((cat, idx) => (
              <div key={idx} className="border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="border border-white/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-white/50">
                      {cat.standard}
                    </span>
                    <span className="text-sm font-medium text-[#ededef]">{cat.category}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-white/30">{cat.completedItems}/{cat.totalItems} 항목</span>
                    <span className={`font-mono text-xs ${
                      cat.progress >= 80 ? 'text-emerald-400' :
                      cat.progress >= 50 ? 'text-amber-400' : 'text-[#f87171]'
                    }`}>
                      {cat.progress}%
                    </span>
                  </div>
                </div>
                <ProgressBar progress={cat.progress} status={cat.status} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="border border-white/[0.08] bg-white/[0.02] p-4 text-xs leading-relaxed text-white/40">
        <strong className="mb-1 block font-medium text-white/70">평가 기준 안내</strong>
        <p>통제항목 평가는 ISMS-P 인증 기준에 따라 자동으로 계산됩니다. Gap 분석을 진행하면 실시간으로 점수가 업데이트됩니다. 80점 이상이면 인증 기준을 충족합니다.</p>
      </div>
    </div>
  );
}
