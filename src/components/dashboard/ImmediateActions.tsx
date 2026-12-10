import React from 'react';

interface VulnerabilityAction {
  id: string;
  cveId?: string;
  title: string;
  description: string;
  impact?: string;
  recommendation?: string;
  effort?: 'low' | 'medium' | 'high';
  estimatedTime?: string;
  assets: string[];
  severity: 'critical' | 'high' | 'medium' | 'low';
  isOnboarding?: boolean;
}

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'critical': return 'text-[#dc2626]';
    case 'high': return 'text-amber-600';
    case 'medium': return 'text-[#555555]';
    case 'low': return 'text-emerald-600';
    default: return 'text-[#7d7d7d]';
  }
};

const getSeverityBg = (severity: string) => {
  switch (severity) {
    case 'critical': return 'border border-[#dc2626]/40';
    case 'high': return 'border border-amber-500/30';
    case 'medium': return 'border border-[#d9dde3]';
    case 'low': return 'border border-emerald-500/30';
    default: return 'border border-[#e2e8f0]';
  }
};

const getEffortColor = (effort: string) => {
  switch (effort) {
    case 'low': return 'text-emerald-600';
    case 'medium': return 'text-[#555555]';
    case 'high': return 'text-amber-600';
    default: return 'text-[#7d7d7d]';
  }
};

export function ImmediateActions({ actions }: { actions: VulnerabilityAction[] }) {
  if (!actions || actions.length === 0) {
    return (
      <div className="border border-[#e2e8f0] bg-white p-6">
        <h3 className="mb-4 text-lg font-medium tracking-[-0.01em] text-[#1a1a1a]">즉시 조치 필요 항목</h3>
        <p className="text-sm text-[#7d7d7d]">현재 조치가 필요한 보안 취약점이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="border border-[#e2e8f0] bg-white p-6">
      <h3 className="mb-4 flex items-center justify-between text-lg font-medium tracking-[-0.01em] text-[#1a1a1a]">
        <span>즉시 조치 필요 항목</span>
        <button 
          onClick={() => {}}
          className="border border-[#d1d5db] px-3 py-1.5 text-xs font-medium text-[#555555] transition-colors duration-300 hover:border-[#10b981] hover:text-[#10b981]"
        >
          모두 시작하기
        </button>
      </h3>
      
      <div className="space-y-4">
        {actions.map((action) => (
          <div key={action.id} className="border border-[#e2e8f0] p-4">
            <div className="mb-2 flex items-start justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] ${getSeverityBg(action.severity)} ${getSeverityColor(action.severity)}`}>
                  {action.severity.toUpperCase()}
                </span>
                <span className="font-mono text-sm text-[#666666]">{action.cveId || '-'}</span>
                <span className="border border-[#e2e8f0] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[#7d7d7d]">
                  해결할 취약점 {actions.length}건
                </span>
              </div>
              <button 
                onClick={() => {}}
                className="text-xs text-[#7d7d7d] transition-colors duration-300 hover:text-[#10b981]"
              >
                상세 보기
              </button>
            </div>
            
            <h4 className="mb-1 font-medium text-[#1a1a1a]">{action.title}</h4>
            <p className="mb-2 text-sm leading-relaxed text-[#666666]">{action.description}</p>
            
            <div className="mb-3 grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">영향도</span>
                <span className="text-[#4a4a4a]">{action.impact || '-'}</span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">권장 조치</span>
                <span className="text-[#4a4a4a]">{action.recommendation || '-'}</span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">영향 자산</span>
                <span className="text-[#4a4a4a]">{action.assets.join(', ')}</span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">난이도</span>
                <span className={getEffortColor(action.effort || 'medium')}>
                  {action.effort || 'medium'}
                </span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">예상 소요 시간</span>
                <span className="text-[#4a4a4a]">{action.estimatedTime || '-'}</span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">상태</span>
                <span className="text-amber-600">조치 대기중</span>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2">
              <button 
                onClick={() => {}}
                className="border border-[#d9dde3] px-3 py-1 text-xs text-[#666666] transition-colors duration-300 hover:border-[#10b981]/70 hover:text-[#10b981]"
              >
                조치 가이드
              </button>
              <button 
                onClick={() => {}}
                className="border border-[#10b981] bg-[#10b981] px-3 py-1 text-xs font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#10b981]"
              >
                조치 시작
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-4 flex items-start gap-2 border border-[#e2e8f0] p-3">
        <svg className="mt-0.5 h-4 w-4 shrink-0 text-[#888888]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-xs leading-relaxed text-[#888888]">
          조치 버튼을 클릭하면 해당 취약점이 해소되고 보안 점수가 개선됩니다.
        </p>
      </div>
    </div>
  );
}
