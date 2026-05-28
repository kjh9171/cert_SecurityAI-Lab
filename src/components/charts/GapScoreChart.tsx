'use client';

interface GapScoreChartProps {
  overallScore: number;
  categories?: {
    name: string;
    score: number;
    totalControls: number;
    compliantControls: number;
  }[];
  showLegend?: boolean;
}

function getColor(score: number): string {
  if (score >= 80) return '#10B981';
  if (score >= 60) return '#F59E0B';
  return '#EF4444';
}

function getGrade(score: number): string {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B+';
  if (score >= 60) return 'B';
  return 'C';
}

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const r = (size / 2) - 10;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score, 0), 100);
  const offset = circ - (pct / 100) * circ;
  const c = getColor(pct);
  const grade = getGrade(pct);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--color-bg-darker)" strokeWidth="8" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={c} strokeWidth="8.5"
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
          style={{ filter: `drop-shadow(0 0 8px ${c}50)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: c }}>등급</span>
        <span className="text-2xl font-black text-white">{grade}</span>
        <span className="text-xs text-slate-500">{Math.round(pct)}점</span>
      </div>
    </div>
  );
}

function HorizontalBarChart({ categories }: { categories: GapScoreChartProps['categories'] }) {
  if (!categories || categories.length === 0) return null;

  return (
    <div className="space-y-4">
      {categories.map((cat, idx) => (
        <div key={idx} className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">{cat.name}</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">{cat.compliantControls}/{cat.totalControls}</span>
              <span className="text-sm font-bold" style={{ color: getColor(cat.score) }}>
                {cat.score}점
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${cat.score}%`,
                background: `linear-gradient(90deg, ${getColor(cat.score)}80, ${getColor(cat.score)})`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function DonutChart({ score }: { score: number }) {
  const size = 160;
  const strokeWidth = 20;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score, 0), 100);
  const offset = circ - (pct / 100) * circ;
  const c = getColor(pct);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--color-bg-darker)" strokeWidth={strokeWidth} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={c} strokeWidth={strokeWidth}
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black text-white">{Math.round(pct)}</span>
        <span className="text-xs text-slate-500">/ 100</span>
      </div>
    </div>
  );
}

export default function GapScoreChart({ overallScore, categories, showLegend = true }: GapScoreChartProps) {
  return (
    <div className="bg-[--bg-base] rounded-2xl p-6 border border-[--border-primary]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-sm font-bold text-white">ISMS-P 인증 규격 비교 분석</h3>
          <p className="text-xs text-slate-400 mt-1">정보보호 관리체계 및 보호대책 기준 100점 만점 평가</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Score Visualization */}
        <div className="flex flex-col items-center justify-center space-y-6">
          <DonutChart score={overallScore} />

          <div className="grid grid-cols-3 gap-4 w-full max-w-xs">
            <div className="text-center p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
              <div className="text-lg font-black text-emerald-400">
                {categories?.filter(c => c.score >= 80).length || 0}
              </div>
              <div className="text-[10px] text-emerald-500 font-semibold">우수</div>
            </div>
            <div className="text-center p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
              <div className="text-lg font-black text-amber-400">
                {categories?.filter(c => c.score >= 50 && c.score < 80).length || 0}
              </div>
              <div className="text-[10px] text-amber-500 font-semibold">보통</div>
            </div>
            <div className="text-center p-3 bg-red-500/10 rounded-lg border border-red-500/20">
              <div className="text-lg font-black text-red-400">
                {categories?.filter(c => c.score < 50).length || 0}
              </div>
              <div className="text-[10px] text-red-500 font-semibold">미흡</div>
            </div>
          </div>
        </div>

        {/* Right: Category Breakdown */}
        <div className="space-y-4">
          <h4 className="text-sm font-bold text-white mb-4">카테고리별 점수</h4>
          {categories && categories.length > 0 ? (
            <HorizontalBarChart categories={categories} />
          ) : (
            <div className="text-center py-8">
              <p className="text-slate-500 text-sm">평가 데이터가 없습니다.</p>
            </div>
          )}
        </div>
      </div>

      {showLegend && (
        <div className="mt-6 pt-4 border-t border-slate-800/60">
          <div className="flex items-center justify-center gap-6 text-[10px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span>80점 이상 (우수)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span>50~79점 (보통)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              <span>50점 미만 (미흡)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { ScoreRing, DonutChart, HorizontalBarChart };
