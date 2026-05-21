import React from 'react';
import { ComparisonReport } from '@/types/dashboard';

interface ComparisonFlowCardProps {
  report: ComparisonReport;
}

export function ComparisonFlowCard({ report }: ComparisonFlowCardProps) {
  const getGapBadgeStyle = (status: string) => {
    switch (status) {
      case 'DANGEROUS_OVERCONFIDENCE':
        return 'bg-red-950/50 text-red-400 border-red-900/50';
      case 'EXCESSIVE_CAUTION':
        return 'bg-amber-950/50 text-amber-400 border-amber-900/50';
      case 'BALANCED':
        return 'bg-emerald-950/50 text-emerald-400 border-emerald-900/50';
      default:
        return 'bg-slate-800 text-slate-400 border-slate-700';
    }
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800/80 rounded-xl overflow-hidden shadow-2xl">
      <div className="bg-slate-950/60 px-6 py-4 border-b border-slate-800/60 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center space-x-3">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <h2 className="text-base font-semibold text-slate-200">{report.asset_name}</h2>
          <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono">{report.asset_id}</span>
        </div>
        <div className="text-sm text-slate-400 font-mono">
          보안 서브넷 IP: <span className="text-amber-500 font-bold">{report.masked_ip}</span>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-11 gap-6 items-center">
        <div className="md:col-span-4 bg-slate-950/40 p-5 rounded-lg border border-slate-800/50 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">1. 최초 진단 (Baseline)</span>
            <span className="text-xs font-mono text-slate-500">
              {formatDate(report.flow.initial_baseline.timestamp)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-slate-900/80 p-2.5 rounded border border-slate-800/30">
              <div className="text-xs text-slate-500">자가진단</div>
              <div className="text-lg font-bold text-slate-200">{report.flow.initial_baseline.self_score}점</div>
            </div>
            <div className="bg-slate-900/80 p-2.5 rounded border border-slate-800/30">
              <div className="text-xs text-slate-500">서버진단</div>
              <div className="text-lg font-bold text-red-400">{report.flow.initial_baseline.server_score}점</div>
            </div>
          </div>
          <div className="flex justify-between text-xs px-1 text-slate-400">
            <span>위험 취약점:</span>
            <span className="font-mono text-red-400 font-semibold">
              High {report.flow.initial_baseline.high_vulns} / Mid {report.flow.initial_baseline.mid_vulns}
            </span>
          </div>
          <div className={`text-xs p-2.5 rounded border font-medium text-center ${getGapBadgeStyle(report.flow.initial_baseline.gap_status)}`}>
            갭분석: 주관적 인지 과신 (위험군)
          </div>
        </div>

        <div className="md:col-span-3 flex flex-col items-center justify-center text-center py-4 md:py-0">
          <div className="text-xs text-slate-500 mb-2 font-mono uppercase tracking-widest">Improvement Flow</div>
          <div className="w-full relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-dashed border-slate-700"></div>
            </div>
            <span className="relative z-10 px-3 py-1 text-xs font-bold bg-emerald-500 text-slate-950 rounded-full shadow-lg font-mono">
              Δ 점수 +{report.improvement_summary?.score_improved}P 상승
            </span>
          </div>
          <div className="text-xs font-semibold text-emerald-400 mt-2">
            최고위험 취약점 {report.improvement_summary?.high_risk_resolved}건 완벽 패치 완료
          </div>
        </div>

        <div className="md:col-span-4 bg-slate-950/40 p-5 rounded-lg border border-slate-800/50 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">2. 최신 결과 (Current)</span>
            <span className="text-xs font-mono text-slate-500">
              {report.flow.latest_re_audit ? formatDate(report.flow.latest_re_audit.timestamp) : '-'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-slate-900/80 p-2.5 rounded border border-slate-800/30">
              <div className="text-xs text-slate-500">자가진단</div>
              <div className="text-lg font-bold text-slate-200">{report.flow.latest_re_audit?.self_score}점</div>
            </div>
            <div className="bg-slate-900/80 p-2.5 rounded border border-slate-800/30">
              <div className="text-xs text-slate-500">서버진단</div>
              <div className="text-lg font-bold text-emerald-400">{report.flow.latest_re_audit?.server_score}점</div>
            </div>
          </div>
          <div className="flex justify-between text-xs px-1 text-slate-400">
            <span>잔여 취약점:</span>
            <span className="font-mono text-emerald-400 font-semibold">
              High {report.flow.latest_re_audit?.high_vulns} / Mid {report.flow.latest_re_audit?.mid_vulns}
            </span>
          </div>
          <div className={`text-xs p-2.5 rounded border font-medium text-center ${getGapBadgeStyle(report.flow.latest_re_audit?.gap_status ?? '')}`}>
            갭분석: 보안 인지 완벽 일치
          </div>
        </div>
      </div>

      <div className="bg-slate-950/30 px-6 py-4 border-t border-slate-800/60 flex justify-between items-center">
        <span className="text-xs text-slate-500">
          * 원본 취약점 내역(CVE 정보 포함) 조작 및 다운로드는 서명 이력이 강제 기록됩니다.
        </span>
        <button className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded border border-slate-700 transition-colors">
          상세 보안 리포트 다운로드
        </button>
      </div>
    </div>
  );
}