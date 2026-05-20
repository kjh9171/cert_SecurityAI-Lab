import React from 'react';
import { colors } from './colors';

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '64px 24px',
      }}
    >
      <div
        style={{
          width: '64px',
          height: '64px',
          margin: '0 auto 16px',
          borderRadius: '50%',
          backgroundColor: colors.neutralBackground,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 4v16m-8-8h16"
            stroke={colors.textSecondary}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      
      <h3 style={{ margin: '0 0 8px', fontSize: '18px', color: colors.textPrimary }}>
        {title}
      </h3>
      
      {description && (
        <p style={{ margin: '0 0 24px', fontSize: '14px', color: colors.textSecondary }}>
          {description}
        </p>
      )}
      
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          style={{
            padding: '12px 24px',
            borderRadius: '8px',
            backgroundColor: colors.brandPrimary,
            color: colors.white,
            fontSize: '14px',
            fontWeight: 600,
            border: 'none',
            cursor: 'pointer',
          }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
