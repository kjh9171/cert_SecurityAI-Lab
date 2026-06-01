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

  const actionItemsHtml = data.actionItems.map((item) => {
    const severity = item.severity === 'critical' ? 'critical' : item.severity === 'high' ? 'high' : item.severity === 'medium' ? 'medium' : 'low';
    return `
    <div style="border:1px solid rgba(31,41,55,0.8);border-radius:12px;background:#111827;overflow:hidden;margin-bottom:12px;">
      <div style="padding:16px 20px;display:flex;align-items:center;gap:12px;">
        <span style="${getBadgeStyle(severity)}padding:4px 10px;border-radius:6px;font-size:12px;font-weight:bold;">${severityLabels[item.severity] || item.severity}</span>
        <div>
          <div style="font-size:12px;color:#94A3B8;margin-bottom:2px;">${item.checkItemCode}</div>
          <div style="font-size:15px;font-weight:bold;color:#F1F5F9;">${item.checkItemName || item.title}</div>
        </div>
      </div>
      <div style="background:#0D1321;padding:16px 20px;border-top:1px solid rgba(31,41,55,0.8);">
        <p style="font-size:13px;color:#94A3B8;line-height:1.6;margin-bottom:12px;">${item.description || item.desc}</p>
        ${item.checkStandard ? `
        <div style="background:#111827;border:1px solid #06B6D420;border-radius:8px;padding:12px;margin-bottom:12px;">
          <div style="font-size:11px;font-weight:bold;color:#06B6D4;margin-bottom:6px;">[점검 기준]</div>
          <pre style="font-size:12px;color:#94A3B8;line-height:1.6;white-space:pre-wrap;font-family:inherit;margin:0;">${item.checkStandard}</pre>
        </div>` : ''}
        ${item.evidenceLog ? `
        <div style="background:#111827;border:1px solid #8B5CF620;border-radius:8px;padding:12px;margin-bottom:12px;">
          <div style="font-size:11px;font-weight:bold;color:#8B5CF6;margin-bottom:6px;">[근거 자료]</div>
          <pre style="font-size:11px;color:#94A3B8;line-height:1.6;white-space:pre-wrap;font-family:monospace;margin:0;">${item.evidenceLog}</pre>
        </div>` : ''}
        <div style="background:#111827;border:1px solid rgba(31,41,55,0.8);border-radius:8px;padding:12px;">
          <div style="font-size:13px;font-weight:bold;color:#F1F5F9;margin-bottom:8px;">[조치 가이드]</div>
          <pre style="font-size:12px;color:#94A3B8;line-height:1.6;white-space:pre-wrap;font-family:inherit;margin:0;">${item.remediation || item.recommendation}</pre>
        </div>
      </div>
    </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>보안 진단 보고서 - ${data.targetName}</title>
    <style>
        *{margin:0;padding:0;box-sizing:border-box;}
        body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans KR',sans-serif;background:#080B11;color:#F1F5F9;line-height:1.5;}
        @media print{body{background:white;color:#1e293b;}.card,.action-item,.header{background:white!important;border-color:#e5e7eb!important;}.header h1{color:#0891B2!important;}p,.label,.bar-label,.footer-text{color:#64748b!important;}}
    </style>
</head>
<body>
    <div style="max-width:960px;margin:0 auto;padding:32px;">
        <div style="background:#0D1321;border-radius:16px;padding:32px;border:1px solid rgba(31,41,55,0.8);margin-bottom:32px;" class="header">
            <h1 style="font-size:32px;font-weight:bold;color:#06B6D4;margin-bottom:8px;">통합 서버 보안 진단 보고서</h1>
            <p style="color:#94A3B8;font-size:16px;">${data.targetName} 시스템 안정성 및 취약점 평가 결과</p>
            <div style="background:#111827;border-radius:12px;padding:16px;margin-top:16px;display:grid;grid-template-columns:auto auto;gap:8px 32px;font-size:14px;">
                <span class="label" style="color:#94A3B8;">진단 대상</span>
                <span class="value" style="color:#F1F5F9;font-weight:600;text-align:right;">${data.targetName}</span>
                <span class="label" style="color:#94A3B8;">진단 버전</span>
                <span class="value" style="color:#F1F5F9;font-weight:600;text-align:right;">v${data.version}</span>
                <span class="label" style="color:#94A3B8;">진단 일자</span>
                <span class="value" style="color:#F1F5F9;font-weight:600;text-align:right;">${new Date().toLocaleDateString('ko-KR')}</span>
            </div>
            <div style="background:#F59E0B10;border-left:4px solid #F59E0B;border-radius:0 8px 8px 0;padding:16px;margin-top:16px;">
                <p style="color:#F59E0B;font-weight:600;">⚠ 개요 (Executive Summary)</p>
                <p style="color:#94A3B8;font-size:14px;margin-top:4px;">본 보고서는 ${data.targetName}에 대해 수행된 다각적 보안 진단 결과입니다. 현재 종합 보안 점수는 <strong style="color:#F1F5F9;">${data.score}/100 (${scoreLabel} 단계)</strong>로, 시스템 안정성을 확보하기 위해 취약점별 우선 조치가 시급합니다.</p>
            </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:24px;">
            <div class="card" style="background:#0D1321;border-radius:16px;padding:24px;border:1px solid rgba(31,41,55,0.8);">
                <h2 style="font-size:18px;font-weight:bold;color:#F1F5F9;margin-bottom:16px;">종합 보안 점수</h2>
                <div style="text-align:center;padding:24px;">
                    <div style="font-size:64px;font-weight:900;color:${scoreColor};">${data.score}</div>
                    <div style="font-size:14px;color:#94A3B8;">/ 100 (${scoreLabel})</div>
                </div>
            </div>
            <div class="card" style="background:#0D1321;border-radius:16px;padding:24px;border:1px solid rgba(31,41,55,0.8);">
                <h2 style="font-size:18px;font-weight:bold;color:#F1F5F9;margin-bottom:16px;">취약점 심각도 분포</h2>
                <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px;">
                    <div style="text-align:center;padding:12px;border-radius:8px;background:#EF444410;border:1px solid #EF444430;">
                        <div style="font-size:24px;font-weight:bold;color:#EF4444;">${data.severityCounts.critical}</div>
                        <div style="font-size:12px;color:#94A3B8;">치명</div>
                    </div>
                    <div style="text-align:center;padding:12px;border-radius:8px;background:#F59E0B10;border:1px solid #F59E0B30;">
                        <div style="font-size:24px;font-weight:bold;color:#F59E0B;">${data.severityCounts.high}</div>
                        <div style="font-size:12px;color:#94A3B8;">높음</div>
                    </div>
                    <div style="text-align:center;padding:12px;border-radius:8px;background:#3B82F610;border:1px solid #3B82F630;">
                        <div style="font-size:24px;font-weight:bold;color:#3B82F6;">${data.severityCounts.medium}</div>
                        <div style="font-size:12px;color:#94A3B8;">보통</div>
                    </div>
                    <div style="text-align:center;padding:12px;border-radius:8px;background:#10B98110;border:1px solid #10B98130;">
                        <div style="font-size:24px;font-weight:bold;color:#10B981;">${data.severityCounts.low}</div>
                        <div style="font-size:12px;color:#94A3B8;">낮음</div>
                    </div>
                </div>
                <div style="display:flex;align-items:flex-end;justify-content:space-around;height:120px;gap:8px;">
                    <div style="display:flex;flex-direction:column;align-items:center;flex:1;">
                        <div style="width:100%;background:#EF4444;border-radius:4px 4px 0 0;height:${totalVulns > 0 ? (data.severityCounts.critical / totalVulns) * 100 : 0}%;min-height:${data.severityCounts.critical > 0 ? '8px' : '0'};"></div>
                        <span style="font-size:12px;color:#94A3B8;margin-top:8px;">치명</span>
                    </div>
                    <div style="display:flex;flex-direction:column;align-items:center;flex:1;">
                        <div style="width:100%;background:#F59E0B;border-radius:4px 4px 0 0;height:${totalVulns > 0 ? (data.severityCounts.high / totalVulns) * 100 : 0}%;min-height:${data.severityCounts.high > 0 ? '8px' : '0'};"></div>
                        <span style="font-size:12px;color:#94A3B8;margin-top:8px;">높음</span>
                    </div>
                    <div style="display:flex;flex-direction:column;align-items:center;flex:1;">
                        <div style="width:100%;background:#3B82F6;border-radius:4px 4px 0 0;height:${totalVulns > 0 ? (data.severityCounts.medium / totalVulns) * 100 : 0}%;min-height:${data.severityCounts.medium > 0 ? '8px' : '0'};"></div>
                        <span style="font-size:12px;color:#94A3B8;margin-top:8px;">보통</span>
                    </div>
                    <div style="display:flex;flex-direction:column;align-items:center;flex:1;">
                        <div style="width:100%;background:#10B981;border-radius:4px 4px 0 0;height:${totalVulns > 0 ? (data.severityCounts.low / totalVulns) * 100 : 0}%;min-height:${data.severityCounts.low > 0 ? '8px' : '0'};"></div>
                        <span style="font-size:12px;color:#94A3B8;margin-top:8px;">낮음</span>
                    </div>
                </div>
            </div>
        </div>

        <div class="card" style="background:#0D1321;border-radius:16px;padding:24px;border:1px solid rgba(31,41,55,0.8);margin-bottom:24px;">
            <h2 style="font-size:18px;font-weight:bold;color:#F1F5F9;margin-bottom:16px;">상세 조치 권고 사항 (Action Plan)</h2>
            ${actionItemsHtml}
        </div>

        <div style="text-align:center;font-size:12px;color:#475569;padding:24px 0;border-top:1px solid rgba(31,41,55,0.8);margin-top:32px;" class="footer">
            <p class="footer-text">© 2026 CERT SecuAudit 2.0 - AI 기반 보안 자동 진단 플랫폼</p>
            <p class="footer-text" style="margin-top:4px;">본 보고서는 자동 생성된 것이며, 최종 판단은 보안 전문가의 검토를 권장합니다.</p>
        </div>
    </div>
</body>
</html>`;
}
