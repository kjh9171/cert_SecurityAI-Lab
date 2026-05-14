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

const DOMAINS = [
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

function extractFindings(report: any): Finding[] {
  const raw = report.findings || [];
  if (raw.length > 0) {
    return raw.map((f: any) => ({
      title: f.title || f.name || '',
      severity: f.severity || 'MEDIUM',
      description: f.description || '',
      recommendation: f.recommendation || f.remediation?.action || '',
      ismsControl: f.ismsControl || '',
      isoControl: f.isoControl || '',
      ismsDomain: f.ismsDomain || 'OPERATIONS_SECURITY',
    }));
  }

  const results = report.results;
  if (results) {
    const all = [...(results.vulnerabilities || []), ...(results.zeroDayVulns || [])];
    return all.map((v: any) => ({
      title: v.title || '',
      severity: v.severity || 'MEDIUM',
      description: v.description || '',
      recommendation: v.remediation?.action || '',
      ismsControl: v.complianceMapping?.ismsP?.[0] || '',
      isoControl: v.complianceMapping?.iso27001?.[0] || '',
      ismsDomain: v.category === '제로데이' ? 'INCIDENT_MANAGEMENT' : 'OPERATIONS_SECURITY',
    }));
  }

  return [];
}

function groupByDomain(findings: Finding[]): GapAnalysisSection[] {
  const domainMap = new Map<string, Finding[]>();
  findings.forEach(f => {
    const domain = f.ismsDomain || 'OPERATIONS_SECURITY';
    if (!domainMap.has(domain)) domainMap.set(domain, []);
    domainMap.get(domain)!.push(f);
  });

  return DOMAINS.map(d => {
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

function calculateRisk(critical: number, high: number, medium: number): string {
  if (critical > 0) return 'CRITICAL';
  if (high > 2) return 'HIGH';
  if (high > 0 || medium > 3) return 'MEDIUM';
  return 'LOW';
}

function calculateRate(findings: Finding[]): number {
  if (findings.length === 0) return 100;
  const weights: Record<string, number> = { CRITICAL: 10, HIGH: 5, MEDIUM: 2, LOW: 1 };
  const penalty = findings.reduce((s, f) => s + (weights[f.severity] || 1), 0);
  return Math.max(0, Math.min(100, 100 - penalty));
}

export async function generateDocument(report: any, user: any, documentType: string) {
  const findings = extractFindings(report);
  const critical = findings.filter(f => f.severity === 'CRITICAL').length;
  const high = findings.filter(f => f.severity === 'HIGH').length;
  const medium = findings.filter(f => f.severity === 'MEDIUM').length;
  const low = findings.filter(f => f.severity === 'LOW').length;
  const riskLevel = calculateRisk(critical, high, medium);
  const complianceRate = calculateRate(findings);
  const companyName = user?.email?.split('@')[1] || '개인';
  const auditor = 'CERTLAB AI Inc. 자동 분석 시스템';

  const baseMeta = {
    reportId: report.id,
    companyName,
    auditor,
    auditDate: report.createdAt?.toISOString() || new Date().toISOString(),
    scope: `보안 진단 - ${report.fileName || report.title || 'Unknown'}`,
    standard: 'ISMS-P (PIMS) / ISO/IEC 27001:2022',
  };

  const baseExec = {
    totalFindings: findings.length,
    critical, high, medium, low,
    complianceRate,
    overallRiskLevel: riskLevel,
  };

  if (documentType === 'ASSET_INV') {
    const assets = findings.map((f, i) => ({
      no: i + 1,
      name: f.title,
      type: f.ismsDomain === 'NETWORK' ? '네트워크' : f.ismsDomain === 'SERVER' ? '서버' : '보안',
      severity: f.severity,
      owner: companyName,
      importance: f.severity === 'CRITICAL' ? '상' : f.severity === 'HIGH' ? '중' : '하',
      status: f.severity === 'LOW' ? '양호' : '개선필요',
    }));

    return {
      title: '정보자산 명세서',
      metadata: baseMeta,
      executiveSummary: { ...baseExec, topRecommendations: [`${assets.length}건의 자산 식별`] },
      assets,
      summary: `총 ${assets.length}건의 정보자산이 식별되었습니다.`,
    };
  }

  if (documentType === 'OP_STATEMENT') {
    return {
      title: '운영명세서',
      metadata: baseMeta,
      executiveSummary: { ...baseExec, topRecommendations: [`${findings.length}건 운영 항목 분석 완료`] },
      operations: DOMAINS.map(d => ({
        domain: d.name,
        controls: d.total,
        status: findings.filter(f => f.ismsDomain === d.id).length === 0 ? '준수' : '개선필요',
        findings: findings.filter(f => f.ismsDomain === d.id).map(f => f.title),
      })),
      summary: `${DOMAINS.length}개 영역, ${findings.length}건 운영 항목 분석 완료.`,
    };
  }

  if (documentType === 'ISMS_APP') {
    return {
      title: 'ISMS-P 인증 신청서',
      metadata: baseMeta,
      executiveSummary: { ...baseExec, topRecommendations: ['ISMS-P 인증 심사 준비'] },
      applicationInfo: {
        organization: companyName,
        applicant: user?.name || companyName,
        date: new Date().toISOString(),
        scope: baseMeta.scope,
      },
      checklist: DOMAINS.map(d => {
        const f = findings.filter(f2 => f2.ismsDomain === d.id);
        return {
          domain: d.name,
          total: d.total,
          passed: d.total - f.length,
          failed: f.length,
          rate: d.total > 0 ? Math.round(((d.total - f.length) / d.total) * 100) : 100,
        };
      }),
      summary: `ISMS-P 인증 신청 준비: ${DOMAINS.length}개 통제영역 검토 완료.`,
    };
  }

  // GAP_ANALYSIS (default)
  const domainGroups = groupByDomain(findings);
  return {
    title: 'ISMS-P/ISO 27001 갭 분석 보고서',
    metadata: baseMeta,
    executiveSummary: {
      ...baseExec,
      topRecommendations: [
        critical > 0
          ? `CRITICAL 취약점 ${critical}건에 대한 즉각적인 보안 패치가 필요합니다.`
          : null,
        high > 0
          ? `HIGH 취약점 ${high}건에 대해 7일 이내 보안 패치를 적용하세요.`
          : null,
        '취약점 유형별 ISMS-P 통제항목 매핑 결과를 기반으로 취약점 관리 프로세스를 정비하세요.',
      ].filter(Boolean),
    },
    gapAnalysis: domainGroups,
    remediationPlan: findings.slice(0, 10).map(f => ({
      priority: f.severity === 'CRITICAL' ? 'P1-긴급' : f.severity === 'HIGH' ? 'P2-높음' : f.severity === 'MEDIUM' ? 'P3-보통' : 'P4-낮음',
      action: `[${f.ismsControl}] ${f.title}: ${f.recommendation}`,
      responsible: '시스템 관리자',
      deadline: f.severity === 'CRITICAL' ? '즉시' : f.severity === 'HIGH' ? '7일 이내' : f.severity === 'MEDIUM' ? '30일 이내' : '90일 이내',
      status: '미조치',
    })),
    conclusion: findings.length === 0
      ? '분석 결과, 발견된 보안 취약점이 없어 ISMS-P 통제항목에 준수하고 있습니다.'
      : `본 분석 결과, 총 ${findings.length}건의 보안 취약점이 발견되었으며, 전체 위험도는 "${riskLevel}" 수준입니다.`,
  };
}
