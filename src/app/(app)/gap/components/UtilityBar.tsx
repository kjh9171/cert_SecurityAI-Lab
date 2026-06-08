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
    <div className="sticky bottom-0 z-30 border-t border-cyan-500/20 bg-slate-900/95 backdrop-blur-sm shadow-[0_-4px_20px_rgba(0,0,0,0.3)]">
        <div className="flex items-center justify-between px-4 py-2.5 gap-2">
        {/* Left: Previous button */}
        <button
          onClick={onPrev}
          disabled={disabled || isFirst}
          className={`
            shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-200
            flex items-center gap-1
            ${isFirst
              ? 'text-slate-600 opacity-40 cursor-not-allowed'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700 hover:border-slate-500'
            }
          `}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">이전</span>
        </button>

        {/* Center: Progress indicator */}
        <div className="flex items-center gap-3 flex-1 min-w-0 justify-center">
          <div className="flex items-center gap-1.5 text-xs shrink-0">
            <span className="text-white font-bold">{currentIndex + 1}</span>
            <span className="text-slate-500">/</span>
            <span className="text-slate-400">{totalItems}</span>
          </div>
          <div className="hidden sm:flex gap-1 overflow-hidden">
            {Array.from({ length: Math.min(totalItems, 84) }).map((_, i) => (
              <div
                key={i}
                className={`
                  shrink-0 w-1.5 h-1.5 rounded-full transition-all duration-200
                  ${i === currentIndex ? 'bg-cyan-400 scale-125' : 'bg-slate-700'}
                `}
              />
            ))}
          </div>
        </div>

        {/* Right: Save + Next */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onSave}
            disabled={disabled || saving || !hasChanges}
            className={`
              px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-200
              flex items-center gap-1.5
              ${(!hasChanges || saving || disabled)
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/30 hover:shadow-lg hover:shadow-cyan-500/10'
              }
            `}
          >
            <Save className="w-3 h-3" />
            <span className="hidden sm:inline">{saving ? '저장 중...' : '저장'}</span>
          </button>
          <button
            onClick={onNext}
            disabled={disabled || isLast}
            className={`
              shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all duration-200
              flex items-center gap-1
              ${isLast
                ? 'text-slate-600 opacity-40 cursor-not-allowed'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700 hover:border-slate-500'
              }
            `}
          >
            <span className="hidden sm:inline">다음</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}