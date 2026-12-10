"use client";

import React from 'react';
import { Button } from '@/components/ui/Button';

interface LockedFeatureProps {
  featureName: string;
  description: string;
  requiredPlan: 'PRO' | 'ENTERPRISE';
  compact?: boolean;
}

export function LockedFeature({ featureName, description, requiredPlan, compact = false }: LockedFeatureProps) {
  const planLabel = requiredPlan === 'PRO' ? 'Pro' : 'Enterprise';

  if (compact) {
    return (
      <div className="flex items-center justify-between border border-dashed border-[#d9dde3] p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center text-[#929292]">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-medium text-[#555555]">{featureName}</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.06em] text-[#929292]">{planLabel} 플랜 이용 시 사용 가능</p>
          </div>
        </div>
        <a href="/pricing" className="shrink-0 font-mono text-[9px] uppercase tracking-[0.08em] text-[#737373] underline transition-colors duration-300 hover:text-[#03c75a]">
          업그레이드 →
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col border border-[#e5e7eb] bg-white p-6 transition-colors duration-300 hover:border-[#03c75a]/50">
      <div className="mb-3 flex items-start justify-between">
        <h3 className="text-lg font-medium tracking-[-0.01em] text-[#1a1a1a]">{featureName}</h3>
        <svg className="h-6 w-6 flex-shrink-0 text-[#929292]" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>

      <p className="mb-6 flex-grow text-sm leading-relaxed text-[#7d7d7d]">{description}</p>

      <div className="flex items-center justify-between border-t border-[#e5e7eb] pt-4">
        <span className={`inline-flex items-center border px-3 py-1 font-mono text-[9px] uppercase tracking-[0.1em] ${
          requiredPlan === 'PRO' 
            ? 'border-[#c8c8c8] text-[#4a4a4a]'
            : 'border-[#b0b0b0] text-[#1a1a1a]'
        }`}>
          {planLabel} Only
        </span>
        <a href="/pricing">
          <Button variant="primary">
            업그레이드 →
          </Button>
        </a>
      </div>
    </div>
  );
}
