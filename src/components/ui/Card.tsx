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
      light: 'bg-hover text-primary',
      dark: 'bg-white text-primary',
    };

    const variantStyles = {
      default: 'border border-default',
      elevated: 'border border-default bg-elevated',
      outlined: 'border border-hover bg-transparent hover:text-accent/60',
    };

    const selectedBorder = selected ? 'text-accent' : '';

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
