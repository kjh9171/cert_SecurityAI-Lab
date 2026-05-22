import React from 'react';

interface ProgressBarProps {
  progress: number;
  label?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  className?: string;
}

export function ProgressBar({ 
  progress, 
  label, 
  variant = 'default', 
  className = '' 
}: ProgressBarProps) {
  const getProgressColor = () => {
    switch (variant) {
      case 'success': return 'bg-brand-success';
      case 'warning': return 'bg-brand-warning';
      case 'danger': return 'bg-brand-danger';
      default: return 'brand-accent';
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="flex justify-between mb-1">
          <span className="text-sm font-medium text-neutral-textPrimary">{label}</span>
          <span className="text-sm font-medium text-brand-primary">{progress}%</span>
        </div>
      )}
      <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
        <div 
          className={`h-2.5 rounded-full transition-all duration-300 ${getProgressColor()}`} 
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    </div>
  );
}
