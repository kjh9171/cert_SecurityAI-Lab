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
  disabled,
  className = '',
  style,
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
  };

  const variants = {
    primary: {
      backgroundColor: colors.brandPrimary,
      color: colors.white,
    },
    secondary: {
      backgroundColor: colors.neutralBackground,
      color: colors.brandPrimary,
      border: `1px solid ${colors.brandAccent}`,
    },
    danger: {
      backgroundColor: colors.critical,
      color: colors.white,
    },
  };

  return (
    <button
      style={{ ...baseStyles, ...variants[variant], ...style }}
      className={className}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? '처리 중...' : children}
    </button>
  );
};
