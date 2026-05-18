'use client';

import { CheckCircle, RefreshCw, Download, FileText } from 'lucide-react';
import type { DiagnosisResult } from '@/types/diagnose';

interface StepCompletionProps {
  result: DiagnosisResult;
  assetTypeLabel: string;
  osTypeLabel: string;
  onNewDiagnosis: () => void;
  onDownloadPdf: () => void;
  onViewReport: () => void;
}

export default function StepCompletion({
  result,
  assetTypeLabel,
  osTypeLabel,
  onNewDiagnosis,
  onDownloadPdf,
  onViewReport,
}: StepCompletionProps) {
  const critical = result.executiveSummary?.critical || result.criticalCount || 0;
  const high = result.executiveSummary?.high || result.highCount || 0;
  const medium = result.executiveSummary?.medium || result.mediumCount || 0;
  const low = result.executiveSummary?.low || result.lowCount || 0;
  const complianceScore = result.executiveSummary?.complianceScore || result.complianceScore || 0;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-900/30">
            <CheckCircle className="h-6 w-6 text-green-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">분석 완료</h2>
            <p className="text-sm text-slate-500">
              {assetTypeLabel} · {osTypeLabel}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="grid gap-4 md:grid-cols-5 mb-6">
          <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-4">
            <p className="text-sm font-medium text-red-400 mb-1">CRITICAL</p>
            <p className="text-2xl font-bold text-red-400">{critical}</p>
          </div>
          <div className="rounded-xl border border-orange-900/50 bg-orange-950/20 p-4">
            <p className="text-sm font-medium text-orange-400 mb-1">HIGH</p>
            <p className="text-2xl font-bold text-orange-400">{high}</p>
          </div>
          <div className="rounded-xl border border-yellow-900/50 bg-yellow-950/20 p-4">
            <p className="text-sm font-medium text-yellow-400 mb-1">MEDIUM</p>
            <p className="text-2xl font-bold text-yellow-400">{medium}</p>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
            <p className="text-sm font-medium text-slate-400 mb-1">LOW</p>
            <p className="text-2xl font-bold text-slate-300">{low}</p>
          </div>
          <div className="rounded-xl border border-green-900/50 bg-green-950/20 p-4">
            <p className="text-sm font-medium text-green-400 mb-1">준수율</p>
            <p className="text-2xl font-bold text-green-400">{complianceScore}%</p>
          </div>
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={onNewDiagnosis}
          className="flex items-center gap-2 border border-slate-700 hover:border-cyan-500 text-slate-300 hover:text-white px-4 py-2 rounded-lg transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> 새로운 진단
        </button>
        <button
          onClick={onDownloadPdf}
          className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Download className="h-4 w-4" /> PDF 보고서 다운로드
        </button>
        <button
          onClick={onViewReport}
          className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <FileText className="h-4 w-4" /> 상세 보고서 보기
        </button>
      </div>
    </div>
  );
}
