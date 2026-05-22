import React, { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  isLoading?: boolean;
}

export function Button({ variant = 'primary', isLoading, className = '', children, disabled, ...props }: ButtonProps) {
  const baseStyle = "h-[44px] px-[20px] rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 text-sm";
  
  const variants = {
    primary: "bg-gradient-to-r from-cyan-500 to-cyan-600 text-white hover:from-cyan-400 hover:to-cyan-500 active:from-cyan-600 active:to-cyan-700 shadow-[0_0_12px_rgba(6,182,212,0.25)]",
    secondary: "bg-slate-800 text-white hover:bg-slate-700 active:bg-slate-600 border border-white/10",
    outline: "border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10 active:bg-cyan-500/20",
    danger: "bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-400 hover:to-red-500",
    ghost: "text-slate-400 hover:bg-white/5 hover:text-white"
  };
  
  const disabledStyle = (disabled || isLoading) ? "opacity-40 cursor-not-allowed pointer-events-none" : "";
  
  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${disabledStyle} ${className}`}
      disabled={disabled || isLoading}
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
