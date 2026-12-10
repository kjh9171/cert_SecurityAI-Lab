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
  critical: { border: 'border-l-[#e5484d]', text: 'text-[#dc2626]', dot: 'bg-[#dc2626]', bar: 'bg-[#dc2626]' },
  high: { border: 'border-l-amber-500', text: 'text-amber-600', dot: 'bg-amber-500', bar: 'bg-amber-500' },
  medium: { border: 'border-l-[#9ca3af]', text: 'text-[#555555]', dot: 'bg-[#acacac]', bar: 'bg-[#acacac]' },
  low: { border: 'border-l-[#d1d5db]', text: 'text-[#7d7d7d]', dot: 'bg-[#d4d4d4]', bar: 'bg-[#d4d4d4]' },
};

export function SeverityStatCards({ stats }: { stats: SeverityStat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((stat) => {
        const config = severityConfig[stat.color];
        const hasDelta = stat.delta !== undefined;
        const deltaColor = stat.delta && stat.delta > 0 ? 'text-[#dc2626]' : 'text-emerald-600';
        const deltaIcon = stat.delta && stat.delta > 0 ? '↑' : '↓';
        return (
          <div
            key={stat.label}
            className={`h-28 border border-[#e5e7eb] border-l-2 bg-white p-4 transition-colors duration-300 hover:border-[#03c75a]/40 ${config.border}`}
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
                <div className="space-y-0.5">
                  <span className={`font-mono text-[10px] uppercase tracking-[0.1em] ${config.text}`}>{stat.label}</span>
                  <span className="block text-[10px] leading-none text-[#929292]">{getSeverityDescription(stat.color)}</span>
                </div>
              </div>
              {hasDelta && (
                <span className={`font-mono text-[10px] ${deltaColor}`}>
                  {deltaIcon}{Math.abs(stat.delta!)}
                </span>
              )}
            </div>
            <div className="mb-1 text-2xl font-medium tracking-[-0.02em] text-[#1a1a1a]">{stat.count}</div>
            <div className="text-[10px] leading-tight text-[#888888]">
              조치 기한: <span className="text-[#5f5f5f]">{stat.deadline}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
