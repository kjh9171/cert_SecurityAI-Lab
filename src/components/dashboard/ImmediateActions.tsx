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
    case 'critical': return 'text-crit';
    case 'high': return 'text-high';
    case 'medium': return 'text-med';
    case 'low': return 'text-low';
    default: return 'text-t2';
  }
};

const getSeverityBg = (severity: string) => {
  switch (severity) {
    case 'critical': return 'bg-crit/10';
    case 'high': return 'bg-high/10';
    case 'medium': return 'bg-med/10';
    case 'low': return 'bg-low/10';
    default: return 'bg-b/30';
  }
};

const getEffortColor = (effort: string) => {
  switch (effort) {
    case 'low': return 'text-safe';
    case 'medium': return 'text-med';
    case 'high': return 'text-high';
    default: return 'text-t2';
  }
};

export function ImmediateActions({ actions }: { actions: VulnerabilityAction[] }) {
  if (!actions || actions.length === 0) {
    return (
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-t0 mb-4">즉시 조치 필요 항목</h3>
        <p className="text-t2">현재 조치가 필요한 보안 취약점이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="bg-[#111827] border border-gray-800 rounded-xl p-6">
      <h3 className="text-lg font-bold text-t0 mb-4 flex items-center justify-between">
        <span>즉시 조치 필요 항목</span>
        <button 
          onClick={() => {}}
          className="px-3 py-1.5 bg-[#1E293B] hover:bg-cyan-500 text-cyan-400 rounded-lg text-xs font-medium border border-gray-700 transition-colors"
        >
          모두 시작하기
        </button>
      </h3>
      
      <div className="space-y-4">
        {actions.map((action) => (
          <div key={action.id} className="bg-[#080B11] border border-gray-800 rounded-lg p-4">
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${getSeverityBg(action.severity)} ${getSeverityColor(action.severity)}`}>
                  {action.severity.toUpperCase()}
                </span>
                <span className="font-mono text-sm text-t1">{action.cveId || '-'}</span>
                <span className="text-[10px] font-semibold bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded border border-rose-500/20">
                  해결할 취약점 {actions.length}건
                </span>
              </div>
              <button 
                onClick={() => {}}
                className="text-xs text-t2 hover:text-acc transition-colors"
              >
                상세 보기
              </button>
            </div>
            
            <h4 className="font-semibold text-t0 mb-1">{action.title}</h4>
            <p className="text-t1 text-sm mb-2">{action.description}</p>
            
            <div className="grid grid-cols-2 gap-4 text-xs mb-3">
              <div>
                <span className="block text-t2 mb-1">영향도</span>
                <span className="text-t0">{action.impact || '-'}</span>
              </div>
              <div>
                <span className="block text-t2 mb-1">권장 조치</span>
                <span className="text-t0">{action.recommendation || '-'}</span>
              </div>
              <div>
                <span className="block text-t2 mb-1">영향 자산</span>
                <span className="text-t0">{action.assets.join(', ')}</span>
              </div>
              <div>
                <span className="block text-t2 mb-1">난이도</span>
                <span className={getEffortColor(action.effort || 'medium')}>
                  {action.effort || 'medium'}
                </span>
              </div>
              <div>
                <span className="block text-t2 mb-1">예상 소요 시간</span>
                <span className="text-t0">{action.estimatedTime || '-'}</span>
              </div>
              <div>
                <span className="block text-t2 mb-1">상태</span>
                <span className="text-high">조치 대기중</span>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2">
              <button 
                onClick={() => {}}
                className="px-3 py-1 text-xs text-acc hover:text-crit border border-b1 rounded transition-colors"
              >
                조치 가이드
              </button>
              <button 
                onClick={() => {}}
                className="px-3 py-1 text-xs bg-[#1E293B] hover:bg-cyan-500 text-cyan-400 rounded transition-colors"
              >
                조치 시작
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="bg-[#080B11] p-3 rounded-xl border border-gray-800 mt-4 flex items-start gap-2">
        <svg className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-xs text-t2 leading-relaxed">
          조치 버튼을 클릭하면 해당 취약점이 해소되고 보안 점수가 개선됩니다.
        </p>
      </div>
    </div>
  );
}
