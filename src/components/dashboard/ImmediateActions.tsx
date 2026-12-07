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
    case 'critical': return 'text-[#f87171]';
    case 'high': return 'text-amber-400';
    case 'medium': return 'text-white/60';
    case 'low': return 'text-emerald-400';
    default: return 'text-white/35';
  }
};

const getSeverityBg = (severity: string) => {
  switch (severity) {
    case 'critical': return 'border border-[#e5484d]/40';
    case 'high': return 'border border-amber-500/30';
    case 'medium': return 'border border-white/15';
    case 'low': return 'border border-emerald-500/30';
    default: return 'border border-white/10';
  }
};

const getEffortColor = (effort: string) => {
  switch (effort) {
    case 'low': return 'text-emerald-400';
    case 'medium': return 'text-white/60';
    case 'high': return 'text-amber-400';
    default: return 'text-white/35';
  }
};

export function ImmediateActions({ actions }: { actions: VulnerabilityAction[] }) {
  if (!actions || actions.length === 0) {
    return (
      <div className="border border-white/[0.08] bg-[#111114] p-6">
        <h3 className="mb-4 text-lg font-medium tracking-[-0.01em] text-[#ededef]">즉시 조치 필요 항목</h3>
        <p className="text-sm text-white/35">현재 조치가 필요한 보안 취약점이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="border border-white/[0.08] bg-[#111114] p-6">
      <h3 className="mb-4 flex items-center justify-between text-lg font-medium tracking-[-0.01em] text-[#ededef]">
        <span>즉시 조치 필요 항목</span>
        <button 
          onClick={() => {}}
          className="border border-white/20 px-3 py-1.5 text-xs font-medium text-white/60 transition-colors duration-300 hover:border-white hover:text-white"
        >
          모두 시작하기
        </button>
      </h3>
      
      <div className="space-y-4">
        {actions.map((action) => (
          <div key={action.id} className="border border-white/[0.08] p-4">
            <div className="mb-2 flex items-start justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] ${getSeverityBg(action.severity)} ${getSeverityColor(action.severity)}`}>
                  {action.severity.toUpperCase()}
                </span>
                <span className="font-mono text-sm text-white/50">{action.cveId || '-'}</span>
                <span className="border border-white/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-white/35">
                  해결할 취약점 {actions.length}건
                </span>
              </div>
              <button 
                onClick={() => {}}
                className="text-xs text-white/35 transition-colors duration-300 hover:text-white"
              >
                상세 보기
              </button>
            </div>
            
            <h4 className="mb-1 font-medium text-[#ededef]">{action.title}</h4>
            <p className="mb-2 text-sm leading-relaxed text-white/50">{action.description}</p>
            
            <div className="mb-3 grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">영향도</span>
                <span className="text-white/70">{action.impact || '-'}</span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">권장 조치</span>
                <span className="text-white/70">{action.recommendation || '-'}</span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">영향 자산</span>
                <span className="text-white/70">{action.assets.join(', ')}</span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">난이도</span>
                <span className={getEffortColor(action.effort || 'medium')}>
                  {action.effort || 'medium'}
                </span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">예상 소요 시간</span>
                <span className="text-white/70">{action.estimatedTime || '-'}</span>
              </div>
              <div>
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">상태</span>
                <span className="text-amber-400">조치 대기중</span>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2">
              <button 
                onClick={() => {}}
                className="border border-white/15 px-3 py-1 text-xs text-white/50 transition-colors duration-300 hover:border-white/40 hover:text-white"
              >
                조치 가이드
              </button>
              <button 
                onClick={() => {}}
                className="border border-[#ededef] bg-[#ededef] px-3 py-1 text-xs font-medium text-[#09090b] transition-colors duration-300 hover:bg-transparent hover:text-[#ededef]"
              >
                조치 시작
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-4 flex items-start gap-2 border border-white/[0.08] p-3">
        <svg className="mt-0.5 h-4 w-4 shrink-0 text-white/30" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-xs leading-relaxed text-white/30">
          조치 버튼을 클릭하면 해당 취약점이 해소되고 보안 점수가 개선됩니다.
        </p>
      </div>
    </div>
  );
}
