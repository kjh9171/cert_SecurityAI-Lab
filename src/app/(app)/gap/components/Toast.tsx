'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'warning' | 'danger' | 'info';
}

interface ToastContextType {
  toasts: Toast[];
  showToast: (message: string, type?: Toast['type']) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: Toast['type'] = 'success') => {
    const id = Math.random().toString(36).substring(7);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => dismissToast(id), 3000);
  };

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2" role="region" aria-label="알림">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-2xl border backdrop-blur-md animate-slide-in ${
              toast.type === 'success' ? 'bg-brand-success/20 border-brand-success/30 text-brand-success' :
              toast.type === 'warning' ? 'bg-brand-warning/20 border-brand-warning/30 text-brand-warning' :
              toast.type === 'danger' ? 'bg-brand-danger/20 border-brand-danger/30 text-brand-danger' :
              'bg-brand-primary/20 border-brand-primary/30 text-brand-primary'
            }`}
            role="alert"
          >
            <span className={`w-2 h-2 rounded-full ${
              toast.type === 'success' ? 'bg-brand-success' :
              toast.type === 'warning' ? 'bg-brand-warning' :
              toast.type === 'danger' ? 'bg-brand-danger' : 'bg-brand-primary'
            }`} />
            <p className="text-sm font-medium">{toast.message}</p>
            <button
              onClick={() => dismissToast(toast.id)}
              className="ml-2 text-current opacity-60 hover:opacity-100"
              aria-label="닫기"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>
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