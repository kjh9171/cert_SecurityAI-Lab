import React from 'react';
import { ComparisonReport } from '@/types/dashboard';

interface ComparisonFlowCardProps {
  report: ComparisonReport;
}

export function ComparisonFlowCard({ report }: ComparisonFlowCardProps) {
  const getGapBadgeStyle = (status: string) => {
    switch (status) {
      case 'DANGEROUS_OVERCONFIDENCE':
        return 'border-[#dc2626]/40 text-[#dc2626]';
      case 'EXCESSIVE_CAUTION':
        return 'border-amber-500/40 text-amber-600';
      case 'BALANCED':
        return 'border-emerald-500/30 text-emerald-600';
      default:
        return 'border-[#e2e8f0] text-[#7d7d7d]';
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
    <div className="overflow-hidden border border-[#e2e8f0] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e8f0] bg-[#f3f4f6] px-6 py-4">
        <div className="flex items-center space-x-3">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <h2 className="text-base font-medium text-[#1a1a1a]">{report.asset_name}</h2>
          <span className="border border-[#e2e8f0] px-2 py-0.5 font-mono text-[10px] text-[#7d7d7d]">{report.asset_id}</span>
        </div>
        <div className="font-mono text-xs text-[#737373]">
          보안 서브넷 IP: <span className="text-[#4a4a4a]">{report.masked_ip}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 p-6 md:grid-cols-11">
        <div className="space-y-4 border border-[#e2e8f0] bg-[#fafafa] p-5 md:col-span-4">
          <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#737373]">1. 최초 진단 (Baseline)</span>
            <span className="font-mono text-[10px] text-[#929292]">
              {formatDate(report.flow.initial_baseline.timestamp)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="border border-[#e2e8f0] bg-[#fafafa] p-2.5">
              <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">자가진단</div>
              <div className="text-lg font-medium text-[#1a1a1a]">{report.flow.initial_baseline.self_score}점</div>
            </div>
            <div className="border border-[#e2e8f0] bg-[#fafafa] p-2.5">
              <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">서버진단</div>
              <div className="text-lg font-medium text-[#dc2626]">{report.flow.initial_baseline.server_score}점</div>
            </div>
          </div>
          <div className="flex justify-between px-1 text-xs text-[#737373]">
            <span>위험 취약점:</span>
            <span className="font-mono font-medium text-[#dc2626]">
              High {report.flow.initial_baseline.high_vulns} / Mid {report.flow.initial_baseline.mid_vulns}
            </span>
          </div>
          <div className={`border p-2.5 text-center text-xs font-medium ${getGapBadgeStyle(report.flow.initial_baseline.gap_status)}`}>
            갭분석: 주관적 인지 과신 (위험군)
          </div>
        </div>

        <div className="flex flex-col items-center justify-center py-4 text-center md:col-span-3 md:py-0">
          <div className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-[#929292]">Improvement Flow</div>
          <div className="relative flex w-full items-center justify-center">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-dashed border-[#d9dde3]"></div>
            </div>
            <span className="relative z-10 bg-[#10b981] px-3 py-1 font-mono text-[10px] font-medium text-white">
              Δ 점수 +{report.improvement_summary?.score_improved}P 상승
            </span>
          </div>
          <div className="mt-2 text-xs font-medium text-emerald-600">
            최고위험 취약점 {report.improvement_summary?.high_risk_resolved}건 완벽 패치 완료
          </div>
        </div>

        <div className="space-y-4 border border-[#e2e8f0] bg-[#fafafa] p-5 md:col-span-4">
          <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-emerald-600">2. 최신 결과 (Current)</span>
            <span className="font-mono text-[10px] text-[#929292]">
              {report.flow.latest_re_audit ? formatDate(report.flow.latest_re_audit.timestamp) : '-'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="border border-[#e2e8f0] bg-[#fafafa] p-2.5">
              <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">자가진단</div>
              <div className="text-lg font-medium text-[#1a1a1a]">{report.flow.latest_re_audit?.self_score}점</div>
            </div>
            <div className="border border-[#e2e8f0] bg-[#fafafa] p-2.5">
              <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#888888]">서버진단</div>
              <div className="text-lg font-medium text-emerald-600">{report.flow.latest_re_audit?.server_score}점</div>
            </div>
          </div>
          <div className="flex justify-between px-1 text-xs text-[#737373]">
            <span>잔여 취약점:</span>
            <span className="font-mono font-medium text-emerald-600">
              High {report.flow.latest_re_audit?.high_vulns} / Mid {report.flow.latest_re_audit?.mid_vulns}
            </span>
          </div>
          <div className={`border p-2.5 text-center text-xs font-medium ${getGapBadgeStyle(report.flow.latest_re_audit?.gap_status ?? '')}`}>
            갭분석: 보안 인지 완벽 일치
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#e2e8f0] bg-[#fafafa] px-6 py-4">
        <span className="text-xs leading-relaxed text-[#888888]">
          * 원본 취약점 내역 (CVE 정보 포함) 조작 및 다운로드는 서명 이력이 강제 기록됩니다.
        </span>
        <button className="border border-[#d1d5db] px-4 py-1.5 text-xs font-medium text-[#555555] transition-colors duration-300 hover:border-[#10b981] hover:text-[#10b981]">
          상세 보안 리포트 다운로드
        </button>
      </div>
    </div>
  );
}
