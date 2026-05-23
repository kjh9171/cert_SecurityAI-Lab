import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  level?: 'critical' | 'high' | 'medium' | 'low' | 'success' | 'warning' | 'neutral';
  className?: string;
}

export function Badge({ children, level = 'neutral', className = '' }: BadgeProps) {
  const colors: Record<string, string> = {
    critical: 'bg-red-900/30 text-red-300 border-red-700/50',
    high: 'bg-orange-900/30 text-orange-300 border-orange-700/50',
    medium: 'bg-yellow-900/30 text-yellow-300 border-yellow-700/50',
    low: 'bg-green-900/30 text-green-300 border-green-700/50',
    success: 'bg-emerald-900/30 text-emerald-300 border-emerald-700/50',
    warning: 'bg-amber-900/30 text-amber-300 border-amber-700/50',
    neutral: 'bg-slate-700 text-slate-300 border-slate-600'
  };

  return (
    <span className={`inline-flex items-center px-[10px] py-[6px] text-xs font-medium rounded-md border ${colors[level]} ${className}`}>
      {children}
    </span>
  );
}
