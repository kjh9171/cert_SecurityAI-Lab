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
  critical: { bg: 'bg-crit/10', border: 'border-crit/30', text: 'text-crit', dot: 'bg-crit', icon: '🔴', bar: 'bg-crit' },
  high: { bg: 'bg-high/10', border: 'border-high/30', text: 'text-high', dot: 'bg-high', icon: '🟠', bar: 'bg-high' },
  medium: { bg: 'bg-med/10', border: 'border-med/30', text: 'text-med', dot: 'bg-med', icon: '🟡', bar: 'bg-med' },
  low: { bg: 'bg-low/10', border: 'border-low/30', text: 'text-low', dot: 'bg-low', icon: '🟢', bar: 'bg-low' },
};

export function SeverityStatCards({ stats }: { stats: SeverityStat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((stat) => {
        const config = severityConfig[stat.color];
        const hasDelta = stat.delta !== undefined;
        const deltaColor = stat.delta && stat.delta > 0 ? 'text-red-400' : 'text-emerald-400';
        const deltaIcon = stat.delta && stat.delta > 0 ? '↑' : '↓';
        return (
          <div
            key={stat.label}
            className={`${config.bg} ${config.border} border bg-[#111827] border-gray-800 rounded-xl h-28 p-4 shadow-sm hover:border-cyan-500/50 transition-all`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-base">{config.icon}</span>
                <div className="space-y-0.5">
                  <span className={`text-xs font-bold ${config.text} uppercase tracking-wide`}>{stat.label}</span>
                  <span className="text-[10px] text-t2/70 leading-none">{getSeverityDescription(stat.color)}</span>
                </div>
              </div>
              {hasDelta && (
                <span className={`text-[10px] font-mono font-bold ${deltaColor}`}>
                  {deltaIcon}{Math.abs(stat.delta!)}
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-t0 mb-1">{stat.count}</div>
            <div className="text-[10px] text-t2 leading-tight">
              조치 기한: <span className="text-t1 font-medium">{stat.deadline}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
