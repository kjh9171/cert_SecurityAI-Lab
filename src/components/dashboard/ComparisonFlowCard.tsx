import React from 'react';
import { ComparisonReport } from '@/types/dashboard';

interface ComparisonFlowCardProps {
  report: ComparisonReport;
}

export function ComparisonFlowCard({ report }: ComparisonFlowCardProps) {
  const getGapBadgeStyle = (status: string) => {
    switch (status) {
      case 'DANGEROUS_OVERCONFIDENCE':
        return 'bg-crit/10 text-crit border-crit/50';
      case 'EXCESSIVE_CAUTION':
        return 'bg-high/10 text-high border-high/50';
      case 'BALANCED':
        return 'bg-safe/10 text-safe border-safe/50';
      default:
        return 'bg-b/30 text-t2 border-b1';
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
    <div className="bg-card border border-b rounded-xl overflow-hidden shadow-2xl">
      <div className="bg-b px-6 py-4 border-b border-b1 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center space-x-3">
          <span className="h-2.5 w-2.5 rounded-full bg-safe animate-pulse" />
          <h2 className="text-base font-semibold text-t0">{report.asset_name}</h2>
          <span className="text-xs bg-b px-2 py-0.5 rounded font-mono text-t2">{report.asset_id}</span>
        </div>
        <div className="text-sm text-t1 font-mono">
          보안 서브넷 IP: <span className="text-high font-bold">{report.masked_ip}</span>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-11 gap-6 items-center">
        <div className="md:col-span-4 bg-b/40 p-5 rounded-lg border border-b1/50 space-y-4">
          <div className="flex justify-between items-center border-b border-b1/80 pb-2">
            <span className="text-xs font-bold text-t1 uppercase tracking-wider">1. 최초 진단 (Baseline)</span>
            <span className="text-xs font-mono text-t2">
              {formatDate(report.flow.initial_baseline.timestamp)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-b/80 p-2.5 rounded border border-b1/30">
              <div className="text-xs text-t2">자가진단</div>
              <div className="text-lg font-bold text-t0">{report.flow.initial_baseline.self_score}점</div>
            </div>
            <div className="bg-b/80 p-2.5 rounded border border-b1/30">
              <div className="text-xs text-t2">서버진단</div>
              <div className="text-lg font-bold text-crit">{report.flow.initial_baseline.server_score}점</div>
            </div>
          </div>
          <div className="flex justify-between text-xs px-1 text-t1">
            <span>위험 취약점:</span>
            <span className="font-mono text-crit font-semibold">
              High {report.flow.initial_baseline.high_vulns} / Mid {report.flow.initial_baseline.mid_vulns}
            </span>
          </div>
          <div className={`text-xs p-2.5 rounded border font-medium text-center ${getGapBadgeStyle(report.flow.initial_baseline.gap_status)}`}>
            갭분석: 주관적 인지 과신 (위험군)
          </div>
        </div>

        <div className="md:col-span-3 flex flex-col items-center justify-center text-center py-4 md:py-0">
          <div className="text-xs text-t2 mb-2 font-mono uppercase tracking-widest">Improvement Flow</div>
          <div className="w-full relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-dashed border-b1"></div>
            </div>
            <span className="relative z-10 px-3 py-1 text-xs font-bold bg-safe text-bg rounded-full shadow-lg font-mono">
              Δ 점수 +{report.improvement_summary?.score_improved}P 상승
            </span>
          </div>
          <div className="text-xs font-semibold text-safe mt-2">
            최고위험 취약점 {report.improvement_summary?.high_risk_resolved}건 완벽 패치 완료
          </div>
        </div>

        <div className="md:col-span-4 bg-b/40 p-5 rounded-lg border border-b1/50 space-y-4">
          <div className="flex justify-between items-center border-b border-b1/80 pb-2">
            <span className="text-xs font-bold text-safe uppercase tracking-wider">2. 최신 결과 (Current)</span>
            <span className="text-xs font-mono text-t2">
              {report.flow.latest_re_audit ? formatDate(report.flow.latest_re_audit.timestamp) : '-'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-b/80 p-2.5 rounded border border-b1/30">
              <div className="text-xs text-t2">자가진단</div>
              <div className="text-lg font-bold text-t0">{report.flow.latest_re_audit?.self_score}점</div>
            </div>
            <div className="bg-b/80 p-2.5 rounded border border-b1/30">
              <div className="text-xs text-t2">서버진단</div>
              <div className="text-lg font-bold text-safe">{report.flow.latest_re_audit?.server_score}점</div>
            </div>
          </div>
          <div className="flex justify-between text-xs px-1 text-t1">
            <span>잔여 취약점:</span>
            <span className="font-mono text-safe font-semibold">
              High {report.flow.latest_re_audit?.high_vulns} / Mid {report.flow.latest_re_audit?.mid_vulns}
            </span>
          </div>
          <div className={`text-xs p-2.5 rounded border font-medium text-center ${getGapBadgeStyle(report.flow.latest_re_audit?.gap_status ?? '')}`}>
            갭분석: 보안 인지 완벽 일치
          </div>
        </div>
      </div>

      <div className="bg-b/30 px-6 py-4 border-t border-b1/60 flex justify-between items-center">
        <span className="text-xs text-t2">
          * 원본 취약점 내역 (CVE 정보 포함) 조작 및 다운로드는 서명 이력이 강제 기록됩니다.
        </span>
        <button className="px-4 py-1.5 bg-b hover:bg-b1 text-t1 text-xs font-semibold rounded border border-b1 transition-colors">
          상세 보안 리포트 다운로드
        </button>
      </div>
    </div>
  );
}
