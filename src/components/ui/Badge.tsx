import React from 'react';

interface BadgeProps {
  level: 'critical' | 'high' | 'medium' | 'low' | 'neutral';
  children: React.ReactNode;
  className?: string;
}

export function Badge({ level, children, className = '' }: BadgeProps) {
  const colors = {
    critical: "bg-status-critical text-white",
    high: "bg-status-high text-white",
    medium: "bg-status-medium text-white",
    low: "bg-status-low text-white",
    neutral: "bg-neutral-400 text-white",
  };

  return (
    <span className={`inline-flex items-center justify-center h-[20px] px-2 text-[12px] font-bold rounded-[10px] ${colors[level]} ${className}`}>
      {children}
    </span>
  );
}
