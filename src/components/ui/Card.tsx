import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  selected?: boolean;
  variant?: 'default' | 'elevated' | 'hoverable' | 'glow';
  size?: 'base' | 'lg';
}

export function Card({ 
  children, 
  className = '', 
  onClick, 
  selected = false, 
  variant = 'default',
  size = 'base'
}: CardProps) {
  const baseStyles = "transition-all duration-200";
  
  const sizeStyles = {
    base: "p-6",
    lg: "p-8"
  };
  
  const radiusStyles = {
    base: "rounded-xl",
    lg: "rounded-2xl"
  };
  
  const variantStyles = {
    default: `bg-[--bg-surface] border border-[--border-default] shadow-card`,
    elevated: `bg-[--bg-elevated] border border-[--border-default] shadow-card`,
    hoverable: `bg-[--bg-surface] border border-[--border-default] hover:border-[--border-focus] hover:shadow-[0_0_20px_rgba(0,212,255,0.1)]`,
    glow: `bg-[--bg-surface] border border-[--accent-cyan]/20 shadow-glow`
  };
  
  const selectedBorder = selected ? "border-[--accent-cyan]" : "";
  
  return (
    <div 
      className={`${baseStyles} ${sizeStyles[size]} ${radiusStyles[size]} ${variantStyles[variant]} ${selectedBorder} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
