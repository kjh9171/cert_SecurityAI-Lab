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
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center">
      <CheckCircle className="h-10 w-10 text-green-500 mx-auto mb-4" />
      <h2 className="text-xl font-semibold text-white mb-2">분석 완료</h2>
      <p className="text-sm text-slate-400 mb-6">
        {assetName || '자산'} · {totalChecks || summary?.totalVulns || 0}개 항목 점검 완료
      </p>

      <div className="flex justify-center gap-3 mb-8">
        {severityData.map(({ label, key, bg, color }) => {
          const count = getCount(key);
          return (
            <div key={label} className="px-4 py-3 rounded-lg text-center min-w-[72px]" style={{ background: bg }}>
              <div className="text-lg font-bold" style={{ color }}>{count}</div>
              <div className="text-xs" style={{ color }}>{label}</div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-3 justify-center">
        <button
          onClick={onViewReport}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium transition-colors"
        >
          <FileText size={14} /> 상세 보고서 보기
        </button>
        <button
          onClick={onDownloadPdf}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-600 hover:border-cyan-500 text-slate-300 hover:text-white text-sm transition-colors"
        >
          <Download size={14} /> PDF
        </button>
        <button
          onClick={onNewDiagnosis}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-600 hover:border-cyan-500 text-slate-300 hover:text-white text-sm transition-colors"
        >
          <RefreshCw size={14} /> 새 진단
        </button>
      </div>
    </div>
  );
}
