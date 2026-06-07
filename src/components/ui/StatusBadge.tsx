'use client';

import React from 'react';
import { Badge, BadgeProps } from './Badge';

type StatusType = 'Y' | 'P' | 'N' | 'NA' | '-' | 'completed' | 'in_progress' | 'approved' | 'rejected' | 'submitted' | 'draft';

interface StatusBadgeProps extends Omit<BadgeProps, 'variant' | 'children'> {
  status: StatusType;
  showIcon?: boolean;
}

const statusConfig: Record<StatusType, { variant: BadgeProps['variant']; label: string; icon?: React.ReactNode }> = {
  Y: { variant: 'low', label: '이행(Y)' },
  P: { variant: 'medium', label: '부분결여(P)' },
  N: { variant: 'critical', label: '미이행(N)' },
  NA: { variant: 'neutral', label: '해당없음(NA)' },
  '-': { variant: 'neutral', label: '미평가' },
  completed: { variant: 'low', label: '완료' },
  in_progress: { variant: 'medium', label: '진행중' },
  approved: { variant: 'low', label: '승인됨' },
  rejected: { variant: 'critical', label: '반려됨' },
  submitted: { variant: 'medium', label: '검토중' },
  draft: { variant: 'neutral', label: '임시저장' },
};

const glowStyles: Record<string, string> = {
  low: 'hover:shadow-[0_0_12px_rgba(16,185,129,0.4)]',
  medium: 'hover:shadow-[0_0_12px_rgba(245,158,11,0.4)]',
  critical: 'hover:shadow-[0_0_12px_rgba(239,68,68,0.4)]',
  neutral: 'hover:shadow-[0_0_12px_rgba(107,114,128,0.4)]',
  high: 'hover:shadow-[0_0_12px_rgba(249,115,22,0.4)]',
};

export function StatusBadge({ status, showIcon = false, size = 'sm', className = '', ...props }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig['-'];
  const variant = config.variant ?? 'neutral';

  return (
    <Badge
      variant={variant}
      size={size}
      className={`${glowStyles[variant] ?? ''} transition-all duration-200 cursor-default ${className}`}
      {...props}
    >
      {config.label}
    </Badge>
  );
}

interface StatusDotProps {
  status: StatusType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function StatusDot({ status, size = 'sm', className = '' }: StatusDotProps) {
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  };

  const colorClasses: Record<StatusType, string> = {
    Y: 'bg-emerald-400',
    P: 'bg-amber-400',
    N: 'bg-red-400',
    NA: 'bg-slate-500',
    '-': 'bg-slate-600',
    completed: 'bg-emerald-400',
    in_progress: 'bg-amber-400',
    approved: 'bg-emerald-400',
    rejected: 'bg-red-400',
    submitted: 'bg-blue-400',
    draft: 'bg-slate-500',
  };

  return (
    <span
      className={`inline-block rounded-full ${sizeClasses[size]} ${colorClasses[status] || colorClasses['-']} ${className}`}
      aria-label={statusConfig[status]?.label || status}
    />
  );
}

interface StatusChipProps {
  status: StatusType;
  count?: number;
  className?: string;
  onClick?: () => void;
}

export function StatusChip({ status, count, className = '', onClick }: StatusChipProps) {
  const config = statusConfig[status] || statusConfig['-'];
  const variant = config.variant ?? 'neutral';

  const variantBg: Record<string, string> = {
    low: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
    medium: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
    critical: 'bg-red-500/10 border-red-500/30 text-red-400',
    neutral: 'bg-slate-500/10 border-slate-500/30 text-slate-400',
    high: 'bg-orange-500/10 border-orange-500/30 text-orange-400',
  };

  const isInteractive = typeof onClick === 'function';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!isInteractive}
      className={`
        inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-medium text-sm transition-all duration-200
        ${variantBg[variant]}
        ${isInteractive ? 'hover:shadow-[0_0_15px_rgba(0,212,255,0.2)] hover:border-[--accent-cyan]/50 cursor-pointer' : 'cursor-default'}
        ${className}
      `}
      aria-pressed={isInteractive ? undefined : false}
    >
      <span className="font-semibold">{config.label}</span>
      {count !== undefined && (
        <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-bold text-xs">
          {count}
        </span>
      )}
    </button>
  );
}