import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  selected?: boolean;
}

export function Card({ children, className = '', onClick, selected }: CardProps) {
  const baseStyles = "rounded-xl bg-white shadow-soft hover:shadow-medium transition-shadow duration-200";
  const borderStyle = selected ? "border-2 border-brand-primary" : "border border-gray-200";

  return (
    <div 
      className={`${baseStyles} ${borderStyle} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
