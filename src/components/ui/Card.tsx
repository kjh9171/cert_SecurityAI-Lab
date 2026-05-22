import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  selected?: boolean;
  variant?: 'default' | 'elevated' | 'glow';
}

export function Card({ children, className = '', onClick, selected, variant = 'default' }: CardProps) {
  const base = "rounded-xl transition-all duration-200";
  const variants = {
    default: "bg-surface border border-surface-border shadow-soft",
    elevated: "bg-surface-elevated border border-surface-border shadow-medium",
    glow: "bg-surface border border-cyan-500/20 shadow-glow",
  };
  const borderStyle = selected ? "ring-2 ring-brand-primary" : "";

  return (
    <div 
      className={`${base} ${variants[variant]} ${borderStyle} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
