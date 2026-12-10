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
 * 데이터가 없을 때의 안내. 아이콘은 박스 없이, 텍스트는 담백하게.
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
        <div className={`mb-4 text-[#929292] ${compact ? 'scale-90' : ''}`}>{icon}</div>
      )}
      <p className={`text-[#505050] ${compact ? 'text-[12px]' : 'text-[13px]'}`}>{title}</p>
      {description && (
        <p className={`mt-1.5 max-w-md leading-relaxed text-[#888888] ${compact ? 'text-[11px]' : 'text-[12px]'}`}>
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
