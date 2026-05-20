import React from 'react';
import { colors } from './colors';

type Severity = 'critical' | 'high' | 'medium' | 'low' | 'neutral';

interface BadgeProps {
  severity?: Severity;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  severity = 'neutral',
  children,
  className = '',
}) => {
  const severityColors = {
    critical: colors.critical,
    high: colors.high,
    medium: colors.medium,
    low: colors.low,
    neutral: colors.textSecondary,
  };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '20px',
        padding: '0 10px',
        borderRadius: '10px',
        fontSize: '12px',
        fontWeight: 600,
        backgroundColor: severityColors[severity],
        color: colors.white,
      }}
      className={className}
    >
      {children}
    </span>
  );
};
