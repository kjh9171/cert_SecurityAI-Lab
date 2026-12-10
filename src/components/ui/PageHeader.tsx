'use client';

import React from 'react';
import Link from '@/lib/router-link';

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
 * 공통 페이지 헤더 — 브레드크럼 + 제목 + 설명 + 액션.
 * Editorial: mono metadata, tight title, no decorative chrome.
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
        <nav aria-label="브레드크럼" className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">
          <Link href="/dashboard" className="transition-colors hover:text-[#10b981]">
            Dashboard
          </Link>
          {items.map((item, i) => {
            const isLast = i === items.length - 1;
            return (
              <React.Fragment key={`${item.label}-${i}`}>
                <span aria-hidden className="text-[#9c9c9c]">/</span>
                {isLast || !item.href ? (
                  <span className="max-w-[220px] truncate text-[#555555]">{item.label}</span>
                ) : (
                  <Link href={item.href} className="max-w-[220px] truncate transition-colors hover:text-[#10b981]">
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
            <p className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#737373]">
              <span aria-hidden className="inline-block h-[3px] w-[3px] bg-[#acacac]" />
              {eyebrow}
            </p>
          )}
          <h1 className="text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a] lg:text-[1.85rem]">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[#6b6b6b]">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {children}
    </div>
  );
}
