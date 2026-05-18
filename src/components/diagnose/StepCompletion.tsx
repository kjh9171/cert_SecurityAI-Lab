'use client';

import { CheckCircle, FileText, Download, RefreshCw } from 'lucide-react';
import type { DiagnosisResult } from '@/types/diagnose';

interface StepCompletionProps {
  result: DiagnosisResult;
  assetName?: string;
  totalChecks?: number;
  onNewDiagnosis: () => void;
  onDownloadPdf: () => void;
  onViewReport: () => void;
}

const severityData = [
  { label: '치명', key: 'critical' as const, bg: '#FCEBEB', color: '#A32D2D' },
  { label: '높음', key: 'high' as const, bg: '#FAEEDA', color: '#854F0B' },
  { label: '보통', key: 'medium' as const, bg: '#E6F1FB', color: '#185FA5' },
  { label: '낮음', key: 'low' as const, bg: '#EAF3DE', color: '#3B6D11' },
];

export default function StepCompletion({
  result, assetName, totalChecks,
  onNewDiagnosis, onDownloadPdf, onViewReport,
}: StepCompletionProps) {
  const summary = result.executiveSummary;

  const getCount = (key: string) => {
    if (key === 'critical') return summary?.critical ?? result.criticalCount ?? 0;
    if (key === 'high') return summary?.high ?? result.highCount ?? 0;
    if (key === 'medium') return summary?.medium ?? result.mediumCount ?? 0;
    if (key === 'low') return summary?.low ?? result.lowCount ?? 0;
    return 0;
  };

  return (
    <div style={{
      background: 'var(--color-background-primary, #0f172a)',
      border: '0.5px solid var(--color-border-tertiary, #1e293b)',
      borderRadius: 'var(--border-radius-lg, 12px)',
      padding: '32px', textAlign: 'center',
    }}>
      <CheckCircle className="h-10 w-10 text-green-500 mx-auto mb-4" />
      <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#fff', margin: '0 0 6px' }}>분석 완료</h2>
      <p style={{ fontSize: '12px', color: 'var(--color-text-secondary, #94a3b8)', marginBottom: '24px' }}>
        {assetName || '자산'} · {totalChecks || summary?.totalVulns || 0}개 항목 점검 완료
      </p>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '24px' }}>
        {severityData.map(({ label, key, bg, color }) => {
          const count = getCount(key);
          return (
            <div key={label} style={{
              padding: '12px 16px', borderRadius: '8px', textAlign: 'center',
              minWidth: '72px', background: bg,
            }}>
              <div style={{ fontSize: '18px', fontWeight: 700, color }}>{count}</div>
              <div style={{ fontSize: '10px', color }}>{label}</div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
        <button
          onClick={onViewReport}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '10px 24px', borderRadius: '6px',
            border: '0.5px solid var(--color-border-info, #22d3ee)',
            background: 'var(--color-background-info, rgba(34,211,238,0.1))',
            color: 'var(--color-text-info, #22d3ee)',
            cursor: 'pointer', fontWeight: 500, fontSize: '13px',
          }}
        >
          <FileText size={14} /> 상세 보고서 보기
        </button>
        <button
          onClick={onDownloadPdf}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '10px 16px', borderRadius: '6px',
            border: '0.5px solid var(--color-border-tertiary, #334155)',
            background: 'transparent',
            color: 'var(--color-text-secondary, #94a3b8)',
            cursor: 'pointer', fontSize: '13px',
          }}
        >
          <Download size={14} /> PDF
        </button>
        <button
          onClick={onNewDiagnosis}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '10px 16px', borderRadius: '6px',
            border: '0.5px solid var(--color-border-tertiary, #334155)',
            background: 'transparent',
            color: 'var(--color-text-secondary, #94a3b8)',
            cursor: 'pointer', fontSize: '13px',
          }}
        >
          <RefreshCw size={14} /> 새 진단
        </button>
      </div>
    </div>
  );
}
