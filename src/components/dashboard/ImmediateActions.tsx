import React from 'react';

interface VulnerabilityAction {
  id: string;
  cveId?: string;
  title: string;
  description: string; // 비전문가 대상 한글 설명
  impact?: string; // 영향 설명
  recommendation?: string; // 권장 조치
  effort?: 'low' | 'medium' | 'high'; // 난이도
  estimatedTime?: string; // 예상 소요 시간 (예: "30 분")
  assets: string[]; // 영향 받는 자산 목록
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
      <div className="bg-card border border-b rounded-xl p-6">
        <h3 className="text-lg font-bold text-t0 mb-4">즉시 조치 필요 항목</h3>
        <p className="text-t2">현재 조치가 필요한 보안 취약점이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="bg-card border border-b rounded-xl p-6">
      <h3 className="text-lg font-bold text-t0 mb-4 flex items-center justify-between">
        <span>즉시 조치 필요 항목</span>
        <button 
          onClick={() => {/* TODO: 모든 조치 시작 모달 */}}
          className="text-sm text-acc hover:text-crit"
        >
          모두 시작하기
        </button>
      </h3>
      
      <div className="space-y-4">
        {actions.map((action, index) => (
          <div key={action.id} className="bg-b/50 border border-b1 rounded-lg p-4">
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${getSeverityBg(action.severity)} ${getSeverityColor(action.severity)}`}>
                  {action.severity.toUpperCase()}
                </span>
                <span className="font-mono text-sm text-t1">{action.cveId || '-'}</span>
              </div>
              <button 
                onClick={() => {/* TODO: 상세 보기 모달 */}}
                className="text-xs text-t2 hover:text-acc"
              >
                상세 보기
              </button>
            </div>
            
            <h4 className="font-semibold text-t0 mb-1">{action.title}</h4>
            <p className="text-t1 text-sm mb-2">{action.description}</p>
            
            <div className="grid grid-cols-2 gap-4 text-xs mb-3">
              <div>
                <span className="block text-t2 mb-1">영향도</span>
                <span className="text-t0">{action.impact}</span>
              </div>
              <div>
                <span className="block text-t2 mb-1">권장 조치</span>
                <span className="text-t0">{action.recommendation}</span>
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
                <span className="text-t0">{action.estimatedTime}</span>
              </div>
              <div>
                <span className="block text-t2 mb-1">상태</span>
                <span className="text-high">조치 대기중</span>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2">
              <button 
                onClick={() => {/* TODO: 가이드 보기 */}}
                className="px-3 py-1 text-xs text-acc hover:text-crit border border-b1 rounded"
              >
                조치 가이드
              </button>
              <button 
                onClick={() => {/* TODO: 조치 시작 */}}
                className="px-3 py-1 text-xs bg-brand-accent hover:bg-brand-accent/80 text-t0 rounded"
              >
                조치 시작
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}