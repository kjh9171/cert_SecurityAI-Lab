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
    impact?: string;
    evidenceLog?: string;
  }>;
  company?: string;
  manager?: string;
  director?: string;
  assessmentDate?: string;
  totalItems?: number;
  passedItems?: number;
  failedItems?: number;
  naItems?: number;
  complianceRate?: number;
  approvedBy?: { name: string | null; email: string | null };
  approvedAt?: string;
  approvalComment?: string;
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

const severityColors: Record<string, { bg: string; text: string; border: string; lightBg: string }> = {
  critical: { bg: '#DC2626', text: '#DC2626', border: '#FECACA', lightBg: '#FEF2F2' },
  high: { bg: '#F97316', text: '#F97316', border: '#FED7AA', lightBg: '#FFF7ED' },
  medium: { bg: '#3B82F6', text: '#3B82F6', border: '#BFDBFE', lightBg: '#EFF6FF' },
  low: { bg: '#10B981', text: '#10B981', border: '#A7F3D0', lightBg: '#ECFDF5' },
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
  const scoreColor = getScoreColor(data.score);
  const scoreLabel = getScoreLabel(data.score);
  const today = data.assessmentDate || data.scanDate || new Date().toLocaleDateString('ko-KR');
  const company = data.company || '(주)디에이그라운드';

  return (
    <div ref={reportRef} className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 bg-gray-50 print:bg-white">
      {/* ===== COVER PAGE ===== */}
      <section className="min-h-[800px] flex flex-col justify-center items-center text-center bg-white rounded-2xl shadow-sm border border-gray-200 p-8 md:p-16 print:shadow-none print:border-none">
        <div className="mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
            </svg>
          </div>
          <p className="text-cyan-500 text-sm font-semibold tracking-widest mb-2 uppercase">CERT SecurityAI Lab</p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3 tracking-tight">
            서버 보안 진단 보고서
          </h1>
          <div className="w-24 h-1 mx-auto bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full mb-4" />
          <p className="text-gray-500 text-base">Server Security Diagnostic Report</p>
        </div>

        <div className="mt-12">
          <table className="w-72 mx-auto border-collapse text-sm">
            <thead>
              <tr>
                <th colSpan={2} className="bg-gray-900 text-white py-2 px-4 font-semibold">결 재</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 bg-gray-50 font-semibold py-2 px-4 w-1/2">담 당 자</td>
                <td className="border border-gray-300 bg-gray-50 font-semibold py-2 px-4 w-1/2">책 임 자</td>
              </tr>
              <tr>
                <td className="border border-gray-300 py-4 px-4 text-gray-700 font-medium">{data.manager || '(서명)'}</td>
                <td className="border border-gray-300 py-4 px-4 text-gray-700 font-medium">{data.director || '(서명)'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-16 border-t border-gray-200 pt-6 text-center">
          <p className="font-semibold text-gray-800">{company}</p>
          <p className="text-xs text-gray-500 mt-1">정보보호 관리체계(ISMS) 전담 조직</p>
          <p className="text-sm text-gray-600 mt-2 font-medium">{today}</p>
        </div>
      </section>

      {/* ===== EXECUTIVE SUMMARY ===== */}
      <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8 print:shadow-none">
        <div className="flex items-center gap-3 mb-6 border-b-2 border-gray-900 pb-3">
          <span className="bg-gray-900 text-white font-bold w-9 h-9 flex items-center justify-center rounded-lg text-sm">Ⅰ</span>
          <h2 className="text-xl font-bold text-gray-900">Executive Summary</h2>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 mb-6">
          <div className="flex flex-col md:flex-row justify-between gap-6">
            <div className="flex-1">
              <h3 className="font-bold text-gray-900 text-base mb-2">{data.targetName}</h3>
              <div className="grid grid-cols-[auto_1fr] gap-1.5 text-sm">
                <span className="text-gray-500">보고서 버전</span>
                <span className="font-semibold text-gray-800">v{data.version}</span>
                <span className="text-gray-500">진단 일자</span>
                <span className="font-semibold text-gray-800">{today}</span>
                <span className="text-gray-500">작성 기관</span>
                <span className="font-semibold text-gray-800">{company}</span>
                {data.targetIp && (
                  <>
                    <span className="text-gray-500">대상 IP</span>
                    <span className="font-semibold text-gray-800 font-mono">{data.targetIp}</span>
                  </>
                )}
              </div>
            </div>
            <div className="text-center p-4 bg-white rounded-xl border border-gray-200 min-w-[140px]">
              <div className="text-4xl font-black" style={{ color: scoreColor }}>{data.score}</div>
              <div className="text-xs text-gray-500">/ 100</div>
              <div className="text-xs font-bold mt-1" style={{ color: scoreColor }}>{scoreLabel}</div>
            </div>
          </div>
        </div>

        <div className="bg-amber-50 border-l-4 border-amber-400 rounded-r-lg p-4 mb-6">
          <p className="text-sm font-semibold text-amber-800 mb-1">📋 개요 (Overview)</p>
          <p className="text-xs text-amber-900 leading-relaxed">
            본 보고서는 <strong>{data.targetName}</strong>에 대해 수행된 보안 취약점 진단 결과입니다.<br />
            전체 <strong>{data.totalItems || totalVulns || 0}개</strong> 점검 항목 중
            <strong className="text-green-700"> {data.passedItems || 0}개 양호</strong>,
            <strong className="text-red-700"> {data.failedItems || 0}개 취약</strong>으로
            종합 보안 점수는 <strong style={{ color: scoreColor }}>{data.score}/100 ({scoreLabel})</strong>입니다.
            {data.failedItems && data.failedItems > 0
              ? ` 특히 <strong className="text-red-600">{data.severityCounts.critical}건의 치명적</strong> 취약점과 <strong className="text-orange-600">{data.severityCounts.high}건의 높은</strong> 위험 취약점이 발견되어 신속한 조치가 필요합니다.`
              : ' 시스템이 비교적 안정적인 상태를 유지하고 있습니다.'}
          </p>
        </div>

        {/* Severity Distribution */}
        <h3 className="font-bold text-gray-800 text-sm mb-3">취약점 심각도 분포</h3>
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { label: '치명 (Critical)', value: data.severityCounts.critical, colors: severityColors.critical },
            { label: '높음 (High)', value: data.severityCounts.high, colors: severityColors.high },
            { label: '보통 (Medium)', value: data.severityCounts.medium, colors: severityColors.medium },
            { label: '낮음 (Low)', value: data.severityCounts.low, colors: severityColors.low },
          ].map((item) => (
            <div key={item.label} className="text-center p-3 rounded-lg border" style={{ borderColor: item.colors.border, background: item.colors.lightBg }}>
              <div className="text-2xl font-black" style={{ color: item.colors.text }}>{item.value}</div>
              <div className="text-[10px] font-semibold mt-1" style={{ color: item.colors.text }}>{item.label}</div>
            </div>
          ))}
        </div>

        {data.totalItems && data.totalItems > 0 && (
          <>
            <h3 className="font-bold text-gray-800 text-sm mb-3">점검 결과 요약</h3>
            <table className="w-full text-xs border-collapse mb-4">
              <thead>
                <tr className="bg-gray-100 text-gray-600">
                  <th className="p-2 text-left font-semibold">구분</th>
                  <th className="p-2 text-center font-semibold">전체</th>
                  <th className="p-2 text-center font-semibold">양호</th>
                  <th className="p-2 text-center font-semibold">취약</th>
                  <th className="p-2 text-center font-semibold">N/A</th>
                  <th className="p-2 text-center font-semibold">준수율</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-200">
                  <td className="p-2 font-medium">{data.targetName}</td>
                  <td className="p-2 text-center">{data.totalItems}</td>
                  <td className="p-2 text-center text-green-600 font-semibold">{data.passedItems || 0}</td>
                  <td className="p-2 text-center text-red-600 font-semibold">{data.failedItems || 0}</td>
                  <td className="p-2 text-center text-gray-500">{data.naItems || 0}</td>
                  <td className="p-2 text-center font-semibold" style={{ color: scoreColor }}>{data.complianceRate || data.score}%</td>
                </tr>
              </tbody>
            </table>
          </>
        )}
      </section>

      {/* ===== DETAILED FINDINGS ===== */}
      <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8 print:shadow-none print:break-before-page">
        <div className="flex items-center gap-3 mb-6 border-b-2 border-gray-900 pb-3">
          <span className="bg-gray-900 text-white font-bold w-9 h-9 flex items-center justify-center rounded-lg text-sm">Ⅱ</span>
          <h2 className="text-xl font-bold text-gray-900">상세 점검 결과 및 조치 권고사항</h2>
        </div>
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          각 항목별 발견된 취약점 내역과 상세 조치 방법입니다. 심각도가 높은 항목부터 우선적으로 조치를 수행하시기 바랍니다.
        </p>

        {data.actionItems.length > 0 ? (
          <div className="space-y-3">
            {data.actionItems.map((item, idx) => {
              const colors = severityColors[item.severity];
              return (
                <details key={item.id || idx} className="border border-gray-200 rounded-xl bg-white overflow-hidden transition-all hover:border-gray-300 shadow-sm">
                  <summary className="w-full text-left p-4 md:p-5 flex items-center justify-between cursor-pointer list-none bg-gray-50 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-800 text-white text-xs font-bold shrink-0">
                        {idx + 1}
                      </span>
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-md border whitespace-nowrap`}
                        style={{ background: colors.lightBg, color: colors.text, borderColor: colors.border }}>
                        {severityLabels[item.severity]}
                      </span>
                      <div>
                        {item.checkItemCode && <div className="text-[10px] text-gray-400 mb-0.5">{item.checkItemCode}</div>}
                        <h4 className="text-sm font-bold text-gray-800">{item.checkItemName || item.title}</h4>
                      </div>
                    </div>
                    <span className="text-gray-400 text-sm transition-transform duration-300 group-open:rotate-180">▼</span>
                  </summary>
                  <div className="p-4 md:p-5">
                    <p className="text-sm text-gray-600 leading-relaxed mb-4">{item.description || item.desc}</p>
                    {item.impact && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
                        <span className="text-xs font-bold text-red-600 block mb-1">영향도</span>
                        <p className="text-xs text-red-800 leading-relaxed">{item.impact}</p>
                      </div>
                    )}
                    {item.evidenceLog && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 mb-3">
                        <span className="text-xs font-bold text-slate-600 block mb-1">근거 자료</span>
                        <pre className="text-xs text-slate-600 whitespace-pre-wrap font-mono bg-slate-100 p-2 rounded">{item.evidenceLog}</pre>
                      </div>
                    )}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <span className="text-xs font-bold text-blue-700 block mb-2">[조치 가이드]</span>
                      <pre className="text-sm text-blue-900 leading-relaxed whitespace-pre-wrap font-sans">{item.remediation || item.recommendation}</pre>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-gray-50 border border-gray-200 rounded-xl">
            <div className="text-4xl mb-3">✅</div>
            <h3 className="text-base font-bold text-gray-800 mb-2">취약점이 발견되지 않았습니다</h3>
            <p className="text-sm text-gray-500">모든 점검 항목이 양호 상태입니다.</p>
          </div>
        )}
      </section>

      {/* ===== APPROVAL RECORD ===== */}
      {data.approvedBy && (
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8 print:shadow-none">
          <div className="flex items-center gap-3 mb-4 border-b-2 border-gray-900 pb-3">
            <span className="bg-gray-900 text-white font-bold w-9 h-9 flex items-center justify-center rounded-lg text-sm">ⅰ</span>
            <h2 className="text-xl font-bold text-gray-900">승인 정보</h2>
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-sm">
            <span className="text-gray-500 font-semibold">승인자</span>
            <span className="text-gray-800">{data.approvedBy.name || data.approvedBy.email || '알 수 없음'}</span>
            {data.approvedAt && (
              <>
                <span className="text-gray-500 font-semibold">승인일시</span>
                <span className="text-gray-800">{new Date(data.approvedAt).toLocaleString('ko-KR')}</span>
              </>
            )}
            {data.approvalComment && (
              <>
                <span className="text-gray-500 font-semibold">승인 코멘트</span>
                <span className="text-gray-800">{data.approvalComment}</span>
              </>
            )}
          </div>
        </section>
      )}

      {/* ===== APPENDIX ===== */}
      <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8 print:shadow-none print:break-before-page">
        <div className="flex items-center gap-3 mb-6 border-b-2 border-gray-900 pb-3">
          <span className="bg-gray-900 text-white font-bold w-9 h-9 flex items-center justify-center rounded-lg text-sm">Ⅲ</span>
          <h2 className="text-xl font-bold text-gray-900">부록</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
            <h3 className="font-bold text-gray-800 text-sm mb-2">ISMS-P 통제항목 매핑</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              본 진단 결과는 KISA ISMS-P 인증 기준의 통제항목과 연계되어 분석되었습니다.
              발견된 취약점은 ISMS-P 80개 통제항목 중 관련 항목에 자동 매핑되며,
              상세 매핑 결과는 시스템 내 통합 보고서 기능을 통해 확인하실 수 있습니다.
            </p>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
            <h3 className="font-bold text-gray-800 text-sm mb-2">조치 권고사항 요약</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              {data.targetName}의 보안 점수 <strong>{data.score}점</strong>은
              {data.score >= 80 ? ' 안정적인 상태' : data.score >= 60 ? ' 개선 필요 상태' : ' 위험 상태'}입니다.
              {data.failedItems && data.failedItems > 0
                ? ' 1차적으로 치명 및 높음 심각도의 취약점을 우선 조치하여 외부 침입 경로를 차단해야 합니다. 조치 완료 후 재진단을 통해 점수를 80점 이상으로 향상시키는 것을 목표로 합니다.'
                : ' 현재 보안 상태를 유지하기 위해 지속적인 모니터링과 정기 진단을 권장합니다.'}
            </p>
          </div>
        </div>

        <div className="text-center border-t border-gray-200 pt-6 mt-8">
          <p className="text-[10px] text-gray-400">© {new Date().getFullYear()} {company} - All Rights Reserved</p>
          <p className="text-[9px] text-gray-300 mt-1">본 보고서는 CERT SecurityAI Lab AI 엔진에 의해 자동 생성되었습니다. 최종 판단은 보안 전문가의 검토를 권장합니다.</p>
        </div>
      </section>
    </div>
  );
}
