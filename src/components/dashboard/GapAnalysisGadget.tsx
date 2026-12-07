import React from 'react';
import { GapAnalysis as GapAnalysisType } from '@/types/dashboard';

interface GapAnalysisGadgetProps {
  gaps: GapAnalysisType[];
  dangerousOverconfidence: GapAnalysisType[];
}

export function GapAnalysisGadget({ gaps, dangerousOverconfidence }: GapAnalysisGadgetProps) {
  const getRingChartColor = (gapValue: number) => {
    if (Math.abs(gapValue) > 20) return 'text-white/80';
    if (Math.abs(gapValue) > 10) return 'text-white/50';
    return 'text-white/30';
  };

  return (
    <div className="overflow-hidden border border-white/[0.08] bg-[#111114]">
      <div className="border-b border-white/[0.08] px-6 py-4">
        <h2 className="text-sm font-medium tracking-[-0.01em] text-[#ededef]">갭분석 모니터링</h2>
      </div>

      <div className="space-y-4 p-6">
        {dangerousOverconfidence.length > 0 && (
          <div className="border border-[#e5484d]/30 bg-[#e5484d]/[0.05] p-4">
            <div className="mb-2 flex items-center space-x-2">
              <div className="h-1.5 w-1.5 rounded-full bg-[#e5484d]" />
              <span className="text-sm font-medium text-[#f87171]">위험 과신 상태 자산</span>
            </div>
            <div className="space-y-2">
              {dangerousOverconfidence.slice(0, 3).map((gap) => (
                <div key={gap.id} className="flex items-center justify-between text-xs">
                  <span className="truncate text-white/50">{gap.title}</span>
                  <span className="ml-2 font-mono text-[#f87171]">갭: {gap.gap_value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {gaps.slice(0, 6).map((gap) => (
            <div key={gap.id} className="border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-white/30">{gap.code}</span>
                <span className={`font-mono text-xs ${getRingChartColor(gap.gap_value)}`}>
                  {gap.gap_value > 0 ? '+' : ''}{gap.gap_value}
                </span>
              </div>
              <h3 className="truncate text-sm font-medium text-[#ededef]">{gap.title}</h3>
              <div className="mt-2">
                <div className="h-1 w-full bg-white/10">
                  <div 
                    className={`h-1 ${getRingChartColor(gap.gap_value).replace('text-', 'bg-')}`}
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
