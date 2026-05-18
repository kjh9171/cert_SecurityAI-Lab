'use client';

import { Loader2 } from 'lucide-react';

interface StepAnalysisProgressProps {
  progress: number;
  phaseMsg: string;
}

export default function StepAnalysisProgress({ progress, phaseMsg }: StepAnalysisProgressProps) {
  return (
    <div style={{
      background: 'var(--color-background-primary, #0f172a)',
      border: '0.5px solid var(--color-border-tertiary, #1e293b)',
      borderRadius: 'var(--border-radius-lg, 12px)',
      padding: '40px 20px', textAlign: 'center',
    }}>
      <div style={{
        width: '64px', height: '64px', borderRadius: '50%',
        margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--color-background-info, rgba(34,211,238,0.1))',
      }}>
        <Loader2 className="h-8 w-8" style={{ color: 'var(--color-text-info, #22d3ee)', animation: 'spin 1s linear infinite' }} />
      </div>
      <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#fff', margin: '0 0 6px' }}>AI 분석 진행 중</h2>
      <p style={{ fontSize: '12px', color: 'var(--color-text-secondary, #94a3b8)', margin: '0 0 24px' }}>{phaseMsg}</p>
      <div style={{
        height: '8px', borderRadius: '4px',
        background: 'var(--color-background-tertiary, #1e293b)',
        overflow: 'hidden', maxWidth: '380px', margin: '0 auto',
      }}>
        <div
          style={{
            height: '100%', borderRadius: '4px', transition: 'width 0.1s',
            background: 'var(--color-text-info, #22d3ee)',
            width: `${progress}%`,
          }}
        />
      </div>
      <p style={{ marginTop: '10px', fontSize: '12px', color: 'var(--color-text-tertiary, #64748b)' }}>
        {Math.round(progress)}%
      </p>
    </div>
  );
}
