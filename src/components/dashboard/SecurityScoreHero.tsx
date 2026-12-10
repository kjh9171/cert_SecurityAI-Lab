import React from 'react';

interface SecurityScoreProps {
  score: number;
  previousScore?: number;
  weekChange?: number;
  totalAssets: number;
  scanCount: number;
  issues: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

const getScoreColor = (score: number) => {
  if (score >= 90) return 'text-[#1a1a1a]';
  if (score >= 70) return 'text-[#3a3a3a]';
  if (score >= 40) return 'text-[#5f5f5f]';
  return 'text-[#7d7d7d]';
};

const getScoreRingColor = (score: number) => {
  if (score >= 90) return 'stroke-[#ededef]';
  if (score >= 70) return 'stroke-[#4a4a4a]';
  if (score >= 40) return 'stroke-[#6b6b6b]';
  return 'stroke-[#929292]';
};

const getScoreLabel = (score: number) => {
  if (score >= 90) return { text: '우수', color: 'text-emerald-600', bg: 'border-emerald-500/30' };
  if (score >= 70) return { text: '양호', color: 'text-[#3a3a3a]', bg: 'border-[#c8c8c8]' };
  if (score >= 40) return { text: '보통', color: 'text-amber-600', bg: 'border-amber-500/30' };
  return { text: '취약', color: 'text-[#dc2626]', bg: 'border-[#dc2626]/40' };
};

const getStrokeDashoffset = (score: number) => {
  const circumference = 2 * Math.PI * 42;
  return circumference - (circumference * score) / 100;
};

export function SecurityScoreHero({
  score,
  previousScore = 0,
  weekChange = 0,
  totalAssets,
  scanCount,
  issues
}: SecurityScoreProps) {
  const label = getScoreLabel(score);
  const changeColor = weekChange >= 0 ? 'text-emerald-600' : 'text-[#dc2626]';
  const changeIcon = weekChange >= 0 ? '↑' : '↓';

  return (
    <div className="relative h-full overflow-hidden border border-[#e2e8f0] bg-white p-6">
      {/* Real-time indicator */}
      <div className="absolute right-4 top-4 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#bcbcbc]" />
        <span>실시간 연동 중</span>
      </div>
      <div className="mb-4 flex items-center gap-2">
        <span className="text-sm text-[#666666]">현재 보안 점수</span>
        <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] ${label.color} ${label.bg}`}>
          {label.text}
        </span>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative flex-shrink-0">
          <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
            {/* Base ring */}
            <circle
              cx="50" cy="50" r="42"
              fill="transparent"
              stroke="currentColor"
              strokeWidth="8"
              className="text-[#e5e5e5]"
              strokeDasharray={`${2 * Math.PI * 42}`}
            />
            {/* Score ring */}
            <circle
              cx="50" cy="50" r="42"
              fill="transparent"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              className={`${getScoreRingColor(score)} transition-colors duration-700`}
              strokeDasharray={`${2 * Math.PI * 42}`}
              strokeDashoffset={getStrokeDashoffset(score)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-3xl font-medium tracking-[-0.03em] ${getScoreColor(score)}`}>
              {score}
            </span>
            <span className="font-mono text-[10px] text-[#888888]">/100</span>
          </div>

          {/* KISA ISMS-P compliance button */}
          <button className="absolute bottom-4 left-4 right-auto flex items-center gap-2 border border-[#d9dde3] bg-[#f8fafc] px-3 py-1.5 text-xs text-[#666666] transition-colors duration-300 hover:border-[#10b981]/60 hover:text-[#10b981]">
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>KISA ISMS-P 가이드 준수</span>
          </button>
        </div>

        <div className="space-y-2">
          <div>
            <div className={`font-mono text-lg font-medium ${changeColor}`}>
              {changeIcon}{Math.abs(weekChange)}
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">전주 대비</div>
          </div>
          <div className="text-xs text-[#7d7d7d]">
            이전: {previousScore || '-'}점
          </div>
        </div>

        <div className="flex-1 space-y-1.5 border border-[#e2e8f0] p-3">
          {[
            { label: 'Critical', count: issues.critical, color: 'text-[#dc2626]', dot: 'bg-[#dc2626]' },
            { label: 'High', count: issues.high, color: 'text-amber-600', dot: 'bg-amber-500' },
            { label: 'Medium', count: issues.medium, color: 'text-[#555555]', dot: 'bg-[#acacac]' },
            { label: 'Low', count: issues.low, color: 'text-[#7d7d7d]', dot: 'bg-[#d4d4d4]' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-xs">
              <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
              <span className="flex-1 text-[#7d7d7d]">{item.label}</span>
              <span className={`font-mono font-medium ${item.color}`}>{item.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex justify-between border-t border-[#e2e8f0] pt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">
        <span>자산 {totalAssets}개</span>
        <span>스캔 {scanCount}회</span>
      </div>
    </div>
  );
}
