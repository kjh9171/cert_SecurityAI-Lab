'use client';

import React, { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  isLoading?: boolean;
}

export function Button({ variant = 'primary', isLoading, className = '', children, disabled, ...props }: ButtonProps) {
  const baseStyle = "h-[44px] px-[20px] rounded-[8px] font-medium transition-all duration-200 flex items-center justify-center gap-2";
  
  const variants = {
    primary: "bg-brand-primary text-white hover:bg-brand-primary/90 active:bg-brand-primary/85",
    secondary: "bg-slate-800 text-white hover:bg-slate-700 active:bg-slate-600",
    outline: "border border-brand-primary text-brand-primary hover:bg-brand-primary/10 active:bg-brand-primary/20",
    danger: "bg-status-danger text-white hover:bg-status-danger/90",
    ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  };
  
  const disabledStyle = (disabled || isLoading) ? "opacity-40 cursor-not-allowed pointer-events-none" : "";
  
  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${disabledStyle} ${className}`}
      disabled={disabled || isLoading}
      onClick={props.onClick}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {children}
    </button>
  );
}
