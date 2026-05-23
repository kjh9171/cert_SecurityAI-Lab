import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  selected?: boolean;
}

export function Card({ children, className = '', onClick, selected }: CardProps) {
  const baseStyles = "rounded-xl bg-slate-900/95 shadow-soft hover:shadow-medium transition-shadow duration-200 border border-slate-700";
  const borderStyle = selected ? "border-2 border-cyan-500" : "border border-slate-700";

  return (
    <div 
      className={`${baseStyles} ${borderStyle} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
