import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  // New state-based variants from design system
  variant?: 'success' | 'review' | 'pending' | 'rejected' | 'error' | 'enterprise';
  // Legacy severity levels (for backward compatibility)
  level?: 'critical' | 'high' | 'medium' | 'low' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Badge({ 
  children, 
  variant,
  level,
  size = 'md',
  className = '' 
}: BadgeProps) {
  // Size variants for padding and text size
  const sizeStyles = {
    sm: "text-xs px-2.5 py-1",
    md: "text-sm px-3 py-1.5",
    lg: "text-base px-4 py-2"
  };
  
  // Map legacy level to new variant
  const getVariantFromLevel = (l: string | undefined): typeof variant => {
    switch (l) {
      case 'low': return 'success';
      case 'medium': return 'review';
      case 'high': 
      case 'critical': return 'error';
      default: return 'pending';
    }
  };
  
  // Use variant if provided, otherwise map from level
  const effectiveVariant = variant ?? getVariantFromLevel(level);
  
  // Variant styles using CSS variables from design system
  const variantStyles = {
    success: `bg-[--accent-green]/15 text-[--accent-green] border-[--accent-green]/30`,
    review: `bg-[--accent-blue]/15 text-[--accent-blue] border-[--accent-blue]/30`,
    pending: `bg-[--bg-surface]/15 text-[--text-secondary] border-[--border-default]/30`,
    rejected: `bg-[--accent-red]/15 text-[--accent-red] border-[--accent-red]/30`,
    error: `bg-[--accent-red]/15 text-[--accent-red] border-[--accent-red]/30`,
    enterprise: `bg-[--accent-purple]/15 text-[--accent-purple] border-[--accent-purple]/30`
  };
  
  // Rounded-full for badges as per design system
  const baseStyles = "inline-flex items-center transition-colors duration-200 rounded-full";
  
  return (
    <span className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[effectiveVariant || 'pending']} ${className}`}>
      {children}
    </span>
  );
}
