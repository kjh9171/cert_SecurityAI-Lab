'use client';

import React from 'react';

interface SeverityStat {
  label: string;
  count: number;
  deadline: string;
  color: 'critical' | 'high' | 'medium' | 'low';
  delta?: number;
}

const getSeverityDescription = (color: string) => {
  switch (color) {
    case 'critical': return '즉시 조치 필요';
    case 'high': return '당일 조치 대상';
    case 'medium': return '정기 점검 권고';
    case 'low': return '권고안 참고';
    default: return '';
  }
};

const severityConfig = {
  critical: { border: 'border-l-[#e5484d]', text: 'text-[#f87171]', dot: 'bg-[#e5484d]', bar: 'bg-[#e5484d]' },
  high: { border: 'border-l-amber-500', text: 'text-amber-400', dot: 'bg-amber-500', bar: 'bg-amber-500' },
  medium: { border: 'border-l-white/50', text: 'text-white/60', dot: 'bg-white/50', bar: 'bg-white/50' },
  low: { border: 'border-l-white/25', text: 'text-white/35', dot: 'bg-white/25', bar: 'bg-white/25' },
};

export function SeverityStatCards({ stats }: { stats: SeverityStat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((stat) => {
        const config = severityConfig[stat.color];
        const hasDelta = stat.delta !== undefined;
        const deltaColor = stat.delta && stat.delta > 0 ? 'text-[#f87171]' : 'text-emerald-400';
        const deltaIcon = stat.delta && stat.delta > 0 ? '↑' : '↓';
        return (
          <div
            key={stat.label}
            className={`h-28 border border-white/[0.08] border-l-2 bg-[#111114] p-4 transition-colors duration-300 hover:border-white/20 ${config.border}`}
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
                <div className="space-y-0.5">
                  <span className={`font-mono text-[10px] uppercase tracking-[0.1em] ${config.text}`}>{stat.label}</span>
                  <span className="block text-[10px] leading-none text-white/25">{getSeverityDescription(stat.color)}</span>
                </div>
              </div>
              {hasDelta && (
                <span className={`font-mono text-[10px] ${deltaColor}`}>
                  {deltaIcon}{Math.abs(stat.delta!)}
                </span>
              )}
            </div>
            <div className="mb-1 text-2xl font-medium tracking-[-0.02em] text-[#ededef]">{stat.count}</div>
            <div className="text-[10px] leading-tight text-white/30">
              조치 기한: <span className="text-white/55">{stat.deadline}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
