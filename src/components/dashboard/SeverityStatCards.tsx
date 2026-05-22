'use client';

import React from 'react';

interface SeverityStat {
  label: string;
  count: number;
  deadline: string;
  color: 'critical' | 'high' | 'medium' | 'low';
  delta?: number;
}

const severityConfig = {
  critical: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400', dot: 'bg-red-500', icon: '🔴', bar: 'bg-red-500' },
  high: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400', dot: 'bg-orange-500', icon: '🟠', bar: 'bg-orange-500' },
  medium: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400', dot: 'bg-yellow-500', icon: '🟡', bar: 'bg-yellow-500' },
  low: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', dot: 'bg-emerald-500', icon: '🟢', bar: 'bg-emerald-500' },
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
            className={`${config.bg} ${config.border} border rounded-xl p-4 shadow-sm hover:shadow-md transition-all`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-base">{config.icon}</span>
                <span className={`text-xs font-bold ${config.text} uppercase tracking-wide`}>{stat.label}</span>
              </div>
              {hasDelta && (
                <span className={`text-[10px] font-mono font-bold ${deltaColor}`}>
                  {deltaIcon}{Math.abs(stat.delta!)}
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-white mb-1">{stat.count}</div>
            <div className="text-[10px] text-slate-500 leading-tight">
              조치 기한: <span className="text-slate-400 font-medium">{stat.deadline}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
