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
    sm: "h-10 px-3 text-sm",
    md: "h-12 px-4 text-base",
    lg: "h-14 px-5 text-base"
  };

  const baseStyles = "w-full border bg-transparent text-primary placeholder:text-muted transition-colors duration-300 focus:outline-none";
  
  const inputClasses = `${baseStyles} ${sizeStyles[inputSize]} border-default focus:text-accent`;

  const errorBorder = error ? "text-secondary focus:text-crit" : "";
  const disabledBg = disabled ? "cursor-not-allowed opacity-40" : "";
  
  return (
    <div className={`w-full flex flex-col gap-1.5 break-keep ${className}`}>
      {label && (
        <label className="font-mono text-[12px] uppercase tracking-[0.12em] text-secondary">
          {label}
        </label>
      )}
      <input 
        className={`${inputClasses} ${errorBorder} ${disabledBg}`}
        disabled={disabled}
        {...props}
      />
      {error && <span className="text-xs leading-relaxed text-secondary">{error}</span>}
    </div>
  );
}
