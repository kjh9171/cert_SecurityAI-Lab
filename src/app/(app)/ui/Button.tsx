'use client';

import React, { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md';
  isLoading?: boolean;
}

export function Button({ variant = 'primary', size = 'md', isLoading, className = '', children, disabled, ...props }: ButtonProps) {
  const sizeStyles = {
    sm: "h-auto py-1 px-3 text-[10px]",
    md: "h-[44px] px-[20px]",
  };
  const baseStyle = "rounded-[8px] font-medium transition-all duration-200 flex items-center justify-center gap-2";
  
   const variants = {
     primary: "bg-cyan-600 text-white hover:bg-cyan-700 active:bg-cyan-800",
     secondary: "bg-slate-800 text-white hover:bg-slate-700 active:bg-slate-600",
     outline: "border border-cyan-500 text-cyan-400 hover:bg-cyan-500/10 active:bg-cyan-500/20",
     danger: "bg-red-600 text-white hover:bg-red-700 active:bg-red-800",
     ghost: "text-slate-300 hover:bg-slate-700 hover:text-white"
   };
  
  const disabledStyle = (disabled || isLoading) ? "opacity-40 cursor-not-allowed pointer-events-none" : "";
  
  return (
    <button 
      className={`${baseStyle} ${sizeStyles[size]} ${variants[variant]} ${disabledStyle} ${className}`}
      disabled={disabled || isLoading}
      onClick={props.onClick}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {children}
    </button>
  );
}
