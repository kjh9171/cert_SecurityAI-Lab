'use client';

import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Slash, HelpCircle } from 'lucide-react';

interface ComplianceItem {
  id: string;
  gap: { status: string } | null;
}

interface StatCardsProps {
  items: ComplianceItem[];
}

const statusConfig = {
  Y: { color: 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/30', icon: CheckCircle, label: '이행 완료 (Y)' },
  P: { color: 'text-amber-400 bg-amber-500/10 border border-amber-500/30', icon: AlertTriangle, label: '부분 결여 (P)' },
  N: { color: 'text-red-400 bg-red-500/10 border border-red-500/30', icon: XCircle, label: '미이행 (N)' },
  NA: { color: 'text-slate-400 bg-slate-500/10 border border-slate-500/30', icon: Slash, label: '해당없음 (NA)' },
  '-': { color: 'text-[--accent-cyan] bg-[--accent-cyan]/10 border border-[--accent-cyan]/30', icon: HelpCircle, label: '미평가' },
};

export function StatCards({ items }: StatCardsProps) {
  const countY = items.filter(i => i.gap?.status === 'Y').length;
  const countP = items.filter(i => i.gap?.status === 'P').length;
  const countN = items.filter(i => i.gap?.status === 'N').length;
  const countNA = items.filter(i => i.gap?.status === 'NA').length;
  const countUnassessed = items.length - countY - countP - countN - countNA;
  const assessed = countY + countP + countN + countNA;
  const score = assessed > 0 ? Math.round((countY / assessed) * 100) : 0;

  const cards = [
    { key: 'Y' as const, count: countY },
    { key: 'P' as const, count: countP },
    { key: 'N' as const, count: countN },
    { key: 'NA' as const, count: countNA },
    { key: '-' as const, count: countUnassessed },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {cards.map(({ key, count }) => {
        const config = statusConfig[key];
        const Icon = config.icon;
        return (
          <div
            key={key}
            className={`p-4 rounded-xl ${config.color} transition-all duration-200`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider">{config.label}</span>
              <Icon className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold">{count}</span>
              <span className="text-[10px] text-[--text-muted]">건</span>
            </div>
          </div>
        );
      })}
      {/* 종합 점수 카드 */}
      <div className="p-4 rounded-xl bg-[--accent-cyan]/10 border border-[--accent-cyan]/30 col-span-2 md:col-span-1">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[--accent-cyan]">종합 완수율</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-extrabold text-[--accent-cyan]">{score}</span>
          <span className="text-[10px] text-[--text-muted]">%</span>
        </div>
        <div className="mt-1 text-[9px] text-[--text-muted]">
          {assessed}/{items.length}개 평가완료
        </div>
      </div>
    </div>
  );
}
