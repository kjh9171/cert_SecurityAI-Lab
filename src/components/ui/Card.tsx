import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  selected?: boolean;
}

export function Card({ children, className = '', onClick, selected }: CardProps) {
  const interactiveStyles = onClick ? "cursor-pointer hover:shadow-md transition-shadow" : "";
  const selectedStyles = selected ? "border-2 border-brand-primary" : "border border-gray-200";

  return (
    <div 
      className={`p-[24px] rounded-[12px] shadow-sm bg-white ${selectedStyles} ${interactiveStyles} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
