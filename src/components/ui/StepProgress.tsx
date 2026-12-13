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
 * Editorial: square indices, hairline connectors, monochrome.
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
    <ol className={`flex w-full items-start ${className}`}>
      {steps.map((label, i) => {
        const isDone = done.has(i) && i !== current;
        const isCurrent = i === current;
        const isLast = i === steps.length - 1;
        const clickable = !!onStepClick && (isDone || i <= current);

        const stepEl = (
          <span className="group flex flex-col items-center gap-2">
            <span
              className={[
                'flex h-8 w-8 shrink-0 items-center justify-center border font-mono text-xs transition-colors duration-300 sm:h-9 sm:w-9',
                isDone
                  ? 'border-hover text-secondary'
                  : isCurrent
                    ? 'text-accent text-accent text-white'
                    : 'border-default text-muted',
                clickable ? 'cursor-pointer' : 'cursor-default',
                clickable && !isCurrent ? 'group-hover:text-accent/70 group-hover:text-accent' : '',
              ].join(' ')}
            >
              {isDone ? <Check className="h-4 w-4" strokeWidth={2.5} /> : i + 1}
            </span>
            <span
              className={`hidden max-w-[10rem] break-keep text-center text-[12px] font-medium leading-tight sm:block ${
                isCurrent
                  ? 'text-primary'
                  : isDone
                    ? 'text-secondary'
                    : 'text-muted'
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
              <div className="flex min-w-[16px] flex-1 items-center px-2 pt-4">
                <div className="relative h-px w-full overflow-hidden bg-hover">
                  <div
                    className="absolute inset-y-0 left-0 text-accent transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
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
