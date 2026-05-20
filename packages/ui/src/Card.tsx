import React from 'react';
import { colors } from './colors';

interface CardProps {
  children: React.ReactNode;
  title?: string;
  className?: string;
  hoverable?: boolean;
  selected?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  title,
  className = '',
  hoverable = false,
  selected = false,
}) => {
  const cardStyle: React.CSSProperties = {
    padding: '24px',
    borderRadius: '12px',
    backgroundColor: colors.white,
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    border: selected ? `2px solid ${colors.brandAccent}` : 'none',
    ...(hoverable && {
      transition: 'box-shadow 0.2s',
      boxShadow: hoverable ? '0 4px 16px rgba(0,0,0,0.12)' : '0 2px 8px rgba(0,0,0,0.08)',
    }),
  };

  return (
    <div style={cardStyle} className={className}>
      {title && (
        <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: 500, color: colors.brandPrimary }}>
          {title}
        </h3>
      )}
      {children}
    </div>
  );
};
