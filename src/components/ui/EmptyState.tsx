'use client';

import React from 'react';

interface EmptyStateProps {
  /** 상단 아이콘 (24~32px 권장) */
  icon?: React.ReactNode;
  /** 메인 문구 */
  title: string;
  /** 보조 설명 */
  description?: string;
  /** 주 액션 (보통 버튼) */
  action?: React.ReactNode;
  /** 보조 액션 */
  secondaryAction?: React.ReactNode;
  /** 간결한 형태 (리스트 내부 등) */
  compact?: boolean;
  className?: string;
}

/**
 * 데이터가 없을 때 안내 문구와 다음 행동을 제시하는 공통 빈 상태 컴포넌트.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-8' : 'py-12'
      } ${className}`}
    >
      {icon && (
        <div
          className={`flex items-center justify-center rounded-2xl border mb-4 ${
            compact ? 'w-12 h-12 mb-3' : 'w-16 h-16 mb-5'
          } bg-cyan-500/10 border-cyan-500/15 text-cyan-400`}
        >
          {icon}
        </div>
      )}
      <p className={`font-semibold text-slate-200 ${compact ? 'text-sm' : 'text-base'}`}>
        {title}
      </p>
      {description && (
        <p
          className={`text-slate-500 leading-relaxed max-w-md ${
            compact ? 'text-xs mt-1' : 'text-sm mt-1.5'
          }`}
        >
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className={`flex flex-wrap items-center justify-center gap-2 ${compact ? 'mt-3' : 'mt-5'}`}>
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
