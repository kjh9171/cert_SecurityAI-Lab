'use client';

import { Loader2 } from 'lucide-react';

interface StepAnalysisProgressProps {
  progress: number;
  phaseMsg: string;
}

export default function StepAnalysisProgress({ progress, phaseMsg }: StepAnalysisProgressProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
      <div className="h-16 w-16 rounded-full mx-auto mb-4 flex items-center justify-center bg-cyan-900/30">
        <Loader2 className="h-8 w-8 text-cyan-500 animate-spin" />
      </div>
      <h2 className="text-xl font-semibold text-white mb-2">AI 분석 진행 중</h2>
      <p className="text-sm text-slate-400 mb-8">{phaseMsg}</p>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden mx-auto" style={{ maxWidth: '380px' }}>
        <div
          className="h-full rounded-full transition-all duration-100 bg-cyan-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="mt-3 text-sm text-slate-500">{Math.round(progress)}%</p>
    </div>
  );
}
