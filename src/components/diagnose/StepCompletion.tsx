'use client';

import { useState } from 'react';
import { FileText, CheckCircle } from 'lucide-react';
import { ASSETS_DATA } from '@/data/mock-data';

interface StepCompletionProps {
  assetId: string;
  reportId?: string;
  setPage: (page: string) => void;
}

export default function StepCompletion({ assetId, reportId = 'report_001', setPage }: StepCompletionProps) {
  const asset = ASSETS_DATA.find(a => a.id === assetId);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center">
      {/* 아이콘 */}
      <CheckCircle 
        className="h-12 w-12 text-green-500 mx-auto mb-3" 
        style={{ color: '#22c55e' }} 
      />
      
      <h2 className="text-xl font-semibold text-white mb-2">분석 완료</h2>
      <p className="text-sm text-slate-400 mb-6">
        {asset?.name || 'prod-web-01'} · 20 개 항목 점검 완료 · 보안 점수 
        <strong className="ml-1 text-red-500" style={{ color: '#ef4444' }}>58 점</strong>
      </p>

      {/* 심각도별 결과 요약 뱃지 */}
      <div className="flex justify-center gap-3 mb-6 flex-wrap">
        {[
          ['치명', 3, '#FCEBEB', '#A32D2D'],
          ['높음', 5, '#FAEEDA', '#854F0B'],
          ['보통', 8, '#E6F1FB', '#185FA5'],
          ['낮음', 4, '#EAF3DE', '#3B6D11'],
        ].map(([label, value, bg, color]) => (
          <div 
            key={label} 
            className="px-3 py-2 rounded-lg text-center"
            style={{ background: bg as string, color: color as string }}
          >
            <p className="font-bold" style={{ fontSize: '16px' }}>{value}</p>
            <p style={{ fontSize: '10px' }}>{label}</p>
          </div>
        ))}
      </div>

      {/* 보고서 보기 버튼 */}
      <button
        onClick={() => setPage('report')}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium transition-colors"
      >
        <FileText className="h-4 w-4" /> 상세 보고서 보기
      </button>

      {/* PDF 다운로드 버튼 */}
      <button
        onClick={() => alert('PDF 다운로드 시작')}
        className="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-sm transition-colors"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        PDF 다운로드
      </button>
    </div>
  );
}
