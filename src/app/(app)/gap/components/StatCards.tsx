'use client';

import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Slash, HelpCircle, Award } from 'lucide-react';
import type { ComplianceItem, FilterStatus } from './types';

interface StatCardsProps {
  items: ComplianceItem[];
  activeFilter: FilterStatus;
  onFilterChange: (filter: FilterStatus) => void;
}

const STATUS_DOTS: Record<FilterStatus, string> = {
  Y: 'bg-emerald-400',
  P: 'bg-amber-400',
  N: 'bg-red-400',
  NA: 'bg-white/30',
  unassessed: 'bg-white/20',
  all: 'bg-white/40',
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
    <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
      {stats.map(({ key, count, Icon }) => {
        const isActive = activeFilter === key;
        return (
          <button
            key={key}
            onClick={() => handleClick(key)}
            className={`
              border p-4 text-left transition-colors duration-300
              ${isActive
                ? 'border-white/60 bg-white/[0.03]'
                : 'border-white/[0.08] bg-[#111114] hover:border-white/25'
              }
            `}
            aria-pressed={isActive}
            aria-label={`${STATUS_LABELS[key]} ${count}건 필터링`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white/35">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOTS[key]}`} aria-hidden />
                <span className="truncate">{STATUS_LABELS[key]}</span>
              </span>
              <Icon className="h-3.5 w-3.5 shrink-0 text-white/25" />
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-2xl font-semibold tabular-nums text-white/85">{count}</span>
              <span className="text-[10px] text-white/30">건</span>
            </div>
          </button>
        );
      })}

      {/* 종합 점수 카드 */}
      <div className="border border-white/[0.08] bg-[#111114] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/35">
            종합 완수율
          </span>
          <Award className="h-3.5 w-3.5 shrink-0 text-white/25" />
        </div>
        <div className="mt-3 flex items-baseline gap-1">
          <span className="text-2xl font-semibold tabular-nums text-white/85">{score}</span>
          <span className="text-[10px] text-white/30">%</span>
        </div>
        <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-white/25">
          {assessed}/{items.length}개 평가완료
        </div>
      </div>
    </div>
  );
}
