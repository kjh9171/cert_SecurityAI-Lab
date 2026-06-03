import React, { forwardRef } from 'react';

export interface CardProps {
  variant?: 'default' | 'elevated' | 'outlined';
  size?: 'sm' | 'md' | 'lg';
  theme?: 'light' | 'dark';
  className?: string;
  onClick?: () => void;
  selected?: boolean;
  ariaLabel?: string;
  role?: 'button' | 'article' | 'region';
  children?: React.ReactNode;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ 
    variant = 'default', 
    size = 'md',
    theme = 'dark',
    className = '',
    children,
    onClick,
    selected = false,
    ariaLabel,
    role,
    ...props 
  }, ref) => {
    const baseStyles = "transition-all duration-200 focus-within:outline-none";
    
    const sizeStyles = {
      sm: "p-4 rounded-lg",
      md: "p-6 rounded-xl",
      lg: "p-8 rounded-2xl"
    };
    
    const themeStyles = {
      light: "bg-white text-gray-900",
      dark: "bg-[--bg-surface] text-[--text-primary]"
    };
    
    const variantStyles = {
      default: `border border-[--border-default] shadow-sm`,
      elevated: `bg-[--bg-elevated] border border-[--border-default] shadow-md hover:shadow-lg`,
      outlined: `border-2 border-[--accent-cyan]/30 bg-transparent hover:border-[--accent-cyan]/50`
    };
    
    const selectedBorder = selected 
      ? "ring-2 ring-[--accent-cyan] ring-offset-0" 
      : "";
    
    return (
      <div 
        ref={ref}
        className={`${baseStyles} ${sizeStyles[size]} ${themeStyles[theme]} ${variantStyles[variant]} ${selectedBorder} ${className}`}
        onClick={onClick}
        role={role}
        {...props}
      >
        {ariaLabel && <span className="sr-only">{ariaLabel}</span>}
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
