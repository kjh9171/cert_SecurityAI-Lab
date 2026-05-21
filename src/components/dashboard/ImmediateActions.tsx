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
    case 'critical': return 'text-red-500';
    case 'high': return 'text-orange-500';
    case 'medium': return 'text-yellow-500';
    case 'low': return 'text-blue-500';
    default: return 'text-gray-500';
  }
};

const getSeverityBg = (severity: string) => {
  switch (severity) {
    case 'critical': return 'bg-red-50';
    case 'high': return 'bg-orange-50';
    case 'medium': return 'bg-yellow-50';
    case 'low': return 'bg-blue-50';
    default: return 'bg-gray-50';
  }
};

const getEffortColor = (effort: string) => {
  switch (effort) {
    case 'low': return 'text-green-500';
    case 'medium': return 'text-yellow-500';
    case 'high': return 'text-red-500';
    default: return 'text-gray-500';
  }
};

export function ImmediateActions({ actions }: { actions: VulnerabilityAction[] }) {
  if (!actions || actions.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">즉시 조치 필요 항목</h3>
        <p className="text-slate-400">현재 조치가 필요한 보안 취약점이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
        <span>즉시 조치 필요 항목</span>
        <button 
          onClick={() => {/* TODO: 모든 조치 시작 모달 */}}
          className="text-sm text-brand-accent hover:text-brand-accent/80"
        >
          모두 시작하기
        </button>
      </h3>
      
      <div className="space-y-4">
        {actions.map((action, index) => (
          <div key={action.id} className="bg-slate-950/50 border border-slate-800 rounded-lg p-4">
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${getSeverityBg(action.severity)} ${getSeverityColor(action.severity)}`}>
                  {action.severity.toUpperCase()}
                </span>
                <span className="font-mono text-sm">{action.cveId || '-'}</span>
              </div>
              <button 
                onClick={() => {/* TODO: 상세 보기 모달 */}}
                className="text-xs text-slate-400 hover:text-white"
              >
                상세 보기
              </button>
            </div>
            
            <h4 className="font-semibold text-white mb-1">{action.title}</h4>
            <p className="text-slate-300 text-sm mb-2">{action.description}</p>
            
            <div className="grid grid-cols-2 gap-4 text-xs mb-3">
              <div>
                <span className="block text-slate-400 mb-1">영향도</span>
                <span className="text-white">{action.impact}</span>
              </div>
              <div>
                <span className="block text-slate-400 mb-1">권장 조치</span>
                <span className="text-white">{action.recommendation}</span>
              </div>
              <div>
                <span className="block text-slate-400 mb-1">영향 자산</span>
                <span className="text-white">{action.assets.join(', ')}</span>
              </div>
              <div>
                <span className="block text-slate-400 mb-1">난이도</span>
                <span className={getEffortColor(action.effort || 'medium')}>
                  {action.effort || 'medium'}
                </span>
              </div>
              <div>
                <span className="block text-slate-400 mb-1">예상 소요 시간</span>
                <span className="text-white">{action.estimatedTime}</span>
              </div>
              <div>
                <span className="block text-slate-400 mb-1">상태</span>
                <span className="text-yellow-400">조치 대기중</span>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2">
              <button 
                onClick={() => {/* TODO: 가이드 보기 */}}
                className="px-3 py-1 text-xs text-brand-accent hover:text-brand-accent/80 border border-brand-accent/20 rounded"
              >
                조치 가이드
              </button>
              <button 
                onClick={() => {/* TODO: 조치 시작 */}}
                className="px-3 py-1 text-xs bg-brand-accent hover:bg-brand-accent/80 text-white rounded"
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