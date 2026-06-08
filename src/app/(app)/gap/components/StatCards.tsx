'use client';

import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Slash, HelpCircle, Award } from 'lucide-react';
import type { ComplianceItem, FilterStatus } from './types';

interface StatCardsProps {
  items: ComplianceItem[];
  activeFilter: FilterStatus;
  onFilterChange: (filter: FilterStatus) => void;
}

const STATUS_ICONS = {
  Y: CheckCircle,
  P: AlertTriangle,
  N: XCircle,
  NA: Slash,
  unassessed: HelpCircle,
} as const;

const STATUS_COLORS: Record<FilterStatus, { bg: string; border: string; text: string }> = {
  Y: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400' },
  P: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400' },
  N: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400' },
  NA: { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400' },
  unassessed: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', text: 'text-cyan-400' },
  all: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', text: 'text-cyan-400' },
};

const STATUS_LABELS: Record<FilterStatus, string> = {
  Y: '이행 완료 (Y)',
  P: '부분 결여 (P)',
  N: '미이행 (N)',
  NA: '해당없음 (NA)',
  unassessed: '미평가',
  all: '전체',
};

export function StatCards({ items, activeFilter, onFilterChange }: StatCardsProps) {
  const countY = items.filter(i => i.gap?.status === 'Y').length;
  const countP = items.filter(i => i.gap?.status === 'P').length;
  const countN = items.filter(i => i.gap?.status === 'N').length;
  const countNA = items.filter(i => i.gap?.status === 'NA').length;
  const countUnassessed = items.length - countY - countP - countN - countNA;
  const assessed = countY + countP + countN + countNA;
  const score = assessed > 0 ? Math.round((countY / assessed) * 100) : 0;

  const stats: Array<{ key: FilterStatus; count: number; Icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'Y', count: countY, Icon: CheckCircle },
    { key: 'P', count: countP, Icon: AlertTriangle },
    { key: 'N', count: countN, Icon: XCircle },
    { key: 'NA', count: countNA, Icon: Slash },
    { key: 'unassessed', count: countUnassessed, Icon: HelpCircle },
  ];

  const handleClick = (filter: FilterStatus) => {
    onFilterChange(activeFilter === filter ? 'all' : filter);
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
      {stats.map(({ key, count, Icon }) => {
        const colors = STATUS_COLORS[key];
        const isActive = activeFilter === key;
        return (
          <button
            key={key}
            onClick={() => handleClick(key)}
            className={`
              p-4 rounded-xl transition-all duration-200
              ${colors.bg} ${colors.border} ${colors.text}
              ${isActive ? 'ring-2 ring-cyan-400 scale-[1.02] shadow-lg shadow-cyan-500/20' : 'hover:shadow-md hover:border-cyan-500/50'}
              flex flex-col items-center gap-2
            `}
            aria-pressed={isActive}
            aria-label={`${STATUS_LABELS[key]} ${count}건 필터링`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                {STATUS_LABELS[key]}
              </span>
              <Icon className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-1 w-full justify-center">
              <span className="text-2xl font-extrabold">{count}</span>
              <span className="text-[10px] opacity-70">건</span>
            </div>
          </button>
        );
      })}

      {/* 종합 점수 카드 */}
      <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 col-span-2 md:col-span-1">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1">
            <Award className="w-3 h-3" />
            종합 완수율
          </span>
        </div>
        <div className="flex items-baseline gap-1 justify-center">
          <span className="text-3xl font-extrabold text-cyan-400">{score}</span>
          <span className="text-[10px] text-slate-400">%</span>
        </div>
        <div className="mt-1 text-[9px] text-slate-500 text-center">
          {assessed}/{items.length}개 평가완료
        </div>
      </div>
    </div>
  );
}