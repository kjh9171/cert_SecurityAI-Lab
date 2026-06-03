import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'critical' | 'high' | 'medium' | 'low' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ children, variant = 'neutral', size = 'md', className = '', ...props }, ref) => {
    const sizeStyles = {
      sm: "text-xs px-2.5 py-1",
      md: "text-sm px-3 py-1.5",
      lg: "text-base px-4 py-2"
    };

    const variantStyles = {
      critical: `bg-[--accent-red] text-white border border-[--accent-red]/50 shadow-sm`,
      high: `bg-orange-600 text-white border border-orange-700/50 shadow-sm`,
      medium: `bg-[--accent-yellow] text-[--text-primary] border border-[--accent-yellow]/50 shadow-sm`,
      low: `bg-[--accent-green] text-white border border-[--accent-green]/50 shadow-sm`,
      neutral: `bg-[--bg-surface] text-[--text-secondary] border border-[--border-default]/50`
    };

    const baseStyles = "inline-flex items-center transition-colors duration-200 rounded-full font-medium";

    return (
      <span 
        ref={ref}
        className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
        {...props}
      >
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';
