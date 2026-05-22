import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  level?: 'critical' | 'high' | 'medium' | 'low' | 'success' | 'warning' | 'neutral';
  className?: string;
}

export function Badge({ children, level = 'neutral', className = '' }: BadgeProps) {
  const colors: Record<string, string> = {
    critical: 'bg-red-50 text-red-700 border-red-200',
    high: 'bg-orange-50 text-orange-700 border-orange-200',
    medium: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    low: 'bg-green-50 text-green-700 border-green-200',
    success: 'bg-green-50 text-green-700 border-green-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200'
  };

  return (
    <span className={`inline-flex items-center px-[10px] py-[6px] text-xs font-medium rounded-md border ${colors[level]} ${className}`}>
      {children}
    </span>
  );
}
