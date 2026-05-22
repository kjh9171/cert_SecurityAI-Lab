import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  level?: 'critical' | 'high' | 'medium' | 'low' | 'success' | 'warning' | 'neutral';
  className?: string;
}

export function Badge({ children, level = 'neutral', className = '' }: BadgeProps) {
  const colors: Record<string, string> = {
    critical: 'bg-red-500/10 text-red-400 border-red-500/20',
    high: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    medium: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    low: 'bg-green-500/10 text-green-400 border-green-500/20',
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    neutral: 'bg-slate-500/10 text-slate-300 border-slate-500/20'
  };

  return (
    <span className={`inline-flex items-center px-[10px] py-[5px] text-xs font-medium rounded-md border ${colors[level]} ${className}`}>
      {children}
    </span>
  );
}
