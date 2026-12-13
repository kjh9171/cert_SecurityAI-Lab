import React, { ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  isLoading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  className?: string;
}

/**
 * Editorial button: square edges, hairline borders, no glow or lift.
 * Solid primary inverts on hover; outline fills.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    variant = 'primary',
    isLoading = false,
    className = '',
    children,
    disabled,
    size = 'md',
    icon,
    ...props
  }, ref) => {
    const baseStyle =
      'inline-flex items-center justify-center gap-2 border font-medium leading-none transition-colors duration-300 ' +
      'focus:outline-none focus-visible:ring-1 focus-visible:text-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white';

    const sizeStyles = {
      sm: 'h-8 px-3 text-[12px]',
      md: 'h-10 px-5 text-[13px]',
      lg: 'h-12 px-7 text-[14px]',
    };

    const variants = {
      primary:
        'text-accent text-accent text-white hover:bg-transparent hover:text-accent',
      outline:
        'border-hover bg-transparent text-primary hover:text-accent hover:text-accent',
      ghost:
        'border-transparent bg-transparent text-secondary hover:bg-elevated hover:text-accent',
      danger:
        'text-secondary/40 bg-transparent text-secondary hover:text-crit hover:text-crit/10',
    };

    const disabledStyle = disabled || isLoading ? 'opacity-40 cursor-not-allowed pointer-events-none' : '';

    return (
      <button
        ref={ref}
        className={`${baseStyle} ${sizeStyles[size]} ${variants[variant]} ${disabledStyle} ${className}`}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <svg className="h-4 w-4 animate-spin text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        )}

        {!isLoading && icon && (
          <span className="flex-shrink-0">
            {typeof icon === 'string' ? <i className={icon} /> : icon}
          </span>
        )}

        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
