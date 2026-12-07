import React from 'react';
import { ComparisonReport } from '@/types/dashboard';

interface ComparisonFlowCardProps {
  report: ComparisonReport;
}

export function ComparisonFlowCard({ report }: ComparisonFlowCardProps) {
  const getGapBadgeStyle = (status: string) => {
    switch (status) {
      case 'DANGEROUS_OVERCONFIDENCE':
        return 'border-[#e5484d]/40 text-[#f87171]';
      case 'EXCESSIVE_CAUTION':
        return 'border-amber-500/40 text-amber-400';
      case 'BALANCED':
        return 'border-emerald-500/30 text-emerald-400';
      default:
        return 'border-white/10 text-white/35';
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
    <div className="overflow-hidden border border-white/[0.08] bg-[#111114]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] bg-[#17171a] px-6 py-4">
        <div className="flex items-center space-x-3">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <h2 className="text-base font-medium text-[#ededef]">{report.asset_name}</h2>
          <span className="border border-white/10 px-2 py-0.5 font-mono text-[10px] text-white/35">{report.asset_id}</span>
        </div>
        <div className="font-mono text-xs text-white/40">
          보안 서브넷 IP: <span className="text-white/70">{report.masked_ip}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 p-6 md:grid-cols-11">
        <div className="space-y-4 border border-white/[0.08] bg-white/[0.02] p-5 md:col-span-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/40">1. 최초 진단 (Baseline)</span>
            <span className="font-mono text-[10px] text-white/25">
              {formatDate(report.flow.initial_baseline.timestamp)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="border border-white/[0.08] bg-white/[0.02] p-2.5">
              <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">자가진단</div>
              <div className="text-lg font-medium text-[#ededef]">{report.flow.initial_baseline.self_score}점</div>
            </div>
            <div className="border border-white/[0.08] bg-white/[0.02] p-2.5">
              <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">서버진단</div>
              <div className="text-lg font-medium text-[#f87171]">{report.flow.initial_baseline.server_score}점</div>
            </div>
          </div>
          <div className="flex justify-between px-1 text-xs text-white/40">
            <span>위험 취약점:</span>
            <span className="font-mono font-medium text-[#f87171]">
              High {report.flow.initial_baseline.high_vulns} / Mid {report.flow.initial_baseline.mid_vulns}
            </span>
          </div>
          <div className={`border p-2.5 text-center text-xs font-medium ${getGapBadgeStyle(report.flow.initial_baseline.gap_status)}`}>
            갭분석: 주관적 인지 과신 (위험군)
          </div>
        </div>

        <div className="flex flex-col items-center justify-center py-4 text-center md:col-span-3 md:py-0">
          <div className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-white/25">Improvement Flow</div>
          <div className="relative flex w-full items-center justify-center">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-dashed border-white/15"></div>
            </div>
            <span className="relative z-10 bg-[#ededef] px-3 py-1 font-mono text-[10px] font-medium text-[#09090b]">
              Δ 점수 +{report.improvement_summary?.score_improved}P 상승
            </span>
          </div>
          <div className="mt-2 text-xs font-medium text-emerald-400">
            최고위험 취약점 {report.improvement_summary?.high_risk_resolved}건 완벽 패치 완료
          </div>
        </div>

        <div className="space-y-4 border border-white/[0.08] bg-white/[0.02] p-5 md:col-span-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-emerald-400">2. 최신 결과 (Current)</span>
            <span className="font-mono text-[10px] text-white/25">
              {report.flow.latest_re_audit ? formatDate(report.flow.latest_re_audit.timestamp) : '-'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="border border-white/[0.08] bg-white/[0.02] p-2.5">
              <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">자가진단</div>
              <div className="text-lg font-medium text-[#ededef]">{report.flow.latest_re_audit?.self_score}점</div>
            </div>
            <div className="border border-white/[0.08] bg-white/[0.02] p-2.5">
              <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">서버진단</div>
              <div className="text-lg font-medium text-emerald-400">{report.flow.latest_re_audit?.server_score}점</div>
            </div>
          </div>
          <div className="flex justify-between px-1 text-xs text-white/40">
            <span>잔여 취약점:</span>
            <span className="font-mono font-medium text-emerald-400">
              High {report.flow.latest_re_audit?.high_vulns} / Mid {report.flow.latest_re_audit?.mid_vulns}
            </span>
          </div>
          <div className={`border p-2.5 text-center text-xs font-medium ${getGapBadgeStyle(report.flow.latest_re_audit?.gap_status ?? '')}`}>
            갭분석: 보안 인지 완벽 일치
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.08] bg-white/[0.02] px-6 py-4">
        <span className="text-xs leading-relaxed text-white/30">
          * 원본 취약점 내역 (CVE 정보 포함) 조작 및 다운로드는 서명 이력이 강제 기록됩니다.
        </span>
        <button className="border border-white/20 px-4 py-1.5 text-xs font-medium text-white/60 transition-colors duration-300 hover:border-white hover:text-white">
          상세 보안 리포트 다운로드
        </button>
      </div>
    </div>
  );
}
