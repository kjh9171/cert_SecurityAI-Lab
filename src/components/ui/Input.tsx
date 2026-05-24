import React, { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  inputSize?: 'sm' | 'md' | 'lg';
}

export function Input({ 
  label, 
  error, 
  className = '', 
  disabled, 
  inputSize = 'md',
  ...props 
}: InputProps) {
  const sizeStyles = {
    sm: "h-9 px-3 text-sm rounded-md",
    md: "h-10 px-4 text-sm rounded-lg",
    lg: "h-11 px-6 text-base rounded-xl"
  };

  const baseStyles = "w-full flex-1 transition-all duration-200";
  
  const inputClasses = `${baseStyles} ${sizeStyles[inputSize]} bg-[--bg-surface] border border-[--border-default] 
    text-[--text-primary] placeholder:[--text-muted] 
    focus:border-[--accent-cyan] focus:ring-2 focus:ring-[--accent-cyan]/20 
    outline-none`;

  const errorBorder = error ? "border-[--accent-red] focus:border-[--accent-red]" : "";
  const disabledBg = disabled ? "bg-[--bg-surface]/50 cursor-not-allowed" : "";
  
  return (
    <div className={`w-full flex flex-col gap-1.5 ${className}`}>
      {label && <label className="text-sm font-medium text-[--text-secondary]">{label}</label>}
      <input 
        className={`${inputClasses} ${errorBorder} ${disabledBg}`}
        disabled={disabled}
        {...props}
      />
      {error && <span className="text-xs text-[--accent-red]">{error}</span>}
    </div>
  );
}
