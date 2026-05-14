// ============================================================
// 감사 문서 서버측 생성 로직
// ISMS-P / ISO 27001 감사 문서 자동 생성
// ============================================================

import { AuditReport } from '@prisma/client';

interface Finding {
  title: string;
  severity: string;
  description: string;
  recommendation: string;
  ismsControl: string;
  isoControl: string;
  ismsDomain: string;
}

interface GapAnalysisSection {
  domainId: string;
  domainName: string;
  totalControls: number;
  compliant: number;
  nonCompliant: number;
  partialCompliant: number;
  notAssessed: number;
  findings: Finding[];
}

// 감사 문서 - 갭 분석 보고서 생성
export function generateGapAnalysisReport(
  report: AuditReport & { user: { name: string; email: string } | null },
  findings: Finding[]
): {
  title: string;
  metadata: {
    reportId: string;
    companyName: string;
    auditor: string;
    auditDate: string;
    scope: string;
    standard: string;
  };
  executiveSummary: {
    totalFindings: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    complianceRate: number;
    overallRiskLevel: string;
    topRecommendations: string[];
  };
  gapAnalysis: GapAnalysisSection[];
  remediationPlan: {
    priority: string;
    action: string;
    responsible: string;
    deadline: string;
    status: string;
  }[];
  conclusion: string;
} {
  const criticalCount = findings.filter(f => f.severity === 'CRITICAL').length;
  const highCount = findings.filter(f => f.severity === 'HIGH').length;
  const mediumCount = findings.filter(f => f.severity === 'MEDIUM').length;
  const lowCount = findings.filter(f => f.severity === 'LOW').length;

  // 도메인별 그룹핑
  const domainGroups = groupByDomain(findings);

  // 위험도 평가
  let overallRiskLevel = 'LOW';
  if (criticalCount > 0) overallRiskLevel = 'CRITICAL';
  else if (highCount > 2) overallRiskLevel = 'HIGH';
  else if (highCount > 0 || mediumCount > 3) overallRiskLevel = 'MEDIUM';

  // 순위별 권고사항
  const topRecommendations = generateTopRecommendations(findings, criticalCount, highCount);

  // 조치 계획 생성
  const remediationPlan = generateRemediationPlan(findings);

  return {
    title: 'ISMS-P/ISO 27001 갭 분석 보고서',
    metadata: {
      reportId: report.id,
      companyName: report.user?.email?.split('@')[1] || '개인',
      auditor: 'CERTLAB AI Inc. 자동 분석 시스템',
      auditDate: report.createdAt.toISOString(),
      scope: `서버 보안 진단 - ${report.fileName || 'Unknown'}`,
      standard: 'ISMS-P (PIMS) / ISO/IEC 27001:2022',
    },
    executiveSummary: {
      totalFindings: findings.length,
      critical: criticalCount,
      high: highCount,
      medium: mediumCount,
      low: lowCount,
      complianceRate: calculateComplianceRate(findings),
      overallRiskLevel,
      topRecommendations,
    },
    gapAnalysis: domainGroups,
    remediationPlan,
    conclusion: generateConclusion(findings, overallRiskLevel),
  };
}

// 도메인별 그룹핑
function groupByDomain(findings: Finding[]): GapAnalysisSection[] {
  const domainMap = new Map<string, Finding[]>();

  // ISMS-P 도메인 초기화
  const domains = [
    { id: 'SECURITY_POLICY', name: '보안정책', total: 3 },
    { id: 'ASSET_MANAGEMENT', name: '자산관리', total: 4 },
    { id: 'HUMAN_RESOURCE', name: '인적보안', total: 5 },
    { id: 'PHYSICAL_SECURITY', name: '물리적 보안', total: 4 },
    { id: 'ACCESS_CONTROL', name: '접근통제', total: 6 },
    { id: 'OPERATIONS_SECURITY', name: '운영보안', total: 8 },
    { id: 'COMMUNICATIONS_SECURITY', name: '통신보안', total: 3 },
    { id: 'CRYPTOGRAPHY', name: '암호화', total: 2 },
    { id: 'SUPPLIER_RELATIONSHIPS', name: '공급자 관계', total: 2 },
    { id: 'INCIDENT_MANAGEMENT', name: '보안사고 관리', total: 4 },
    { id: 'BUSINESS_CONTINUITY', name: '비즈니스 연속성', total: 3 },
    { id: 'COMPLIANCE', name: '준수', total: 4 },
  ];

  findings.forEach(f => {
    const domain = f.ismsDomain || 'OPERATIONS_SECURITY';
    if (!domainMap.has(domain)) domainMap.set(domain, []);
    domainMap.get(domain)!.push(f);
  });

  return domains.map(d => {
    const domainFindings = domainMap.get(d.id) || [];
    return {
      domainId: d.id,
      domainName: d.name,
      totalControls: d.total,
      compliant: d.total - domainFindings.length,
      nonCompliant: domainFindings.filter(f => f.severity === 'CRITICAL' || f.severity === 'HIGH').length,
      partialCompliant: domainFindings.filter(f => f.severity === 'MEDIUM' || f.severity === 'LOW').length,
      notAssessed: 0,
      findings: domainFindings,
    };
  });
}

