import React from 'react';

type PlanType = 'FREE' | 'PRO' | 'ENTERPRISE';

interface PlanBadgeProps {
  plan: PlanType;
  compact?: boolean;
}

const PLAN_STYLES: Record<PlanType, { bg: string; text: string; border: string }> = {
  FREE: { bg: 'bg-slate-700/50', text: 'text-slate-300', border: 'border-slate-600' },
  PRO: { bg: 'bg-cyan-900/50', text: 'text-cyan-400', border: 'border-cyan-700/50' },
  ENTERPRISE: { bg: 'bg-amber-900/50', text: 'text-amber-400', border: 'border-amber-700/50' },
};

export function PlanBadge({ plan, compact = false }: PlanBadgeProps) {
  const style = PLAN_STYLES[plan];

  if (compact) {
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${style.bg} ${style.text} ${style.border} border`}>
        {plan}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold ${style.bg} ${style.text} ${style.border} border`}>
      {plan}
    </span>
  );
}
