import React from 'react';
import { GapAnalysis as GapAnalysisType } from '@/types/dashboard';

interface GapAnalysisGadgetProps {
  gaps: GapAnalysisType[];
  dangerousOverconfidence: GapAnalysisType[];
}

export function GapAnalysisGadget({ gaps, dangerousOverconfidence }: GapAnalysisGadgetProps) {
  const getRingChartColor = (gapValue: number) => {
    if (Math.abs(gapValue) > 20) return 'text-red-500';
    if (Math.abs(gapValue) > 10) return 'text-amber-500';
    return 'text-emerald-500';
  };

  return (
    <div className="bg-slate-900 border border-slate-800/80 rounded-xl overflow-hidden shadow-2xl">
      <div className="bg-slate-950/60 px-6 py-4 border-b border-slate-800/60">
        <h2 className="text-lg font-semibold text-white">갭분석 모니터링</h2>
      </div>

      <div className="p-6 space-y-4">
        {dangerousOverconfidence.length > 0 && (
          <div className="bg-red-950/30 border border-red-900/50 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-sm font-semibold text-red-400">위험 과신 상태 자산</span>
            </div>
            <div className="space-y-2">
              {dangerousOverconfidence.slice(0, 3).map((gap) => (
                <div key={gap.id} className="flex justify-between items-center text-xs">
                  <span className="text-slate-300 truncate">{gap.title}</span>
                  <span className="text-red-400 font-mono ml-2">갭: {gap.gap_value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {gaps.slice(0, 6).map((gap) => (
            <div key={gap.id} className="bg-slate-950/40 p-4 rounded-lg border border-slate-800/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400 font-mono">{gap.code}</span>
                <span className={`text-xs font-semibold ${getRingChartColor(gap.gap_value)}`}>
                  {gap.gap_value > 0 ? '+' : ''}{gap.gap_value}
                </span>
              </div>
              <h3 className="text-sm text-white font-medium truncate">{gap.title}</h3>
              <div className="mt-2">
                <div className="w-full bg-slate-800 rounded-full h-1.5">
                  <div 
                    className={`h-1.5 rounded-full ${getRingChartColor(gap.gap_value).replace('text-', 'bg-')}`}
                    style={{ width: `${100 - Math.abs(gap.gap_value)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}