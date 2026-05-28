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
    return '#EF4444';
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
    <div className="relative flex items-center justify-center w-32 h-32 shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={r} fill="none" stroke="var(--color-bg-darker)" strokeWidth="8" />
        <circle cx="55" cy="55" r={r} fill="none" stroke={c} strokeWidth="8.5"
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
          style={{ filter: `drop-shadow(0 0 8px ${c}50)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: c }}>등급</span>
        <span className="text-2xl font-black text-white">{grade}</span>
        <span className="text-xs text-slate-500 mt-0.5">{Math.round(pct)}점</span>
      </div>
    </div>
  );
}

function ProgressBar({ progress, status }: { progress: number; status: string }) {
  const getColor = (s: string, p: number) => {
    if (s === 'compliant') return 'bg-emerald-500';
    if (s === 'partial') return 'bg-amber-500';
    if (p >= 50) return 'bg-blue-500';
    return 'bg-red-500';
  };

  return (
    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-700 ${getColor(status, progress)}`}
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
        <div className="inline-block w-10 h-10 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
        <p className="text-slate-400 mt-4 text-sm ml-3">데이터를 불러오는 중입니다...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <p className="text-red-400 text-sm">{error}</p>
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">통제항목 평가</h2>
          <p className="text-xs text-slate-400 mt-1">ISMS-P 인증 규격 연동 통제항목 평가 현황을 확인할 수 있습니다.</p>
        </div>
      </div>

      {/* Overall Score Section */}
      <div className="bg-[--bg-base] rounded-2xl p-6 border border-[--border-primary]">
        <div className="flex items-center justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white mb-1">종합 평가 점수</h3>
              <p className="text-xs text-slate-400">전체 통제항목 대비 준수율을 100점 만점으로 환산한 점수입니다.</p>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black text-white">{Math.round(data.overallScore)}</span>
              <span className="text-slate-500 font-bold text-lg">/ 100</span>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                <div className="text-2xl font-black text-emerald-400">{data.compliantCount}</div>
                <div className="text-[10px] text-emerald-500 font-semibold mt-1">준수</div>
              </div>
              <div className="p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
                <div className="text-2xl font-black text-amber-400">{data.partialCount}</div>
                <div className="text-[10px] text-amber-500 font-semibold mt-1">부분준수</div>
              </div>
              <div className="p-3 bg-red-500/10 rounded-lg border border-red-500/20">
                <div className="text-2xl font-black text-red-400">{data.nonCompliantCount}</div>
                <div className="text-[10px] text-red-500 font-semibold mt-1">미준수</div>
              </div>
            </div>
          </div>

          <ScoreRing score={data.overallScore} />
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-[--bg-base] rounded-2xl p-6 border border-[--border-primary]">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-sm font-bold text-white">카테고리별 평가 현황</h3>
          <span className="text-xs text-slate-500">총 {data.totalControls}개 항목</span>
        </div>

        {data.categories.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-cyan-500/10 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-white mb-2">평가 데이터가 없습니다</h3>
            <p className="text-slate-400 text-sm">Gap 분석을 진행하면 평가 결과가 표시됩니다.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.categories.map((cat, idx) => (
              <div key={idx} className="p-4 bg-slate-900/40 rounded-xl border border-slate-800/60">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider bg-cyan-500/10 px-2 py-0.5 rounded">
                      {cat.standard}
                    </span>
                    <span className="text-sm font-semibold text-white">{cat.category}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">{cat.completedItems}/{cat.totalItems} 항목</span>
                    <span className={`text-xs font-bold ${
                      cat.progress >= 80 ? 'text-emerald-400' :
                      cat.progress >= 50 ? 'text-amber-400' : 'text-red-400'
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
      <div className="p-4 bg-cyan-500/5 text-cyan-300 rounded-xl border border-cyan-500/20 text-xs leading-relaxed">
        <strong className="text-white block font-bold mb-1">평가 기준 안내</strong>
        <p>통제항목 평가는 ISMS-P 인증 기준에 따라 자동으로 계산됩니다. Gap 분석을 진행하면 실시간으로 점수가 업데이트됩니다. 80점 이상이면 인증 기준을 충족합니다.</p>
      </div>
    </div>
  );
}
