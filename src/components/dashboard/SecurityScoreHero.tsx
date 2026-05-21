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
  if (score >= 70) return 'text-amber-400';
  if (score >= 50) return 'text-yellow-400';
  return 'text-red-400';
};

const getScoreRingColor = (score: number) => {
  if (score >= 90) return 'stroke-emerald-400';
  if (score >= 70) return 'stroke-amber-400';
  if (score >= 50) return 'stroke-yellow-400';
  return 'stroke-red-400';
};

export function SecurityScoreHero({ 
  score, 
  previousScore = 0,
  weekChange = 0,
  totalAssets,
  scanCount,
  issues 
}: SecurityScoreProps) {
  const changeColor = weekChange >= 0 ? 'text-emerald-400' : 'text-red-400';
  const changeIcon = weekChange >= 0 ? '↑' : '↓';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-lg">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        {/* 왼쪽: 보안 점수 히어로 */}
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <span className="text-sm text-slate-400">현재 보안 점수</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getScoreRingColor(score)}`}>
              {score >= 90 ? '탁월함' : score >= 70 ? '양호' : score >= 50 ? '보통' : '개선 필요'}
            </span>
          </div>

          <div className="flex items-center space-x-6">
            {/* 큰 점수 표시 */}
            <div className="relative">
              <svg className="w-24 h-24 transform -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="transparent"
                  className="text-slate-700"
                />
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="transparent"
                  className={`${getScoreRingColor(score)} transition-all duration-1000`} 
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * score) / 100}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-3xl font-bold ${getScoreColor(score)}`}>
                  {score}
                </span>
              </div>
            </div>

            {/* 이전 점수 및 등락 */}
            <div className="text-right">
              <div className="text-sm text-slate-400 mb-1">
                전주 대비
                <span className={changeColor}>
                  {changeIcon}{Math.abs(weekChange)}
                </span>
              </div>
              <div className="text-xs text-slate-500">
                이전: {previousScore || 'N/A'}점
              </div>
            </div>
          </div>
        </div>

        {/* 오른쪽: 이슈 요약 */}
        <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800">
          <div className="text-xs text-slate-400 mb-3">현재 위험 취약점</div>
          <div className="space-y-2">
            {issues.critical > 0 && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-red-500 font-semibold">⚠️ Critical</span>
                <span className="font-mono text-red-400">{issues.critical}</span>
              </div>
            )}
            {issues.high > 0 && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-orange-500 font-semibold">🔴 High</span>
                <span className="font-mono text-red-300">{issues.high}</span>
              </div>
            )}
            {issues.medium > 0 && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-yellow-500 font-semibold">🟡 Medium</span>
                <span className="font-mono text-slate-300">{issues.medium}</span>
              </div>
            )}
            {issues.low > 0 && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-blue-500 font-semibold">🔵 Low</span>
                <span className="font-mono text-slate-400">{issues.low}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 하단: 자산 및 스캔 정보 */}
      <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap justify-between text-xs text-slate-500">
        <span>총 자산: {totalAssets}개</span>
        <span>총 스캔: {scanCount}회</span>
      </div>
    </div>
  );
}
