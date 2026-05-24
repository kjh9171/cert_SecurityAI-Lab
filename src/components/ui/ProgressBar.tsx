import React from 'react';

interface ProgressBarProps {
  progress: number;
  label?: string;
  // State-based variants from design system
  variant?: 'success' | 'review' | 'pending' | 'rejected' | 'error';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function ProgressBar({ 
  progress, 
  label, 
  variant = 'pending', 
  size = 'md',
  className = '' 
}: ProgressBarProps) {
  const sizeStyles = {
    sm: "h-1.5 text-xs",
    md: "h-2.5 text-sm",
    lg: "h-3.5 text-base"
  };

  const baseStyles = "w-full flex flex-col gap-1.5 transition-all duration-200";
  
  const labelStyles = "flex justify-between";
  
  const progressTextStyles = "font-medium";
  
  const bgStyles = "bg-[--bg-surface]/20 rounded-full overflow-hidden";
  const progressBarStyles = "h-full rounded-full transition-all duration-300";
  
  const variantColors = {
    success: `bg-[--accent-green]`,
    review: `bg-[--accent-blue]`,
    pending: `bg-[--accent-cyan]`,
    rejected: `bg-[--accent-red]`,
    error: `bg-[--accent-red]`
  };
  
  const progressColor = variantColors[variant] || `bg-[--accent-cyan]`;

  return (
    <div className={`${baseStyles} ${className}`}>
      {label && (
        <div className={labelStyles}>
          <span className="text-[--text-secondary]">{label}</span>
          <span className={`${progressTextStyles} text-[--text-primary]`}>{progress}%</span>
        </div>
      )}
      <div className={`${bgStyles} ${sizeStyles[size]}`}>
        <div 
          className={`${progressBarStyles} ${sizeStyles[size]} ${progressColor}`} 
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    </div>
  );
}
