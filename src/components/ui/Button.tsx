import React, { ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  isLoading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  className?: string;
}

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
    const baseStyle = "flex items-center justify-center gap-2 transition-all duration-200 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[--accent-cyan] focus-visible:ring-offset-2";
    
    const sizeStyles = {
      sm: "h-9 px-3 text-sm rounded-md",
      md: "h-10 px-6 text-sm rounded-lg",
      lg: "h-11 px-8 text-base rounded-xl"
    };
    
    const variants = {
      primary: `bg-gradient-to-r from-[--accent-cyan] to-[--accent-blue] text-[--text-primary] 
        hover:from-[--accent-cyan-2] hover:to-[--accent-blue]/90 
        shadow-[0_0_20px_rgba(0,212,255,0.3)] hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]`,
      outline: `border border-[--accent-cyan] text-[--accent-cyan] 
        hover:bg-[--accent-cyan]/10 
        active:bg-[--accent-cyan]/20 
        bg-transparent`,
      ghost: `bg-transparent text-[--text-secondary] 
        hover:bg-[--bg-elevated] 
        hover:text-[--text-primary] 
        border border-transparent 
        hover:border-[--border-default]`,
      danger: `bg-[--accent-red]/20 text-[--accent-red] 
        hover:bg-[--accent-red]/40 
        border border-[--accent-red]/30 
        hover:border-[--accent-red]/60 
        bg-transparent`
    };
    
    const disabledStyle = (disabled || isLoading) 
      ? "opacity-50 cursor-not-allowed pointer-events-none" 
      : "";
    
    return (
      <button 
        ref={ref}
        className={`${baseStyle} ${sizeStyles[size]} ${variants[variant]} ${disabledStyle} ${className}`}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        )}
        
        {!isLoading && icon && (
          <span className="flex-shrink-0">
            {typeof icon === 'string' ? (
              <i className={icon} />
            ) : (
              icon
            )}
          </span>
        )}
        
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
