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
  if (score >= 90) return 'stroke-cyan-400';
  if (score >= 70) return 'stroke-blue-500';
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
    <div className="bg-[#111827] border border-gray-800 rounded-xl p-6 shadow-lg h-full relative overflow-hidden">
      {/* Gradient accent bar on left */}
      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-blue-500 to-cyan-400" />

      {/* Real-time indicator with spinning icon */}
      <div className="flex items-center gap-1.5 text-xs text-t2 absolute top-4 right-4">
        <span className="animate-spin rounded-full h-3 w-3 border-2 border-cyan-400 border-t-transparent" />
        <span>실시간 연동 중</span>
      </div>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm text-t1">현재 보안 점수</span>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${label.color} ${label.bg}`}>
          {label.text}
        </span>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative flex-shrink-0">
          <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
            {/* Base ring with gradient */}
            <circle
              cx="50" cy="50" r="42"
              fill="transparent"
              stroke="currentColor"
              strokeWidth="8"
              className="text-b/20"
              strokeDasharray={`${2 * Math.PI * 42}`}
            />
            {/* Score ring with gradient color */}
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
            <span className="text-[10px] text-t2 -mt-0.5">/100</span>
          </div>

          {/* KISA ISMS-P compliance button */}
          <button className="absolute bottom-4 left-4 right-auto flex items-center gap-2 px-3 py-1.5 bg-[#080B11] border border-gray-800 rounded-lg text-xs text-cyan-400 hover:bg-cyan-500/10 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>KISA ISMS-P 가이드 준수</span>
          </button>
        </div>

        <div className="space-y-2">
          <div>
            <div className={`text-lg font-bold ${changeColor}`}>
              {changeIcon}{Math.abs(weekChange)}
            </div>
            <div className="text-xs text-t2">전주 대비</div>
          </div>
          <div className="text-xs text-t2">
            이전: {previousScore || '-'}점
          </div>
        </div>

        <div className="flex-1 bg-b border border-b rounded-lg p-3 space-y-1.5">
            {[
            { label: 'Critical', count: issues.critical, color: 'text-red-400', dot: 'bg-red-500' },
            { label: 'High', count: issues.high, color: 'text-orange-400', dot: 'bg-orange-500' },
            { label: 'Medium', count: issues.medium, color: 'text-yellow-400', dot: 'bg-yellow-500' },
            { label: 'Low', count: issues.low, color: 'text-emerald-400', dot: 'bg-emerald-500' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-xs">
              <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
              <span className="text-t2 flex-1">{item.label}</span>
              <span className={`font-mono font-bold ${item.color}`}>{item.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-b flex justify-between text-xs text-t2">
        <span>자산 {totalAssets}개</span>
        <span>스캔 {scanCount}회</span>
      </div>
    </div>
  );
}
