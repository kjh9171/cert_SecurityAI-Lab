'use client';

import React from 'react';

interface SkeletonProps {
  className?: string;
}

/** 로딩 중 표시할 기본 스켈레톤 블록. */
export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

interface SkeletonCardProps {
  lines?: number;
  className?: string;
}

/** 카드 형태의 스켈레톤 플레이스홀더. */
export function SkeletonCard({ lines = 3, className = '' }: SkeletonCardProps) {
  return (
    <div className={`border border-white/[0.08] bg-[#111114] p-5 ${className}`} aria-hidden="true">
      <Skeleton className="mb-4 h-2.5 w-24" />
      <Skeleton className="mb-4 h-7 w-32" />
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className="h-2 w-full" />
        ))}
      </div>
    </div>
  );
}
