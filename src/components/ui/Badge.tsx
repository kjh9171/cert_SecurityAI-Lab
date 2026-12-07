import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'critical' | 'high' | 'medium' | 'low' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Square, mono, low-saturation status marker. Colour is reserved for meaning.
 */
export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ children, variant = 'neutral', size = 'md', className = '', ...props }, ref) => {
    const sizeStyles = {
      sm: 'text-[10px] px-1.5 py-0.5',
      md: 'text-[11px] px-2 py-0.5',
      lg: 'text-[12px] px-2.5 py-1',
    };

    const variantStyles = {
      critical: 'border-[#e5484d]/40 bg-[#e5484d]/10 text-[#f87171]',
      high: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
      medium: 'border-yellow-500/30 bg-yellow-500/[0.07] text-yellow-300',
      low: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
      neutral: 'border-white/15 bg-white/[0.03] text-white/60',
    };

    const baseStyles =
      'inline-flex items-center gap-1 border font-mono uppercase tracking-[0.08em] transition-colors duration-200';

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
