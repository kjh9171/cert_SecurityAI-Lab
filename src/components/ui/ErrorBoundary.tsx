'use client';
import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#09090B] p-8 text-[#ededef]">
          <div className="w-full max-w-md border border-white/[0.08] bg-[#111114] p-8 text-center break-keep">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center border border-[#e5484d]/30 text-[#f87171]">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
            <h2 className="text-lg font-medium tracking-[-0.02em]">일시적인 오류가 발생했습니다</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/45">페이지를 새로고침하거나 다시 시도해주세요.</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 border border-white/20 px-5 py-2 font-mono text-[11px] uppercase tracking-[0.1em] text-white/70 transition-colors duration-300 hover:border-white hover:text-white"
            >
              새로고침
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
