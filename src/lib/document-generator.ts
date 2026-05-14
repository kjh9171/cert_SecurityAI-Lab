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

interface ControlTemplate {
  id: string;
  name: string;
  standard: string;
}

interface DomainTemplate {
  id: string;
  name: string;
  controls: ControlTemplate[];
}

const DOMAIN_TEMPLATES: DomainTemplate[] = [
  {
    id: 'SECURITY_POLICY', name: '보안정책',
    controls: [
      { id: 'SECURITY_POLICY_01', name: '정보보호 정책 수립', standard: 'ISMS-P 2.1.1' },
      { id: 'SECURITY_POLICY_02', name: '정보보호 정책 검토 및 승인', standard: 'ISMS-P 2.1.2' },
      { id: 'SECURITY_POLICY_03', name: '정보보호 정책 전달 및 인식', standard: 'ISMS-P 2.1.3' },
    ],
  },
  {
    id: 'ASSET_MANAGEMENT', name: '자산관리',
    controls: [
      { id: 'ASSET_MANAGEMENT_01', name: '정보자산 식별 및 분류', standard: 'ISMS-P 2.2.1' },
      { id: 'ASSET_MANAGEMENT_02', name: '정보자산 중요도 평가', standard: 'ISMS-P 2.2.2' },
      { id: 'ASSET_MANAGEMENT_03', name: '정보자산 담당자 지정', standard: 'ISMS-P 2.2.3' },
      { id: 'ASSET_MANAGEMENT_04', name: '정보자산 관리대장 운영', standard: 'ISMS-P 2.2.4' },
    ],
  },
  {
    id: 'HUMAN_RESOURCE', name: '인적보안',
    controls: [
      { id: 'HUMAN_RESOURCE_01', name: '보안 서약 및 비밀유지계약', standard: 'ISMS-P 2.3.1' },
      { id: 'HUMAN_RESOURCE_02', name: '보안 인식 교육', standard: 'ISMS-P 2.3.2' },
      { id: 'HUMAN_RESOURCE_03', name: '전문 보안 교육', standard: 'ISMS-P 2.3.3' },
      { id: 'HUMAN_RESOURCE_04', name: '업무 위임 및 인계', standard: 'ISMS-P 2.3.4' },
      { id: 'HUMAN_RESOURCE_05', name: '퇴직자 보안 관리', standard: 'ISMS-P 2.3.5' },
    ],
  },
  {
    id: 'PHYSICAL_SECURITY', name: '물리적 보안',
    controls: [
      { id: 'PHYSICAL_SECURITY_01', name: '시설 출입 통제', standard: 'ISMS-P 2.4.1' },
      { id: 'PHYSICAL_SECURITY_02', name: '정보처리시설 보호', standard: 'ISMS-P 2.4.2' },
      { id: 'PHYSICAL_SECURITY_03', name: '보호구역 설정 및 관리', standard: 'ISMS-P 2.4.3' },
      { id: 'PHYSICAL_SECURITY_04', name: '설비 관리 및 재해 대비', standard: 'ISMS-P 2.4.4' },
    ],
  },
  {
    id: 'ACCESS_CONTROL', name: '접근통제',
    controls: [
      { id: 'ACCESS_CONTROL_01', name: '사용자 식별 및 인증', standard: 'ISMS-P 2.5.1' },
      { id: 'ACCESS_CONTROL_02', name: '계정 관리', standard: 'ISMS-P 2.5.2' },
      { id: 'ACCESS_CONTROL_03', name: '권한 부여 및 검토', standard: 'ISMS-P 2.5.3' },
      { id: 'ACCESS_CONTROL_04', name: '원격 접속 통제', standard: 'ISMS-P 2.5.4' },
      { id: 'ACCESS_CONTROL_05', name: '데이터베이스 접근 통제', standard: 'ISMS-P 2.5.5' },
      { id: 'ACCESS_CONTROL_06', name: '관리자 계정 관리', standard: 'ISMS-P 2.5.6' },
    ],
  },
  {
    id: 'OPERATIONS_SECURITY', name: '운영보안',
    controls: [
      { id: 'OPERATIONS_SECURITY_01', name: '운영 절차 수립', standard: 'ISMS-P 2.6.1' },
      { id: 'OPERATIONS_SECURITY_02', name: '변경 관리', standard: 'ISMS-P 2.6.2' },
      { id: 'OPERATIONS_SECURITY_03', name: '자원 운용 관리', standard: 'ISMS-P 2.6.3' },
      { id: 'OPERATIONS_SECURITY_04', name: '악성코드 탐지 및 대응', standard: 'ISMS-P 2.6.4' },
      { id: 'OPERATIONS_SECURITY_05', name: '취약점 점검', standard: 'ISMS-P 2.6.5' },
      { id: 'OPERATIONS_SECURITY_06', name: '백업 및 복구', standard: 'ISMS-P 2.6.6' },
      { id: 'OPERATIONS_SECURITY_07', name: '로그 관리', standard: 'ISMS-P 2.6.7' },
      { id: 'OPERATIONS_SECURITY_08', name: '시간 동기화', standard: 'ISMS-P 2.6.8' },
    ],
  },
  {
    id: 'COMMUNICATIONS_SECURITY', name: '통신보안',
    controls: [
      { id: 'COMMUNICATIONS_SECURITY_01', name: '네트워크 분리 및 보호', standard: 'ISMS-P 2.7.1' },
      { id: 'COMMUNICATIONS_SECURITY_02', name: '전송 구간 암호화', standard: 'ISMS-P 2.7.2' },
      { id: 'COMMUNICATIONS_SECURITY_03', name: '무선 통신 보안', standard: 'ISMS-P 2.7.3' },
    ],
  },
  {
    id: 'CRYPTOGRAPHY', name: '암호화',
    controls: [
      { id: 'CRYPTOGRAPHY_01', name: '암호 정책 수립 및 운용', standard: 'ISMS-P 2.8.1' },
      { id: 'CRYPTOGRAPHY_02', name: '암호 키 관리', standard: 'ISMS-P 2.8.2' },
    ],
  },
  {
    id: 'SUPPLIER_RELATIONSHIPS', name: '공급자 관계',
    controls: [
      { id: 'SUPPLIER_RELATIONSHIPS_01', name: '외부 서비스 제공자 보안', standard: 'ISMS-P 2.9.1' },
      { id: 'SUPPLIER_RELATIONSHIPS_02', name: '공급자 보안 평가', standard: 'ISMS-P 2.9.2' },
    ],
  },
  {
    id: 'INCIDENT_MANAGEMENT', name: '보안사고 관리',
    controls: [
      { id: 'INCIDENT_MANAGEMENT_01', name: '보안사고 대응 절차', standard: 'ISMS-P 2.10.1' },
      { id: 'INCIDENT_MANAGEMENT_02', name: '보안사고 모니터링', standard: 'ISMS-P 2.10.2' },
      { id: 'INCIDENT_MANAGEMENT_03', name: '보안사고 보고 및 학습', standard: 'ISMS-P 2.10.3' },
      { id: 'INCIDENT_MANAGEMENT_04', name: '법적 증거 수집 및 보존', standard: 'ISMS-P 2.10.4' },
    ],
  },
  {
    id: 'BUSINESS_CONTINUITY', name: '비즈니스 연속성',
    controls: [
      { id: 'BUSINESS_CONTINUITY_01', name: 'BCP/DRP 수립', standard: 'ISMS-P 2.11.1' },
      { id: 'BUSINESS_CONTINUITY_02', name: 'BCP/DRP 훈련', standard: 'ISMS-P 2.11.2' },
      { id: 'BUSINESS_CONTINUITY_03', name: '재해 복구 절차', standard: 'ISMS-P 2.11.3' },
    ],
  },
  {
    id: 'COMPLIANCE', name: '준수',
    controls: [
      { id: 'COMPLIANCE_01', name: '법적 요구사항 준수', standard: 'ISMS-P 2.12.1' },
      { id: 'COMPLIANCE_02', name: '보안 감사', standard: 'ISMS-P 2.12.2' },
      { id: 'COMPLIANCE_03', name: '개인정보 영향평가', standard: 'ISMS-P 2.12.3' },
      { id: 'COMPLIANCE_04', name: '규정 위반 시 조치', standard: 'ISMS-P 2.12.4' },
    ],
  },
];

