'use client';

import React from 'react';
import { Check } from 'lucide-react';

interface StepProgressProps {
  /** 단계 이름 목록 */
  steps: string[];
  /** 현재 단계 인덱스 (0-based) */
  current: number;
  /** 완료된 단계 인덱스 (지정하지 않으면 current 이전 단계로 간주) */
  completed?: number[];
  /** 단계 클릭 시 이동 허용 */
  onStepClick?: (index: number) => void;
  className?: string;
}

/**
 * 가로형 단계 진행 표시기. 진단·보고서·갭분석 등 여러 단계로 이어지는 작업의 위치를 보여줍니다.
 */
export function StepProgress({
  steps,
  current,
  completed,
  onStepClick,
  className = '',
}: StepProgressProps) {
  const done = new Set(completed ?? []);
  // 명시적 completed가 없으면 current 이전 단계를 완료로 처리
  for (let i = 0; i < current; i += 1) done.add(i);

  return (
    <ol className={`flex items-start w-full ${className}`}>
      {steps.map((label, i) => {
        const isDone = done.has(i) && i !== current;
        const isCurrent = i === current;
        const isLast = i === steps.length - 1;
        const clickable = !!onStepClick && (isDone || i <= current);

        const stepEl = (
          <span className="flex flex-col items-center gap-2 group">
            <span
              className={[
                'flex items-center justify-center w-9 h-9 rounded-full border text-xs font-bold transition-all duration-200 shrink-0',
                isDone
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                  : isCurrent
                    ? 'bg-cyan-500 border-cyan-400 text-[#080B11] shadow-[0_0_18px_rgba(6,182,212,0.45)]'
                    : 'bg-[#0D1321] border-slate-700 text-slate-500',
                clickable ? 'cursor-pointer' : 'cursor-default',
                clickable && !isCurrent ? 'group-hover:border-cyan-500/50 group-hover:bg-cyan-500/10' : '',
              ].join(' ')}
            >
              {isDone ? <Check className="w-4 h-4" strokeWidth={3} /> : i + 1}
            </span>
            <span
              className={`hidden text-[11px] font-medium text-center leading-tight whitespace-nowrap sm:block ${
                isCurrent
                  ? 'text-white'
                  : isDone
                    ? 'text-cyan-300/80'
                    : 'text-slate-500'
              }`}
            >
              {label}
            </span>
          </span>
        );

        return (
          <li key={label} className={`flex items-start ${isLast ? '' : 'flex-1'}`}>
            <button
              type="button"
              disabled={!clickable}
              onClick={() => onStepClick?.(i)}
              className={clickable ? 'cursor-pointer' : 'cursor-default'}
              aria-current={isCurrent ? 'step' : undefined}
            >
              {stepEl}
            </button>
            {!isLast && (
              <div className="flex-1 flex items-center px-2 pt-4 min-w-[24px]">
                <div className="h-px w-full bg-slate-800 relative overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-cyan-500/60 transition-all duration-500"
                    style={{ width: isDone || i < current ? '100%' : '0%' }}
                  />
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
