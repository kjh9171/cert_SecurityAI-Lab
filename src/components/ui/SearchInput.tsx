'use client';

import React from 'react';
import { Search } from 'lucide-react';

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** 입력창 안에 단축키 힌트로 표시 */
  shortcutHint?: string;
  className?: string;
}

/**
 * 공통 검색 입력창.
 */
export function SearchInput({
  shortcutHint,
  className = '',
  ...props
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
      <input
        type="search"
        {...props}
        className="w-full rounded-xl border border-line bg-[#0D1321] pl-9 pr-3 py-2 text-sm text-slate-200 placeholder:text-slate-500 transition-colors focus:border-cyan-500/50 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
      />
      {shortcutHint && (
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-slate-700 bg-slate-800/60 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">
          {shortcutHint}
        </kbd>
      )}
    </div>
  );
}
