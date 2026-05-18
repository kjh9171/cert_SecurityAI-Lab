'use client';

import { Activity } from 'lucide-react';
import { SCRIPTS } from '@/data/mock-data';

interface StepAnalysisProgressProps {
  progress: number;
}

export default function StepAnalysisProgress({ progress }: StepAnalysisProgressProps) {
  // 진행률 구간별 분석 메시지
  const linuxItems = SCRIPTS.linux.items;
  
  const phaseMsg = (() => {
    if (progress < 20) return '파일 파싱 및 데이터 검증 중...';
    if (progress < 40) return `${linuxItems}개 항목 취약점 분류 중...`;
    if (progress < 60) return 'KISA 기술적 취약점 가이드 매핑 중...';
    if (progress < 80) return 'ISMS-P 통제항목 연계 분석 중...';
    return 'AI 분석 보고서 생성 중...';
  })();

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
      {/* 아이콘 */}
      <div 
        className="h-16 w-16 rounded-full mx-auto mb-4 flex items-center justify-center"
        style={{ background: 'rgba(14, 165, 233, 0.2)' }}
      >
        <Activity 
          className="h-8 w-8 text-cyan-500" 
          style={{ color: '#0ea5e9' }} 
        />
      </div>

      <h2 className="text-xl font-semibold text-white mb-2">AI 분석 진행 중</h2>
      <p className="text-sm text-slate-400 mb-8">{phaseMsg}</p>

      {/* 프로그레스 바 */}
      <div 
        className="h-2 rounded-full bg-slate-800 overflow-hidden mx-auto"
        style={{ maxWidth: '380px', background: '#1e293b' }}
      >
        <div 
          className="h-full rounded-full transition-all duration-100"
          style={{ 
            width: `${progress}%`, 
            background: '#0ea5e9' 
          }}
        />
      </div>
      
      <p className="mt-3 text-sm text-slate-500">{Math.round(progress)}%</p>
    </div>
  );
}
