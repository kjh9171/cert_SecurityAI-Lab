interface RemediationItem {
  priority: string;
  severity: string;
  title: string;
  desc: string;
  recommendation: string;
  checkItemCode: string;
  checkItemName: string;
  description: string;
  remediation: string;
  checkStandard?: string;
  evidenceLog?: string;
  impact?: string;
}

interface ReportHtmlData {
  targetName: string;
  version: string;
  score: number;
  severityCounts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  actionItems: RemediationItem[];
  complianceRate?: number;
  totalItems?: number;
  passedItems?: number;
  failedItems?: number;
  naItems?: number;
  assessmentDate?: string;
  manager?: string;
  director?: string;
  company?: string;
}

const severityLabels: Record<string, string> = {
  critical: '치명',
  high: '높음',
  medium: '보통',
  low: '낮음',
};

function getScoreColor(score: number): string {
  if (score >= 80) return '#10B981';
  if (score >= 60) return '#F59E0B';
  return '#EF4444';
}

function getScoreLabel(score: number): string {
  if (score >= 80) return '양호';
  if (score >= 60) return '주의';
  return '위험';
}

function getBadgeStyle(severity: string): string {
  switch (severity) {
    case 'critical': return 'background:#EF444420;color:#EF4444;border:1px solid #EF444430;';
    case 'high': return 'background:#F59E0B20;color:#F59E0B;border:1px solid #F59E0B30;';
    case 'medium': return 'background:#3B82F620;color:#3B82F6;border:1px solid #3B82F630;';
    case 'low': return 'background:#10B98120;color:#10B981;border:1px solid #10B98130;';
    default: return 'background:#6B728020;color:#6B7280;border:1px solid #6B728030;';
  }
}

