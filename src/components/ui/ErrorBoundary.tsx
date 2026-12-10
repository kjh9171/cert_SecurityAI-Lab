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
        <div className="flex min-h-screen items-center justify-center bg-[#f5f6f7] p-8 text-[#1a1a1a]">
          <div className="w-full max-w-md border border-[#e5e7eb] bg-white p-8 text-center break-keep">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center border border-[#dc2626]/30 text-[#dc2626]">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
            <h2 className="text-lg font-medium tracking-[-0.02em]">일시적인 오류가 발생했습니다</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6b6b6b]">페이지를 새로고침하거나 다시 시도해주세요.</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 border border-[#d1d5db] px-5 py-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#4a4a4a] transition-colors duration-300 hover:border-[#03c75a] hover:text-[#03c75a]"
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
