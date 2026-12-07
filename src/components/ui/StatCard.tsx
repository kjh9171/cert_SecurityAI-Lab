'use client';

import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

type Tone = 'default' | 'critical' | 'warning' | 'success' | 'info' | 'accent';

const toneStyles: Record<Tone, { value: string; icon: string }> = {
  default: { value: 'text-[#ededef]', icon: 'text-white/40' },
  critical: { value: 'text-[#f87171]', icon: 'text-[#f87171]' },
  warning: { value: 'text-amber-400', icon: 'text-amber-400' },
  success: { value: 'text-emerald-400', icon: 'text-emerald-400' },
  info: { value: 'text-white/70', icon: 'text-white/50' },
  accent: { value: 'text-[#ededef]', icon: 'text-white/60' },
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
 * 수치/지표 카드. 플랫 서피스 + 헤어라인, 아이콘은 박스 없이 그대로.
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
        'border border-white/[0.08] bg-[#111114] p-4 transition-colors duration-300',
        interactive ? 'cursor-pointer hover:border-white/25' : '',
        className,
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">{label}</p>
        {icon && <span className={`shrink-0 ${t.icon}`}>{icon}</span>}
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-2">
        <span className={`text-[1.75rem] font-medium leading-none tracking-[-0.03em] ${t.value}`}>{value}</span>
        {delta && (
          <span className={`inline-flex items-center gap-0.5 font-mono text-[10px] ${positive ? 'text-emerald-400' : 'text-[#f87171]'}`}>
            {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {delta}
          </span>
        )}
      </div>

      {hint && <p className="mt-2 text-[11px] leading-relaxed text-white/30">{hint}</p>}
    </div>
  );
}
