import React from 'react';

interface ProgressBarProps {
  progress: number;
  label?: string;
  // State-based variants from design system
  variant?: 'success' | 'review' | 'pending' | 'rejected' | 'error';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Hairline progress: a single square track, no glow.
 */
export function ProgressBar({
  progress,
  label,
  variant = 'pending',
  size = 'md',
  className = ''
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, progress));

  const sizeStyles = {
    sm: 'h-1 text-[12px]',
    md: 'h-1.5 text-[12px]',
    lg: 'h-2 text-[13px]'
  };

  const baseStyles = 'flex w-full flex-col gap-1.5';

  const bgStyles = 'overflow-hidden bg-hover';
  const progressBarStyles = 'h-full transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';

  const variantColors = {
    success: 'bg-emerald-500',
    review: 'text-muted',
    pending: 'bg-white',
    rejected: 'text-secondary',
    error: 'text-secondary'
  };

  const progressColor = variantColors[variant] || 'bg-white';

  return (
    <div className={`${baseStyles} ${className}`}>
      {label && (
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-secondary">{label}</span>
          <span className="font-mono text-primary">{clamped}%</span>
        </div>
      )}
      <div className={`${bgStyles} ${sizeStyles[size]}`}>
        <div
          className={`${progressBarStyles} ${progressColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
