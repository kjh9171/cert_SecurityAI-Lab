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
    <div className="sticky bottom-0 z-30 border-t border-white/[0.08] bg-[#09090b]/95 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        {/* Left: Previous button */}
        <button
          onClick={onPrev}
          disabled={disabled || isFirst}
          className={`
            flex shrink-0 items-center gap-1 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors duration-300
            ${isFirst
              ? 'cursor-not-allowed border-transparent text-white/20'
              : 'border-white/[0.12] text-white/60 hover:border-white/35 hover:text-white'
            }
          `}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">이전</span>
        </button>

        {/* Center: Progress indicator */}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-3">
          <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] tabular-nums">
            <span className="text-white/85">{currentIndex + 1}</span>
            <span className="text-white/25">/</span>
            <span className="text-white/35">{totalItems}</span>
          </div>
          <div className="hidden gap-1 overflow-hidden sm:flex">
            {Array.from({ length: Math.min(totalItems, 84) }).map((_, i) => (
              <div
                key={i}
                className={`
                  h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300
                  ${i === currentIndex ? 'bg-white' : 'bg-white/15'}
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
                ? 'cursor-not-allowed border-transparent text-white/20'
                : 'border-white/40 text-white hover:border-white hover:bg-white hover:text-[#09090b]'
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
                ? 'cursor-not-allowed border-transparent text-white/20'
                : 'border-white/[0.12] text-white/60 hover:border-white/35 hover:text-white'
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
