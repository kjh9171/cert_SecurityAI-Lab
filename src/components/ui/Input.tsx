import React, { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = '', disabled, ...props }: InputProps) {
  const errorStyles = error ? "border-status-critical" : "border-gray-600 focus:border-brand-primary focus:border-2";
  const disabledStyles = disabled ? "bg-slate-800 cursor-not-allowed text-slate-500" : "bg-slate-900 text-white";

  return (
    <div className={`w-full flex flex-col gap-1 ${className}`}>
      {label && <label className="text-sm font-medium text-slate-300">{label}</label>}
      <input 
        className={`h-[44px] px-3 rounded-lg border border-slate-700 outline-none transition-all placeholder:text-slate-500 ${errorStyles} ${disabledStyles}`}
        disabled={disabled}
        {...props}
      />
      {error && <span className="text-xs text-status-critical">{error}</span>}
    </div>
  );
}
