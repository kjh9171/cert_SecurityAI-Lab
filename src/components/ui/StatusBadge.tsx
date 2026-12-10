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

export function StatusBadge({ status, showIcon = false, size = 'sm', className = '', ...props }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig['-'];
  const variant = config.variant ?? 'neutral';

  return (
    <Badge
      variant={variant}
      size={size}
      className={`cursor-default transition-colors duration-300 ${className}`}
      {...props}
    >
      {showIcon && config.icon}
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
    N: 'bg-[#dc2626]',
    NA: 'bg-[#cccccc]',
    '-': 'bg-[#dcdcdc]',
    completed: 'bg-emerald-400',
    in_progress: 'bg-amber-400',
    approved: 'bg-emerald-400',
    rejected: 'bg-[#dc2626]',
    submitted: 'bg-[#acacac]',
    draft: 'bg-[#dcdcdc]',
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

  const variantBorder: Record<string, string> = {
    low: 'border-emerald-500/30 text-emerald-600',
    medium: 'border-amber-500/30 text-amber-600',
    critical: 'border-[#dc2626]/40 text-[#dc2626]',
    neutral: 'border-[#d9dde3] text-[#666666]',
    high: 'border-amber-500/40 text-amber-600',
  };

  const isInteractive = typeof onClick === 'function';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!isInteractive}
      className={`
        inline-flex items-center gap-2 border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors duration-300
        ${variantBorder[variant]}
        ${isInteractive ? 'cursor-pointer hover:border-[#03c75a]/70 hover:text-[#03c75a]' : 'cursor-default'}
        ${className}
      `}
      aria-pressed={isInteractive ? undefined : false}
    >
      <span className="font-medium">{config.label}</span>
      {count !== undefined && (
        <span className="border border-[#d9dde3] px-1.5 py-0.5 text-[10px] font-medium text-[#555555]">
          {count}
        </span>
      )}
    </button>
  );
}
