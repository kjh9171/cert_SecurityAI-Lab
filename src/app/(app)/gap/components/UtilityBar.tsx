'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, Save } from 'lucide-react';
import type { UtilityBarProps } from './types';

export function UtilityBar({
  currentIndex,
  totalItems,
  hasChanges,
  onPrev,
  onNext,
  onSave,
  saving = false,
  disabled = false,
}: UtilityBarProps) {
  const isFirst = currentIndex <= 0;
  const isLast = currentIndex >= totalItems - 1;

  return (
    <div className="sticky bottom-0 z-30 border-t border-[#e2e8f0] bg-white/95 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        {/* Left: Previous button */}
        <button
          onClick={onPrev}
          disabled={disabled || isFirst}
          className={`
            flex shrink-0 items-center gap-1 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors duration-300
            ${isFirst
              ? 'cursor-not-allowed border-transparent text-[#9c9c9c]'
              : 'border-[#e2e8f0] text-[#555555] hover:border-[#10b981]/60 hover:text-[#10b981]'
            }
          `}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">이전</span>
        </button>

        {/* Center: Progress indicator */}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-3">
          <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] tabular-nums">
            <span className="text-[#333333]">{currentIndex + 1}</span>
            <span className="text-[#929292]">/</span>
            <span className="text-[#7d7d7d]">{totalItems}</span>
          </div>
          <div className="hidden gap-1 overflow-hidden sm:flex">
            {Array.from({ length: Math.min(totalItems, 84) }).map((_, i) => (
              <div
                key={i}
                className={`
                  h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300
                  ${i === currentIndex ? 'bg-white' : 'bg-[#e5e5e5]'}
                `}
              />
            ))}
          </div>
        </div>

        {/* Right: Save + Next */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={onSave}
            disabled={disabled || saving || !hasChanges}
            className={`
              flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors duration-300
              ${(!hasChanges || saving || disabled)
                ? 'cursor-not-allowed border-transparent text-[#9c9c9c]'
                : 'border-[#b0b0b0] text-white hover:border-[#10b981] hover:bg-[#10b981] hover:text-[#10b981]'
              }
            `}
          >
            <Save className="h-3 w-3" />
            <span className="hidden sm:inline">{saving ? '저장 중...' : '저장'}</span>
          </button>
          <button
            onClick={onNext}
            disabled={disabled || isLast}
            className={`
              flex shrink-0 items-center gap-1 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors duration-300
              ${isLast
                ? 'cursor-not-allowed border-transparent text-[#9c9c9c]'
                : 'border-[#e2e8f0] text-[#555555] hover:border-[#10b981]/60 hover:text-[#10b981]'
              }
            `}
          >
            <span className="hidden sm:inline">다음</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
