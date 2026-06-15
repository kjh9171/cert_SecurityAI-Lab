'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import toast from 'react-hot-toast';

interface ToastContextType {
  showToast: (message: string, type?: 'success' | 'warning' | 'danger' | 'info') => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const showToast = (message: string, type: 'success' | 'warning' | 'danger' | 'info' = 'success') => {
    switch (type) {
      case 'success':
        toast.success(message);
        break;
      case 'danger':
        toast.error(message);
        break;
      case 'warning':
        toast(message, { icon: '⚠️' });
        break;
      case 'info':
      default:
        toast(message);
        break;
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
