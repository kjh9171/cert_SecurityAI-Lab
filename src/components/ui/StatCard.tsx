'use client';

import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

type Tone = 'default' | 'critical' | 'warning' | 'success' | 'info' | 'accent';

const toneStyles: Record<Tone, { icon: string; glow: string; value: string }> = {
  default: { icon: 'bg-slate-500/10 border-slate-500/20 text-slate-300', glow: '', value: 'text-white' },
  critical: { icon: 'bg-red-500/10 border-red-500/20 text-red-400', glow: 'shadow-[0_0_24px_rgba(239,68,68,0.12)]', value: 'text-red-400' },
  warning: { icon: 'bg-amber-500/10 border-amber-500/20 text-amber-400', glow: 'shadow-[0_0_24px_rgba(245,158,11,0.12)]', value: 'text-amber-400' },
  success: { icon: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400', glow: 'shadow-[0_0_24px_rgba(16,185,129,0.12)]', value: 'text-emerald-400' },
  info: { icon: 'bg-blue-500/10 border-blue-500/20 text-blue-400', glow: 'shadow-[0_0_24px_rgba(59,130,246,0.12)]', value: 'text-blue-400' },
  accent: { icon: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400', glow: 'shadow-[0_0_24px_rgba(6,182,212,0.12)]', value: 'text-cyan-400' },
};

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  /** 변화량 표시 (예: "+3건", "-2건") */
  delta?: string;
  /** delta가 긍정적인지 여부 */
  positive?: boolean;
  /** 보조 설명 */
  hint?: string;
  tone?: Tone;
  onClick?: () => void;
  className?: string;
}

/**
 * 수치/지표를 보여주는 공통 카드.
 */
export function StatCard({
  label,
  value,
  icon,
  delta,
  positive = true,
  hint,
  tone = 'default',
  onClick,
  className = '',
}: StatCardProps) {
  const t = toneStyles[tone];
  const interactive = !!onClick;

  return (
    <div
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick!();
              }
            }
          : undefined
      }
      className={[
        'rounded-2xl border border-line bg-[#0D1321] p-4 transition-all duration-200',
        interactive ? 'cursor-pointer hover:border-cyan-500/30 hover:bg-surface-hover hover:-translate-y-0.5' : '',
        t.glow,
        className,
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        {icon && (
          <span className={`flex items-center justify-center w-8 h-8 rounded-lg border shrink-0 ${t.icon}`}>
            {icon}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2 flex-wrap">
        <span className={`text-2xl font-bold tracking-tight ${t.value}`}>{value}</span>
        {delta && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
              positive ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {positive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {delta}
          </span>
        )}
      </div>

      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
