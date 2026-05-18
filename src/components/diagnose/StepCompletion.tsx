'use client';

import { useState } from 'react';
import { FileText, CheckCircle, Download, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { ASSETS_DATA, SCRIPTS, scoreColor } from '@/data/mock-data';

interface StepCompletionProps {
  assetId: string;
  reportId?: string;
  setPage: (page: string) => void;
}

export default function StepCompletion({ assetId, reportId = 'report_001', setPage }: StepCompletionProps) {
  const asset = ASSETS_DATA.find(a => a.id === assetId);
  const script = asset ? SCRIPTS[asset.type as keyof typeof SCRIPTS] : null;

  const severityData = [
    { label: '치명', value: asset?.critical || 3, bg: '#FCEBEB', color: '#A32D2D', Icon: AlertCircle },
    { label: '높음', value: asset?.high || 5, bg: '#FAEEDA', color: '#854F0B', Icon: AlertTriangle },
    { label: '보통', value: asset?.medium || 8, bg: '#E6F1FB', color: '#185FA5', Icon: Info },
    { label: '낮음', value: asset?.low || 4, bg: '#EAF3DE', color: '#3B6D11', Icon: Info },
  ];

  const totalVulns = severityData.reduce((sum, s) => sum + s.value, 0);
  const score = asset?.score || 58;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8">
      {/* 완료 아이콘 및 헤더 */}
      <div className="text-center mb-8">
        <CheckCircle 
          className="h-16 w-16 text-green-500 mx-auto mb-4" 
          style={{ color: '#22c55e' }} 
        />
        <h2 className="text-2xl font-semibold text-white mb-2">분석 완료</h2>
        <p className="text-sm text-slate-400">
          {asset?.name || 'prod-web-01'} · {script?.items || 647}개 항목 점검 완료
        </p>
      </div>

      {/* 보안 점수 카드 */}
      <div className="mb-8 p-6 rounded-xl bg-slate-800/50 border border-slate-700">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400 mb-1">보안 점수</p>
            <p className="text-4xl font-bold" style={{ color: scoreColor(score) }}>
              {score}점
            </p>
            <p className="text-sm mt-1" style={{ color: scoreColor(score) }}>
              {score < 60 ? '위험' : score < 75 ? '주의' : '양호'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-400 mb-1">총 취약점</p>
            <p className="text-4xl font-bold text-white">{totalVulns}건</p>
            <p className="text-sm text-slate-400 mt-1">
              진단일: {new Date().toLocaleDateString('ko-KR')}
            </p>
          </div>
        </div>
      </div>

      {/* 심각도별 결과 요약 뱃지 */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        {severityData.map(({ label, value, bg, color, Icon }) => (
          <div 
            key={label} 
            className="p-4 rounded-lg text-center border"
            style={{ background: bg, borderColor: color + '33' }}
          >
            <Icon className="h-5 w-5 mx-auto mb-2" style={{ color }} />
            <p className="font-bold text-2xl" style={{ color }}>{value}</p>
            <p className="text-xs" style={{ color }}>{label}</p>
          </div>
        ))}
      </div>

      {/* 즉시 조치 필요 항목 안내 */}
      {(asset?.critical || 3) > 0 && (
        <div className="mb-8 p-4 rounded-lg bg-red-900/20 border border-red-800/50">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <p className="font-medium text-red-300">즉시 조치 필요</p>
          </div>
          <p className="text-sm text-slate-400">
            치명적 수준의 취약점이 {(asset?.critical || 3)}건 발견되었습니다. 
            빠른 시일 내 조치가 필요합니다.
          </p>
        </div>
      )}

      {/* 액션 버튼 */}
      <div className="flex gap-4 justify-center">
        <button
          onClick={() => setPage('report')}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium transition-colors"
        >
          <FileText className="h-4 w-4" /> 상세 보고서 보기
        </button>
        <button
          onClick={() => alert('PDF 다운로드 시작')}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-sm transition-colors"
        >
          <Download className="h-4 w-4" /> PDF 다운로드
        </button>
      </div>
    </div>
  );
}
