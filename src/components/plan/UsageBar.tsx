"use client";

import React from 'react';

interface UsageBarProps {
  used: number;
  max: number;
  label: string;
}

export function UsageBar({ used, max, label }: UsageBarProps) {
  const percentage = Math.min(100, (used / max) * 100);
  const isAtLimit = used >= max;

  return (
    <div className="border border-[#e2e8f0] bg-white p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-medium text-[#1a1a1a]">{label}</h3>
        <span className="font-mono text-[10px] text-[#7d7d7d]">
          {used} / {max}
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden bg-[#ececec]">
        <div 
          className={`h-full transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${isAtLimit ? 'bg-[#dc2626]' : 'bg-[#8c8c8c]'}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.08em] text-[#929292]">
        {isAtLimit ? '한도 초과' : `${Math.round(percentage)}% 사용 중`}
      </p>

      {isAtLimit && (
        <div className="mt-3 border border-[#dc2626]/30 p-2">
          <p className="text-center text-[10px] text-[#dc2626]">
            더 많은 기능을 사용하려면{' '}
             <a href="/pricing" className="font-medium text-[#1a1a1a] underline transition-colors duration-300 hover:text-[#10b981]/70">플랜 업그레이드</a>
          </p>
        </div>
      )}
    </div>
  );
}
