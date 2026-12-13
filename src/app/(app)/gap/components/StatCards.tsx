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
  NA: 'bg-[#cccccc]',
  unassessed: 'bg-[#dcdcdc]',
  all: 'bg-[#bcbcbc]',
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
                ? 'border-[#9ca3af] bg-[#f7f7f7]'
                : 'border-[#e2e8f0] bg-white hover:border-[#10b981]/50'
              }
            `}
            aria-pressed={isActive}
            aria-label={`${STATUS_LABELS[key]} ${count}건 필터링`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-[#7d7d7d]">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOTS[key]}`} aria-hidden />
                <span className="truncate">{STATUS_LABELS[key]}</span>
              </span>
              <Icon className="h-3.5 w-3.5 shrink-0 text-[#929292]" />
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-2xl font-semibold tabular-nums text-[#333333]">{count}</span>
              <span className="text-[12px] text-[#888888]">건</span>
            </div>
          </button>
        );
      })}

      {/* 종합 점수 카드 */}
      <div className="border border-[#e2e8f0] bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#7d7d7d]">
            종합 완수율
          </span>
          <Award className="h-3.5 w-3.5 shrink-0 text-[#929292]" />
        </div>
        <div className="mt-3 flex items-baseline gap-1">
          <span className="text-2xl font-semibold tabular-nums text-[#333333]">{score}</span>
          <span className="text-[12px] text-[#888888]">%</span>
        </div>
        <div className="mt-1 font-mono text-[12px] uppercase tracking-[0.1em] text-[#929292]">
          {assessed}/{items.length}개 평가완료
        </div>
      </div>
    </div>
  );
}
