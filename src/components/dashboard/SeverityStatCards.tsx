'use client';

import React from 'react';

interface SeverityStat {
  label: string;
  count: number;
  deadline: string;
  color: 'critical' | 'high' | 'medium' | 'low';
}

const severityConfig = {
  critical: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400', dot: 'bg-red-500', icon: '🔴' },
  high: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400', dot: 'bg-orange-500', icon: '🟠' },
  medium: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400', dot: 'bg-yellow-500', icon: '🟡' },
  low: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', dot: 'bg-emerald-500', icon: '🟢' },
};

export function SeverityStatCards({ stats }: { stats: SeverityStat[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const config = severityConfig[stat.color];
        return (
          <div
            key={stat.label}
            className={`${config.bg} ${config.border} border rounded-xl p-5 shadow-sm hover:shadow-md transition-all`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">{config.icon}</span>
                <span className={`text-sm font-semibold ${config.text}`}>{stat.label}</span>
              </div>
              <span className={`${config.dot} w-2 h-2 rounded-full animate-pulse`} />
            </div>
            <div className="text-3xl font-bold text-white mb-1">{stat.count}</div>
            <div className="text-xs text-slate-500">
              조치 기한: <span className="text-slate-400 font-medium">{stat.deadline}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
