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
  if (score >= 90) return 'text-emerald-400';
  if (score >= 70) return 'text-blue-400';
  if (score >= 40) return 'text-orange-400';
  return 'text-red-400';
};

const getScoreRingColor = (score: number) => {
  if (score >= 90) return 'stroke-emerald-400';
  if (score >= 70) return 'stroke-blue-400';
  if (score >= 40) return 'stroke-orange-400';
  return 'stroke-red-400';
};

const getScoreLabel = (score: number) => {
  if (score >= 90) return { text: '우수', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' };
  if (score >= 70) return { text: '양호', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/30' };
  if (score >= 40) return { text: '보통', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/30' };
  return { text: '취약', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30' };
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
  const changeColor = weekChange >= 0 ? 'text-emerald-400' : 'text-red-400';
  const changeIcon = weekChange >= 0 ? '↑' : '↓';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-lg h-full">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm text-slate-400">현재 보안 점수</span>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${label.color} ${label.bg}`}>
          {label.text}
        </span>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative flex-shrink-0">
          <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50" cy="50" r="42"
              fill="transparent"
              stroke="currentColor"
              strokeWidth="8"
              className="text-slate-800"
            />
            <circle
              cx="50" cy="50" r="42"
              fill="transparent"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              className={`${getScoreRingColor(score)} transition-all duration-1000`}
              strokeDasharray={`${2 * Math.PI * 42}`}
              strokeDashoffset={getStrokeDashoffset(score)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-3xl font-bold ${getScoreColor(score)}`}>
              {score}
            </span>
            <span className="text-[10px] text-slate-500 -mt-0.5">/100</span>
          </div>
        </div>

        <div className="space-y-2">
          <div>
            <div className={`text-lg font-bold ${changeColor}`}>
              {changeIcon}{Math.abs(weekChange)}
            </div>
            <div className="text-xs text-slate-500">전주 대비</div>
          </div>
          <div className="text-xs text-slate-500">
            이전: {previousScore || '-'}점
          </div>
        </div>

        <div className="flex-1 bg-slate-950/50 rounded-lg p-3 border border-slate-800 space-y-1.5">
          {[
            { label: 'Critical', count: issues.critical, color: 'text-red-400', bar: 'bg-red-500' },
            { label: 'High', count: issues.high, color: 'text-orange-400', bar: 'bg-orange-500' },
            { label: 'Medium', count: issues.medium, color: 'text-yellow-400', bar: 'bg-yellow-500' },
            { label: 'Low', count: issues.low, color: 'text-emerald-400', bar: 'bg-emerald-500' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-xs">
              <span className="w-1.5 h-1.5 rounded-full ${item.bar}" style={{ backgroundColor: item.bar.replace('bg-', '#') }} />
              <span className="text-slate-400 flex-1">{item.label}</span>
              <span className={`font-mono font-bold ${item.color}`}>{item.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex justify-between text-xs text-slate-500">
        <span>자산 {totalAssets}개</span>
        <span>스캔 {scanCount}회</span>
      </div>
    </div>
  );
}
