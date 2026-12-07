import React from 'react';

type PlanType = 'FREE' | 'PRO' | 'ENTERPRISE';

interface PlanBadgeProps {
  plan: PlanType;
  compact?: boolean;
}

const PLAN_STYLES: Record<PlanType, string> = {
  FREE: 'border-white/10 text-white/35',
  PRO: 'border-white/25 text-white/75',
  ENTERPRISE: 'border-white/40 text-[#ededef]',
};

export function PlanBadge({ plan, compact = false }: PlanBadgeProps) {
  const style = PLAN_STYLES[plan];

  if (compact) {
    return (
      <span className={`inline-flex items-center border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] ${style}`}>
        {plan}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] ${style}`}>
      {plan}
    </span>
  );
}
