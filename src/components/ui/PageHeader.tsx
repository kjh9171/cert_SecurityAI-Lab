'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';

export interface PageHeaderItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  /** 페이지 제목 */
  title: string;
  /** 제목 아래 설명 문구 */
  description?: string | React.ReactNode;
  /** 제목 위 작은 라벨 (예: "진단 · DIAGNOSIS") */
  eyebrow?: string;
  /** 브레드크럼 항목. 첫 항목은 보통 대시보드 */
  items?: PageHeaderItem[];
  /** 우측 액션 영역 (버튼 등) */
  actions?: React.ReactNode;
  /** 헤더 아래에 추가로 표시할 콘텐츠 */
  children?: React.ReactNode;
  className?: string;
}

/**
 * 공통 페이지 헤더 — 브레드크럼 + 제목 + 설명 + 액션을 일관된 간격/스타일로 표시합니다.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  items,
  actions,
  children,
  className = '',
}: PageHeaderProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {items && items.length > 0 && (
        <nav aria-label="브레드크럼" className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link
            href="/dashboard"
            className="flex items-center gap-1 hover:text-cyan-400 transition-colors shrink-0"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="sr-only">대시보드</span>
          </Link>
          {items.map((item, i) => {
            const isLast = i === items.length - 1;
            return (
              <React.Fragment key={`${item.label}-${i}`}>
                <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                {isLast || !item.href ? (
                  <span className="text-slate-300 font-medium truncate max-w-[220px]">
                    {item.label}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className="hover:text-cyan-400 transition-colors truncate max-w-[220px]"
                  >
                    {item.label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-400/90 mb-1.5">
              {eyebrow}
            </p>
          )}
          <h1 className="text-2xl lg:text-[1.7rem] font-bold tracking-tight text-white leading-tight">
            {title}
          </h1>
          {description && (
            <p className="mt-1.5 text-sm text-slate-400 leading-relaxed max-w-2xl">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>

      {children}
    </div>
  );
}