export function generateReportHtml(data: ReportHtmlData): string {
  const totalVulns = data.severityCounts.critical + data.severityCounts.high + data.severityCounts.medium + data.severityCounts.low;
  const scoreColor = getScoreColor(data.score);
  const scoreLabel = getScoreLabel(data.score);
  const today = data.assessmentDate || new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  const company = data.company || '(주)디에이그라운드';
  const scoreLevelText = data.score >= 80 ? '안정적인 상태' : data.score >= 60 ? '개선 필요 상태' : '위험 상태';

  const actionItemsHtml = data.actionItems.map((item, idx) => {
    const severity = item.severity as string;
    const prio = idx + 1;
    return `
    <div style="border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;overflow:hidden;margin-bottom:12px;page-break-inside:avoid;">
      <div style="padding:16px 20px;display:flex;align-items:center;gap:12px;background:#F9FAFB;border-bottom:1px solid #E5E7EB;">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#1F2937;color:#FFFFFF;font-size:12px;font-weight:bold;">${prio}</span>
        <span style="${getBadgeStyle(severity)}padding:4px 10px;border-radius:6px;font-size:12px;font-weight:bold;">${severityLabels[item.severity] || item.severity}</span>
        <div style="flex:1;">
          <div style="font-size:11px;color:#6B7280;margin-bottom:2px;">${item.checkItemCode || ''}</div>
          <div style="font-size:14px;font-weight:bold;color:#111827;">${item.checkItemName || item.title}</div>
        </div>
      </div>
      <div style="padding:16px 20px;">
        <p style="font-size:13px;color:#4B5563;line-height:1.6;margin-bottom:12px;">${item.description || item.desc}</p>
        ${item.impact ? `
        <div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;padding:10px 14px;margin-bottom:12px;">
          <div style="font-size:11px;font-weight:bold;color:#DC2626;margin-bottom:4px;">영향도</div>
          <p style="font-size:12px;color:#7F1D1D;line-height:1.5;margin:0;">${item.impact}</p>
        </div>` : ''}
        ${item.evidenceLog ? `
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:12px;margin-bottom:12px;">
          <div style="font-size:11px;font-weight:bold;color:#475569;margin-bottom:6px;">[근거 자료]</div>
          <pre style="font-size:11px;color:#64748B;line-height:1.6;white-space:pre-wrap;font-family:'Courier New',monospace;margin:0;background:#F1F5F9;padding:8px;border-radius:4px;">${item.evidenceLog}</pre>
        </div>` : ''}
        ${item.checkStandard ? `
        <div style="background:#F0FDF4;border:1px solid #BBF7D0;border-radius:8px;padding:10px 14px;margin-bottom:12px;">
          <div style="font-size:11px;font-weight:bold;color:#16A34A;margin-bottom:4px;">점검 기준</div>
          <p style="font-size:12px;color:#166534;line-height:1.5;margin:0;">${item.checkStandard}</p>
        </div>` : ''}
        <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;padding:12px;">
          <div style="font-size:12px;font-weight:bold;color:#1D4ED8;margin-bottom:6px;">[조치 가이드]</div>
          <pre style="font-size:12px;color:#1E3A5F;line-height:1.6;white-space:pre-wrap;font-family:inherit;margin:0;">${item.remediation || item.recommendation}</pre>
        </div>
      </div>
    </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>서버 보안 진단 보고서 - ${data.targetName}</title>
    <style>
        *{margin:0;padding:0;box-sizing:border-box;}
        body{font-family:'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif;background:#F3F4F6;color:#1F2937;line-height:1.5;font-size:12px;}
        @media print{
          body{background:#FFFFFF;color:#1F2937;}
          .no-print{display:none!important;}
          .page-break{page-break-before:always;break-before:page;}
          @page{size:A4;margin:20mm 15mm;}
        }
        table{width:100%;border-collapse:collapse;font-size:11px;}
        th,td{padding:8px 10px;text-align:left;border:1px solid #E5E7EB;}
        th{background:#F9FAFB;font-weight:600;color:#374151;}
        .cover-page{display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:900px;text-align:center;}
        .signature-table{width:300px;border-collapse:collapse;font-size:11px;}
        .signature-table td{border:1px solid #D1D5DB;padding:6px 12px;text-align:center;}
    </style>
</head>
<body>

    <!-- ===== COVER PAGE ===== -->
    <div class="cover-page" style="padding:60px 40px;">
        <div style="margin-bottom:40px;">
            <div style="width:80px;height:80px;margin:0 auto 16px;background:linear-gradient(135deg,#3B82F6,#06B6D4);border-radius:20px;display:flex;align-items:center;justify-content:center;">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
            </div>
            <p style="color:#06B6D4;font-size:14px;font-weight:600;letter-spacing:2px;margin-bottom:8px;text-transform:uppercase;">CERT SecurityAI Lab</p>
            <h1 style="font-size:32px;font-weight:800;color:#111827;margin-bottom:8px;letter-spacing:-1px;">서버 보안 진단 보고서</h1>
            <div style="width:100px;height:4px;background:linear-gradient(90deg,#3B82F6,#06B6D4);margin:16px auto;border-radius:2px;"></div>
            <p style="font-size:16px;color:#6B7280;font-weight:400;">Server Security Diagnostic Report</p>
        </div>
        <div style="margin-top:60px;text-align:center;">
            <table class="signature-table" style="margin:0 auto;">
                <tr><td style="background:#1F2937;color:#FFFFFF;font-weight:600;padding:8px;" colspan="2">결 재</td></tr>
                <tr><td style="width:50%;font-weight:600;background:#F9FAFB;">담 당 자</td><td style="width:50%;font-weight:600;background:#F9FAFB;">책 임 자</td></tr>
                <tr><td style="height:50px;font-size:13px;color:#374151;">${data.manager || '(서명)'}</td><td style="height:50px;font-size:13px;color:#374151;">${data.director || '(서명)'}</td></tr>
            </table>
        </div>
        <div style="margin-top:80px;border-top:2px solid #E5E7EB;padding-top:24px;text-align:center;">
            <p style="font-size:13px;font-weight:600;color:#111827;">${company}</p>
            <p style="font-size:11px;color:#6B7280;margin-top:4px;">정보보호 관리체계(ISMS) 전담 조직</p>
            <p style="font-size:13px;color:#374151;margin-top:8px;font-weight:500;">${today}</p>
        </div>
    </div>

    <!-- ===== EXECUTIVE SUMMARY ===== -->
    <div class="page-break" style="padding:40px;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;border-bottom:3px solid #111827;padding-bottom:12px;">
            <span style="background:#111827;color:#FFFFFF;font-size:16px;font-weight:bold;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:8px;">Ⅰ</span>
            <h2 style="font-size:22px;font-weight:700;color:#111827;">Executive Summary</h2>
        </div>

        <div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:24px;margin-bottom:24px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:24px;flex-wrap:wrap;">
                <div style="flex:1;min-width:200px;">
                    <h3 style="font-size:15px;font-weight:700;color:#111827;margin-bottom:8px;">${data.targetName}</h3>
                    <div style="display:grid;grid-template-columns:auto 1fr;gap:4px 16px;font-size:12px;">
                        <span style="color:#6B7280;">보고서 버전</span>
                        <span style="font-weight:600;color:#111827;">v${data.version}</span>
                        <span style="color:#6B7280;">진단 일자</span>
                        <span style="font-weight:600;color:#111827;">${today}</span>
                        <span style="color:#6B7280;">작성 기관</span>
                        <span style="font-weight:600;color:#111827;">${company}</span>
                    </div>
                </div>
                <div style="text-align:center;padding:16px 32px;background:#FFFFFF;border-radius:12px;border:1px solid #E5E7EB;">
                    <div style="font-size:40px;font-weight:900;color:${scoreColor};">${data.score}</div>
                    <div style="font-size:12px;color:#6B7280;">/ 100</div>
                    <div style="font-size:11px;font-weight:600;color:${scoreColor};margin-top:4px;">${scoreLabel} (${scoreLevelText})</div>
                </div>
            </div>
        </div>

        <div style="background:#FFFBEB;border-left:4px solid #F59E0B;border-radius:0 8px 8px 0;padding:16px 20px;margin-bottom:24px;">
            <p style="font-size:13px;font-weight:600;color:#92400E;margin-bottom:4px;">📋 개요 (Overview)</p>
            <p style="font-size:12px;color:#78350F;line-height:1.7;">
                본 보고서는 <strong>${data.targetName}</strong>에 대해 수행된 보안 취약점 진단 결과입니다.
                전체 <strong>${data.totalItems || totalVulns || 0}개</strong> 점검 항목 중
                <strong style="color:#16A34A;">${data.passedItems || 0}개 양호</strong>,
                <strong style="color:#DC2626;">${data.failedItems || 0}개 취약</strong>으로
                종합 보안 점수는 <strong style="color:${scoreColor};">${data.score}/100 (${scoreLabel})</strong>입니다.
                ${data.failedItems && data.failedItems > 0
                  ? `특히 <strong style="color:#DC2626;">${data.severityCounts.critical}건의 치명적</strong> 취약점과 <strong style="color:#F97316;">${data.severityCounts.high}건의 높은</strong> 위험 취약점이 발견되어 신속한 조치가 필요합니다.`
                  : '시스템이 비교적 안정적인 상태를 유지하고 있습니다.'}
            </p>
        </div>

        <!-- Severity distribution -->
        <h3 style="font-size:15px;font-weight:700;color:#111827;margin-bottom:12px;">취약점 심각도 분포</h3>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:24px;">
            <div style="text-align:center;padding:16px;border-radius:10px;border:1px solid #FECACA;background:#FEF2F2;">
                <div style="font-size:28px;font-weight:900;color:#DC2626;">${data.severityCounts.critical}</div>
                <div style="font-size:11px;color:#991B1B;font-weight:600;">치명 (Critical)</div>
            </div>
            <div style="text-align:center;padding:16px;border-radius:10px;border:1px solid #FED7AA;background:#FFF7ED;">
                <div style="font-size:28px;font-weight:900;color:#F97316;">${data.severityCounts.high}</div>
                <div style="font-size:11px;color:#9A3412;font-weight:600;">높음 (High)</div>
            </div>
            <div style="text-align:center;padding:16px;border-radius:10px;border:1px solid #BFDBFE;background:#EFF6FF;">
                <div style="font-size:28px;font-weight:900;color:#3B82F6;">${data.severityCounts.medium}</div>
                <div style="font-size:11px;color:#1E40AF;font-weight:600;">보통 (Medium)</div>
            </div>
            <div style="text-align:center;padding:16px;border-radius:10px;border:1px solid #A7F3D0;background:#ECFDF5;">
                <div style="font-size:28px;font-weight:900;color:#10B981;">${data.severityCounts.low}</div>
                <div style="font-size:11px;color:#065F46;font-weight:600;">낮음 (Low)</div>
            </div>
        </div>

        ${data.totalItems && data.totalItems > 0 ? `
        <!-- Compliance summary -->
        <h3 style="font-size:15px;font-weight:700;color:#111827;margin-bottom:12px;">점검 결과 요약</h3>
        <table style="margin-bottom:24px;">
            <thead>
                <tr>
                    <th>구분</th>
                    <th style="text-align:center;">전체 항목</th>
                    <th style="text-align:center;">양호</th>
                    <th style="text-align:center;">취약</th>
                    <th style="text-align:center;">N/A</th>
                    <th style="text-align:center;">준수율</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td style="font-weight:600;">${data.targetName}</td>
                    <td style="text-align:center;">${data.totalItems}</td>
                    <td style="text-align:center;color:#16A34A;font-weight:600;">${data.passedItems || 0}</td>
                    <td style="text-align:center;color:#DC2626;font-weight:600;">${data.failedItems || 0}</td>
                    <td style="text-align:center;color:#6B7280;">${data.naItems || 0}</td>
                    <td style="text-align:center;font-weight:600;color:${scoreColor};">${data.complianceRate || data.score}%</td>
                </tr>
            </tbody>
        </table>
        ` : ''}
    </div>

    <!-- ===== DETAILED FINDINGS ===== -->
    <div class="page-break" style="padding:40px;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;border-bottom:3px solid #111827;padding-bottom:12px;">
            <span style="background:#111827;color:#FFFFFF;font-size:16px;font-weight:bold;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:8px;">Ⅱ</span>
            <h2 style="font-size:22px;font-weight:700;color:#111827;">상세 점검 결과 및 조치 권고사항</h2>
        </div>
        <p style="font-size:12px;color:#6B7280;margin-bottom:20px;line-height:1.6;">
            각 항목별 발견된 취약점 내역과 상세 조치 방법입니다. 심각도가 높은 항목부터 우선적으로 조치를 수행하시기 바랍니다.
        </p>
        ${data.actionItems.length > 0 ? actionItemsHtml : `
        <div style="text-align:center;padding:48px 24px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;">
            <div style="font-size:40px;margin-bottom:12px;">✅</div>
            <h3 style="font-size:16px;font-weight:700;color:#111827;margin-bottom:8px;">취약점이 발견되지 않았습니다</h3>
            <p style="font-size:12px;color:#6B7280;">모든 점검 항목이 양호 상태입니다.</p>
        </div>
        `}
    </div>

    <!-- ===== APPENDIX / FOOTER ===== -->
    <div class="page-break" style="padding:40px;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;border-bottom:3px solid #111827;padding-bottom:12px;">
            <span style="background:#111827;color:#FFFFFF;font-size:16px;font-weight:bold;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:8px;">Ⅲ</span>
            <h2 style="font-size:22px;font-weight:700;color:#111827;">부록</h2>
        </div>

        <div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:20px;margin-bottom:20px;">
            <h3 style="font-size:14px;font-weight:700;color:#111827;margin-bottom:8px;">ISMS-P 통제항목 매핑</h3>
            <p style="font-size:12px;color:#6B7280;line-height:1.6;">
                본 진단 결과는 KISA ISMS-P 인증 기준의 통제항목과 연계되어 분석되었습니다.
                발견된 취약점은 ISMS-P 80개 통제항목 중 관련 항목에 자동 매핑되며,
                상세 매핑 결과는 시스템 내 통합 보고서 기능을 통해 확인하실 수 있습니다.
            </p>
        </div>

        <div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:20px;margin-bottom:20px;">
            <h3 style="font-size:14px;font-weight:700;color:#111827;margin-bottom:8px;">조치 권고사항 요약</h3>
            <p style="font-size:12px;color:#6B7280;line-height:1.6;">
                ${data.targetName}의 보안 점수 <strong>${data.score}점</strong>은 ${scoreLevelText}입니다.
                ${data.failedItems && data.failedItems > 0
                  ? `1차적으로 '치명' 및 '높음' 심각도의 취약점을 우선 조치하여 외부 침입 경로를 차단해야 합니다.
                     조치 완료 후 재진단을 통해 점수를 80점 이상으로 향상시키는 것을 목표로 합니다.`
                  : '현재 보안 상태를 유지하기 위해 지속적인 모니터링과 정기 진단을 권장합니다.'}
            </p>
        </div>

        <div style="text-align:center;border-top:1px solid #E5E7EB;padding-top:24px;margin-top:40px;">
            <p style="font-size:11px;color:#9CA3AF;">© ${new Date().getFullYear()} ${company} - All Rights Reserved</p>
            <p style="font-size:10px;color:#D1D5DB;margin-top:4px;">본 보고서는 CERT SecurityAI Lab AI 엔진에 의해 자동 생성되었습니다. 최종 판단은 보안 전문가의 검토를 권장합니다.</p>
        </div>
    </div>

</body>
</html>`;
}
