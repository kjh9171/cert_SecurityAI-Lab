import React, { useEffect } from 'react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose?: () => void;
}

export const Toast: React.FC<ToastProps> = ({
  message,
  type = 'info',
  onClose,
}) => {
  const colorsMap = {
    success: '#22C55E',
    error: '#DC2626',
    info: '#00B4D8',
  };

  useEffect(() => {
    if (onClose) {
      const timer = setTimeout(onClose, 3000);
      return () => clearTimeout(timer);
    }
  }, [onClose]);

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        padding: '16px 24px',
        borderRadius: '8px',
        backgroundColor: '#FFFFFF',
        boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
        color: '#1A1A2E',
        fontSize: '14px',
        fontWeight: 500,
        zIndex: 9999,
        borderLeft: `4px solid ${colorsMap[type]}`,
      }}
    >
      {message}
    </div>
  );
};
