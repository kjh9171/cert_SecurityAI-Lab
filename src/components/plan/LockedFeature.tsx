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
      <div className="bg-slate-900/50 border border-dashed border-slate-700 rounded-lg p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-300">{featureName}</p>
            <p className="text-[10px] text-slate-500">{planLabel} 플랜 이용 시 사용 가능</p>
          </div>
        </div>
        <a href="/pricing-comparison" className="text-[10px] text-cyan-400 font-bold hover:underline shrink-0">
          업그레이드 →
        </a>
      </div>
    );
  }

  return (
    <div className="bg-[#0b1220] border border-slate-700 rounded-xl p-6 shadow-lg flex flex-col transition duration-300 hover:border-cyan-500/40">
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-lg font-bold text-white">{featureName}</h3>
        <svg className="w-6 h-6 text-slate-500 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>

      <p className="text-sm text-slate-400 mb-6 flex-grow">{description}</p>

      <div className="flex justify-between items-center pt-2 border-t border-slate-800">
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
          requiredPlan === 'PRO' 
            ? 'bg-cyan-900/50 text-cyan-400 border-cyan-700/50' 
            : 'bg-amber-900/50 text-amber-400 border-amber-700/50'
        }`}>
          {planLabel} Only
        </span>
        <a href="/pricing-comparison">
          <Button variant="primary">
            업그레이드 →
          </Button>
        </a>
      </div>
    </div>
  );
}
