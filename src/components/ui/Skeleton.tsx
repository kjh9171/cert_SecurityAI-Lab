'use client';

import React from 'react';

interface SkeletonProps {
  className?: string;
}

/** 로딩 중 표시할 기본 스켈레톤 블록. */
export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`skeleton rounded-lg ${className}`} aria-hidden="true" />;
}

interface SkeletonCardProps {
  lines?: number;
  className?: string;
}

/** 카드 형태의 스켈레톤 플레이스홀더. */
export function SkeletonCard({ lines = 3, className = '' }: SkeletonCardProps) {
  return (
    <div
      className={`rounded-2xl border border-line bg-[#0D1321] p-5 ${className}`}
      aria-hidden="true"
    >
      <Skeleton className="h-3 w-24 mb-4" />
      <Skeleton className="h-8 w-32 mb-4" />
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className="h-2.5 w-full" />
        ))}
      </div>
    </div>
  );
}
