import React from 'react';
import { colors } from './colors';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input: React.FC<InputProps> = ({
  error,
  className = '',
  style,
  ...props
}) => {
  return (
    <input
      style={{
        height: '44px',
        borderRadius: '6px',
        border: `1px solid ${error ? colors.critical : '#D1D5DB'}`,
        padding: '0 12px',
        fontSize: '16px',
        transition: 'border-color 0.2s',
        ...style,
      }}
      className={className}
      {...props}
    />
  );
};
