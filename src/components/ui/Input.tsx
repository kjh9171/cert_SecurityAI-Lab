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
    sm: "h-10 px-3 text-sm rounded-md",
    md: "h-12 px-4 text-base rounded-lg",
    lg: "h-14 px-6 text-base rounded-xl"
  };

  const baseStyles = "w-full flex-1 transition-all duration-200";
  
  const inputClasses = `${baseStyles} ${sizeStyles[inputSize]} bg-[#0F1629] border border-[rgba(0,212,255,0.15)] 
    text-white placeholder:text-slate-500
    focus:border-[#00D4FF] focus:ring-2 focus:ring-[#00D4FF]/20 
    outline-none`;

  const errorBorder = error ? "border-[#EF4444] focus:border-[#EF4444]" : "";
  const disabledBg = disabled ? "bg-[#0F1629]/50 cursor-not-allowed" : "";
  
  return (
    <div className={`w-full flex flex-col gap-1.5 ${className}`}>
      {label && <label className="text-sm font-medium text-slate-400">{label}</label>}
      <input 
        className={`${inputClasses} ${errorBorder} ${disabledBg}`}
        disabled={disabled}
        {...props}
      />
      {error && <span className="text-xs text-[#EF4444]">{error}</span>}
    </div>
  );
}