const DOMAINS = DOMAIN_TEMPLATES.map(d => ({
  id: d.id,
  name: d.name,
  total: d.controls.length,
}));

type ControlStatus = '수립' | '문서화' | '이행' | '모니터링' | '개선';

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

function getControlStatus(severity: string): ControlStatus {
  switch (severity) {
    case 'CRITICAL': return '개선';
    case 'HIGH': return '모니터링';
    case 'MEDIUM': return '이행';
    case 'LOW': return '문서화';
    default: return '수립';
  }
}

function generateOpStatement(report: any, user: any, findings: Finding[], baseMeta: any, baseExec: any) {
  const companyName = user?.email?.split('@')[1] || '개인';
  const now = new Date();
  const nextReview = new Date(now);
  nextReview.setFullYear(nextReview.getFullYear() + 1);

  const domains = DOMAIN_TEMPLATES.map(domain => {
    const domainFindings = findings.filter(f => f.ismsDomain === domain.id);
    const controls = domain.controls.map(control => {
      const matchedFindings = domainFindings.filter(f => f.ismsControl === control.id);
      const worstFinding = matchedFindings.sort((a, b) => {
        const order: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
        return (order[a.severity] ?? 99) - (order[b.severity] ?? 99);
      })[0];
      const status: ControlStatus = matchedFindings.length === 0
        ? '이행'
        : getControlStatus(worstFinding?.severity || 'MEDIUM');

      return {
        id: control.id,
        name: control.name,
        standard: control.standard,
        status,
        evidence: matchedFindings.length === 0 ? '자가 점검 양식 v1.0' : '',
        responsiblePerson: '정보보호 담당자',
        reviewCycle: '연 1회',
        lastReviewDate: now.toISOString().split('T')[0],
        findings: matchedFindings.map(f => ({
          title: f.title,
          severity: f.severity,
          recommendation: f.recommendation,
        })),
      };
    });

    const implStatusCounts = controls.reduce((acc, c) => {
      const map: Record<ControlStatus, keyof typeof acc> = {
        '개선': 'improving', '모니터링': 'monitoring', '이행': 'implemented',
        '문서화': 'documented', '수립': 'established',
      };
      acc[map[c.status]]++;
      return acc;
    }, { improving: 0, monitoring: 0, implemented: 0, documented: 0, established: 0 });

    const completedCount = implStatusCounts.implemented + implStatusCounts.monitoring;
    const implementationRate = domain.controls.length > 0
      ? Math.round((completedCount / domain.controls.length) * 100)
      : 100;

    const overallStatus = implementationRate >= 80 ? '양호'
      : implementationRate >= 50 ? '보통'
      : implementationRate >= 30 ? '미흡'
      : '취약';

    return {
      domainId: domain.id,
      domainName: domain.name,
      totalControls: domain.controls.length,
      compliantCount: completedCount,
      nonCompliantCount: domain.controls.length - completedCount,
      implementationRate,
      status: overallStatus,
      controlStatuses: implStatusCounts,
      controls,
    };
  });

  const totalControls = domains.reduce((s, d) => s + d.totalControls, 0);
  const totalCompliant = domains.reduce((s, d) => s + d.compliantCount, 0);
  const overallRate = totalControls > 0 ? Math.round((totalCompliant / totalControls) * 100) : 100;
  const overallStatus = overallRate >= 80 ? '양호' : overallRate >= 50 ? '보통' : '미흡';

  return {
    title: '운영명세서',
    metadata: {
      ...baseMeta,
      documentVersion: '1.0',
      lastReviewedAt: now.toISOString(),
      nextReviewAt: nextReview.toISOString(),
      reviewer: '정보보호 최고책임자(CISO)',
    },
    executiveSummary: {
      ...baseExec,
      overallStatus,
      implementationRate: overallRate,
      totalControls,
      compliantControls: totalCompliant,
      topRecommendations: [
        ...baseExec.topRecommendations,
        `통제항목 이행율: ${overallRate}% (${totalCompliant}/${totalControls})`,
        overallRate < 80 ? `차기 검토일: ${nextReview.toISOString().split('T')[0]}까지 미이행 항목 개선 필요` : '전반적으로 양호한 수준입니다.',
      ],
    },
    domains,
    summary: `${DOMAINS.length}개 영역, ${totalControls}개 통제항목 분석 완료. 전체 이행율: ${overallRate}% (${overallStatus})`,
  };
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
    return generateOpStatement(report, user, findings, baseMeta, baseExec);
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
