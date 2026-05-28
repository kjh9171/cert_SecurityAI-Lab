'use client';

import { useRef } from 'react';

interface ReportData {
  targetName: string;
  targetIp: string;
  version: string;
  scanDate: string;
  score: number;
  severityCounts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  actionItems: Array<{
    id: number;
    area: string;
    title: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    description: string;
    remediation: string;
    priority: string;
    desc: string;
    recommendation: string;
    checkItemCode: string;
    checkItemName: string;
  }>;
}

interface ReportTemplateProps {
  data: ReportData;
}

const severityLabels: Record<string, string> = {
  critical: '치명',
  high: '높음',
  medium: '보통',
  low: '낮음',
};

const severityColors: Record<string, { bg: string; text: string; border: string }> = {
  critical: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200' },
  high: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200' },
  medium: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
  low: { bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-200' },
};

export default function ReportTemplate({ data }: ReportTemplateProps) {
  const reportRef = useRef<HTMLDivElement>(null);

  const getScoreLabel = (score: number) => {
    if (score >= 80) return '양호';
    if (score >= 60) return '주의';
    return '위험';
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#22c55e';
    if (score >= 60) return '#f97316';
    return '#ef4444';
  };

  const totalVulns = data.severityCounts.critical + data.severityCounts.high + data.severityCounts.medium + data.severityCounts.low;

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 bg-stone-50">
      {/* Header */}
      <header className="bg-white rounded-2xl shadow-sm p-6 md:p-8 border border-stone-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">
              통합 서버 보안 진단 보고서
            </h1>
            <p className="text-slate-500 mt-2 text-lg">
              {data.targetName} 시스템 안정성 및 취약점 평가 결과
            </p>
          </div>
          <div className="bg-stone-100 rounded-lg p-4 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
            <div className="text-slate-500">진단 대상</div>
            <div className="font-semibold text-slate-800 text-right">
              {data.targetName} ({data.targetIp})
            </div>
            <div className="text-slate-500">진단 버전</div>
            <div className="font-semibold text-slate-800 text-right">v{data.version}</div>
            <div className="text-slate-500">진단 일자</div>
            <div className="font-semibold text-slate-800 text-right">{data.scanDate}</div>
          </div>
        </div>
        <div className="mt-6 p-4 bg-orange-50 border-l-4 border-orange-500 rounded-r-lg text-orange-800">
          <p className="font-medium">⚠ 개요 (Executive Summary)</p>
          <p className="mt-1 text-sm">
            본 보고서는 {data.targetName}에 대해 수행된 다각적 보안 진단 결과입니다. 현재 종합 보안 점수는{' '}
            <strong>{data.score}/100 ({getScoreLabel(data.score)} 단계)</strong>로, 시스템 안정성을 확보하기 위해
            취약점별 우선 조치가 시급합니다.
          </p>
        </div>
      </header>

      {/* Score & Distribution */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Security Score */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-stone-200">
          <h2 className="text-xl font-bold text-slate-800 mb-2">종합 보안 점수</h2>
          <p className="text-sm text-slate-500 mb-6">
            현재 서버의 전반적인 보안 상태를 100점 만점으로 환산한 지표입니다.
          </p>
          <div className="relative flex items-center justify-center h-48">
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl font-black" style={{ color: getScoreColor(data.score) }}>
                {data.score}
              </span>
              <span className="text-sm text-slate-400 mt-1">/ 100 ({getScoreLabel(data.score)})</span>
            </div>
            {/* Gauge visualization */}
            <svg className="w-48 h-48 transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#e7e5e4"
                strokeWidth="8"
                strokeDasharray="188.5"
                strokeDashoffset="47.12"
                strokeLinecap="round"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke={getScoreColor(data.score)}
                strokeWidth="8"
                strokeDasharray="188.5"
                strokeDashoffset={188.5 - (188.5 * data.score * 0.75) / 100}
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Vulnerability Distribution */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-stone-200">
          <h2 className="text-xl font-bold text-slate-800 mb-2">취약점 심각도 분포</h2>
          <p className="text-sm text-slate-500 mb-6">
            발견된 취약점을 위험 수준(치명, 높음, 보통, 낮음)에 따라 분류한 현황입니다.
          </p>
          <div className="grid grid-cols-4 gap-2 mb-6">
            <div className="bg-red-50 p-3 rounded-lg text-center border border-red-100">
              <div className="text-red-500 text-xs font-bold mb-1">치명</div>
              <div className="text-2xl font-bold text-red-600">{data.severityCounts.critical}</div>
            </div>
            <div className="bg-orange-50 p-3 rounded-lg text-center border border-orange-100">
              <div className="text-orange-500 text-xs font-bold mb-1">높음</div>
              <div className="text-2xl font-bold text-orange-600">{data.severityCounts.high}</div>
            </div>
            <div className="bg-yellow-50 p-3 rounded-lg text-center border border-yellow-100">
              <div className="text-yellow-600 text-xs font-bold mb-1">보통</div>
              <div className="text-2xl font-bold text-yellow-700">{data.severityCounts.medium}</div>
            </div>
            <div className="bg-green-50 p-3 rounded-lg text-center border border-green-100">
              <div className="text-green-500 text-xs font-bold mb-1">낮음</div>
              <div className="text-2xl font-bold text-green-600">{data.severityCounts.low}</div>
            </div>
          </div>
          {/* Simple bar chart */}
          <div className="flex items-end justify-around h-32 gap-2">
            {[
              { label: '치명', value: data.severityCounts.critical, color: '#ef4444' },
              { label: '높음', value: data.severityCounts.high, color: '#f97316' },
              { label: '보통', value: data.severityCounts.medium, color: '#eab308' },
              { label: '낮음', value: data.severityCounts.low, color: '#22c55e' },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center flex-1">
                <div
                  className="w-full rounded-t-md transition-all"
                  style={{
                    height: `${totalVulns > 0 ? (item.value / totalVulns) * 100 : 0}%`,
                    backgroundColor: item.color,
                    minHeight: item.value > 0 ? '8px' : '0',
                  }}
                />
                <span className="text-xs text-slate-600 mt-2 font-medium">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Action Items */}
      <section className="bg-white rounded-2xl shadow-sm p-6 md:p-8 border border-stone-200">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-800">상세 조치 권고 사항 (Action Plan)</h2>
          <p className="text-slate-500 mt-2">
            각 영역별로 발견된 취약점 내역과 관리자 조치 가이드입니다. 항목을 클릭하여 상세 조치 방법을 확인하세요.
          </p>
        </div>

        <div className="space-y-3">
          {data.actionItems.map((item) => {
            const colors = severityColors[item.severity];
            return (
              <details
                key={item.id}
                className="border border-stone-200 rounded-xl bg-white overflow-hidden transition-all hover:border-slate-300 shadow-sm hover:shadow-md group"
              >
                <summary className="w-full text-left p-4 md:p-5 flex items-center justify-between cursor-pointer focus:outline-none list-none">
                  <div className="flex items-center gap-4">
                    <span
                      className={`px-2.5 py-1 text-xs font-bold rounded-md border ${colors.bg} ${colors.text} ${colors.border} whitespace-nowrap`}
                    >
                      {severityLabels[item.severity]}
                    </span>
                    <div>
                      <div className="text-xs text-slate-500 font-medium mb-0.5">{item.area}</div>
                      <h4 className="text-base font-bold text-slate-800">{item.title}</h4>
                    </div>
                  </div>
                  <span className="text-slate-400 text-sm transform transition-transform duration-300 group-open:rotate-180">
                    ▼
                  </span>
                </summary>
                <div className="bg-stone-50 border-t border-stone-100 px-4 md:px-5 py-4">
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">{item.description}</p>
                  <div className="bg-white border border-stone-200 rounded-lg p-4">
                    <h5 className="text-sm font-bold text-slate-800 mb-2">[조치 가이드]</h5>
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{item.remediation}</p>
                  </div>
                </div>
              </details>
            );
          })}
        </div>
      </section>

      {/* Compliance & Future */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-stone-200">
          <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
            <span className="text-indigo-500 text-xl">✓</span> 컴플라이언스 및 표준 준수
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            <strong>ISMS-P 통제항목 매핑:</strong> 서버 정밀 진단 결과와 연동된 통제 항목 자동 매핑 진행 중입니다.
            상세 리포트 생성 시 반영 예정입니다.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6 border border-stone-200">
          <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
            <span className="text-indigo-500 text-xl">➔</span> 향후 개선 방향
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            {data.targetName}의 보안 점수 {data.score}점은 즉각적인 개선이 필요한 수준입니다. 1차적으로
            '높음' 심각도를 가진 취약점을 우선 조치하여 외부 침입 경로를 차단해야 합니다. 조치 완료 후
            재진단을 통해 점수를 80점 이상으로 향상시키는 것을 목표로 합니다.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center text-xs text-slate-400 py-4 border-t border-stone-200">
        <p>© 2026 CERT SecuAudit 2.0 - AI 기반 보안 자동 진단 플랫폼</p>
        <p className="mt-1">본 보고서는 자동 생성된 것이며, 최종 판단은 보안 전문가의 검토를 권장합니다.</p>
      </footer>
    </div>
  );
}
