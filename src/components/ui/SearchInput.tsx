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
 * Editorial: transparent field, hairline rule, focus turns the rule white.
 */
export function SearchInput({
  shortcutHint,
  className = '',
  ...props
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888888]" />
      <input
        type="search"
        {...props}
        className="w-full border border-[#e2e8f0] bg-transparent py-2 pl-9 pr-3 text-sm text-[#1a1a1a] placeholder:text-[#929292] transition-colors duration-300 focus:border-[#10b981] focus:outline-none"
      />
      {shortcutHint && (
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 border border-[#e2e8f0] px-1.5 py-0.5 font-mono text-[10px] text-[#888888]">
          {shortcutHint}
        </kbd>
      )}
    </div>
  );
}
