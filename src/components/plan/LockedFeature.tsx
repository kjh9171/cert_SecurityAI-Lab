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
      <div className="flex items-center justify-between border border-dashed border-white/15 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center text-white/25">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-medium text-white/60">{featureName}</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.06em] text-white/25">{planLabel} 플랜 이용 시 사용 가능</p>
          </div>
        </div>
        <a href="/pricing" className="shrink-0 font-mono text-[9px] uppercase tracking-[0.08em] text-white/40 underline transition-colors duration-300 hover:text-white">
          업그레이드 →
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col border border-white/[0.08] bg-[#111114] p-6 transition-colors duration-300 hover:border-white/25">
      <div className="mb-3 flex items-start justify-between">
        <h3 className="text-lg font-medium tracking-[-0.01em] text-[#ededef]">{featureName}</h3>
        <svg className="h-6 w-6 flex-shrink-0 text-white/25" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>

      <p className="mb-6 flex-grow text-sm leading-relaxed text-white/35">{description}</p>

      <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
        <span className={`inline-flex items-center border px-3 py-1 font-mono text-[9px] uppercase tracking-[0.1em] ${
          requiredPlan === 'PRO' 
            ? 'border-white/25 text-white/70'
            : 'border-white/40 text-[#ededef]'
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
