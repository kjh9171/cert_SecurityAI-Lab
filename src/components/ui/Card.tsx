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

/**
 * Flat editorial surface: hairline border, no shadow, no radius beyond 2px.
 */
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
    const baseStyles = 'transition-colors duration-300 focus-within:outline-none';

    const sizeStyles = {
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
    };

    const themeStyles = {
      light: 'bg-[#ecece8] text-[#0a0a0b]',
      dark: 'bg-white text-[#1a1a1a]',
    };

    const variantStyles = {
      default: 'border border-[#e5e7eb]',
      elevated: 'border border-[#e5e7eb] bg-[#f3f4f6]',
      outlined: 'border border-[#d1d5db] bg-transparent hover:border-[#03c75a]/60',
    };

    const selectedBorder = selected ? 'border-[#9ca3af]' : '';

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
