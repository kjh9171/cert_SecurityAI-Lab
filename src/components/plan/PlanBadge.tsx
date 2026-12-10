import React from 'react';

type PlanType = 'FREE' | 'PRO' | 'ENTERPRISE';

interface PlanBadgeProps {
  plan: PlanType;
  compact?: boolean;
}

const PLAN_STYLES: Record<PlanType, string> = {
  FREE: 'border-[#e2e8f0] text-[#7d7d7d]',
  PRO: 'border-[#c8c8c8] text-[#404040]',
  ENTERPRISE: 'border-[#b0b0b0] text-[#1a1a1a]',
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
