import React from 'react';
import { colors } from './colors';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '8px',
    fontWeight: 600,
    cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
    transition: 'all 0.2s',
    border: 'none',
    outline: 'none',
    minHeight: `${size === 'sm' ? '32px' : size === 'lg' ? '48px' : '44px'}`,
    padding: `16px ${size === 'sm' ? '12px' : size === 'lg' ? '24px' : '20px'}`,
    fontSize: `${size === 'sm' ? '14px' : size === 'lg' ? '18px' : '16px'}`,
  } as const;

  const variants = {
    primary: {
      backgroundColor: colors.brandPrimary,
      color: colors.white,
      '&:hover': { backgroundColor: '#2a4b79' },
      '&:active': { backgroundColor: '#152b4a' },
    },
    secondary: {
      backgroundColor: colors.neutralBackground,
      color: colors.brandPrimary,
      border: `1px solid ${colors.brandAccent}`,
      '&:hover': { backgroundColor: '#d0e8f7' },
    },
    danger: {
      backgroundColor: colors.critical,
      color: colors.white,
      '&:hover': { backgroundColor: '#b92426' },
    },
  } as const;

  return (
    <button
      className={className}
      style={{ ...baseStyles, ...variants[variant] }}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <span className="loading-spinner" />
          <span>처리 중...</span>
        </>
      ) : (
        children
      )}
    </button>
  );
};