// 위험도별 순위 권고사항
function generateTopRecommendations(
  findings: Finding[],
  criticalCount: number,
  highCount: number
): string[] {
  const recs: string[] = [];

  if (criticalCount > 0) {
    const criticalItems = findings.filter(f => f.severity === 'CRITICAL');
    recs.push(
      `🔴 CRITICAL 취약점 ${criticalCount}건에 대한 즉각적인 보안 패치가 필요합니다. ` +
      `${criticalItems.map(f => f.title).join(', ')} 항목을 최우선으로 조치하세요.`
    );
  }

  if (highCount > 0) {
    recs.push(
      `🟠 HIGH 취약점 ${highCount}건에 대해 7일 이내 보안 패치를 적용하고, ` +
      `해당 제어항목(ISMS-P)에 대한 준수 여부를 재점검하세요.`
    );
  }

  recs.push(
    '취약점 유형별 ISMS-P 통제항목 매핑 결과를 기반으로 ' +
    '취약점 관리 프로세스를 정비하고, 정기적인 보안 진단 주기를 수립하세요.'
  );

  return recs;
}

// 조치 계획 생성
function generateRemediationPlan(findings: Finding[]): {
  priority: string;
  action: string;
  responsible: string;
  deadline: string;
  status: string;
}[] {
  return findings.slice(0, 10).map(f => ({
    priority: f.severity === 'CRITICAL' ? 'P1-긴급' : f.severity === 'HIGH' ? 'P2-높음' : f.severity === 'MEDIUM' ? 'P3-보통' : 'P4-낮음',
    action: `[${f.ismsControl}] ${f.title}: ${f.recommendation}`,
    responsible: '시스템 관리자',
    deadline: f.severity === 'CRITICAL' ? '즉시' : f.severity === 'HIGH' ? '7일 이내' : f.severity === 'MEDIUM' ? '30일 이내' : '90일 이내',
    status: '미조치',
  }));
}

// 준수율 계산
function calculateComplianceRate(findings: Finding[]): number {
  if (findings.length === 0) return 100;

  const weights: Record<string, number> = {
    CRITICAL: 10,
    HIGH: 5,
    MEDIUM: 2,
    LOW: 1,
  };

  const maxScore = 100;
  const penalty = findings.reduce((sum, f) => sum + (weights[f.severity] || 1), 0);

  return Math.max(0, Math.min(100, maxScore - penalty));
}

// 결론 생성
function generateConclusion(findings: Finding[], riskLevel: string): string {
  const total = findings.length;
  if (total === 0) {
    return '분석 결과, 발견된 보안 취약점이 없어 ISMS-P 통제항목에 준수하고 있는 것으로 판단됩니다. ' +
      '지속적인 모니터링과 정기적인 재진단을 권고합니다.';
  }

  const riskText = riskLevel === 'CRITICAL' ? '매우 높음' : riskLevel === 'HIGH' ? '높음' : riskLevel === 'MEDIUM' ? '보통' : '낮음';

  return `본 분석 결과, 총 ${total}건의 보안 취약점이 발견되었으며, 전체 위험도는 "${riskText}" 수준으로 평가됩니다. ` +
    `위험도별 ISMS-P 통제항목 매핑 결과를 바탕으로, 조치 계획(P1~P4)에 따라 우선순위별 보안 조치를 실시할 것을 권고합니다. ` +
    `정기적인 재진단을 통해 보안 posture를 지속적으로 개선하시기 바랍니다.`;
}