// 전문 보안 진단 보고서 생성기
// 각 자산 유형별 상세 취약점 분석, 영향도 평가, 권고사항 생성

export interface VulnerabilityDetail {
  id: string;
  category: string;
  subCategory: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  description: string;
  impact: string;
  evidence: string;
  affectedComponent: string;
  remediation: {
    priority: 'P1' | 'P2' | 'P3' | 'P4';
    action: string;
    steps: string[];
    workaround?: string;
    estimatedTime: string;
    references: string[];
  };
  complianceMapping: {
    ismsP: string[];
    iso27001: string[];
    pciDss?: string[];
    cisBenchmark?: string[];
    nist80053?: string[];
  };
  cveId?: string;
  cvssScore?: number;
  cvssVector?: string;
  falsePositiveRisk: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface ReportMetadata {
  reportId: string;
  generatedAt: string;
  scanDuration: string;
  assetType: string;
  osType: string;
  osVersion?: string;
  totalChecks: number;
  toolVersion: string;
  scanPolicy: string;
}

export interface ExecutiveSummary {
  totalVulns: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  complianceScore: number;
  riskLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'MINIMAL';
  trend?: 'increasing' | 'stable' | 'decreasing';
  topRisk?: string;
}

export interface ComprehensiveReport {
  metadata: ReportMetadata;
  executiveSummary: ExecutiveSummary;
  vulnerabilities: VulnerabilityDetail[];
  zeroDayVulns: VulnerabilityDetail[];
  recommendations: Recommendation[];
  complianceDashboard: ComplianceDashboard;
  technicalDetails: TechnicalDetails;
}

export interface Recommendation {
  priority: '긴급' | '높음' | '보통' | '낮음';
  category: string;
  action: string;
  impact: string;
  affectedSystems: string[];
  estimatedEffort: string;
}

export interface ComplianceDashboard {
  overallScore: number;
  ismsP: {
    score: number;
    totalControls: number;
    compliant: number;
    nonCompliant: number;
    partiallyCompliant: number;
    findings: string[];
  };
  iso27001: {
    score: number;
    totalControls: number;
    compliant: number;
    nonCompliant: number;
    findings: string[];
  };
  byCategory: CategoryCompliance[];
}

export interface CategoryCompliance {
  category: string;
  score: number;
  totalItems: number;
  passedItems: number;
  failedItems: number;
}

export interface TechnicalDetails {
  scanMethod: string;
  checkPoints: number;
  filesAnalyzed: number;
  linesScanned: number;
  executionTime: string;
  environment: string;
}

// ISMS-P 통제항목 데이터베이스
export const ISMS_CONTROLS: Record<string, { title: string; category: string }> = {
  'A.5.1.1': { title: '정보보호정책', category: '정보보호정책' },
  'A.5.1.2': { title: '정책의 검토', category: '정보보호정책' },
  'A.6.1.1': { title: '정보보안 인력', category: '인력보안' },
  'A.6.1.2': { title: '취업 전 보안 심사', category: '인력보안' },
  'A.6.2.1': { title: '직무 정의', category: '인력보안' },
  'A.7.1.1': { title: '물리적 보안 경계', category: '물리적보안' },
  'A.7.2.1': { title: '보안)', category: '물리적보안' },
  'A.8.1.1': { title: '장비의 안전한 배치', category: '기술적보안' },
  'A.8.2.1': { title: '하드웨어 및 소프트웨어의 공개', category: '기술적보안' },
  'A.9.1.1': { title: '사업장 네트워크', category: '접근통제' },
  'A.9.2.1': { title: '사용자 등록 및 말소', category: '접근통제' },
  'A.9.2.2': { title: '권한 관리', category: '접근통제' },
  'A.9.2.3': { title: '권한 검토', category: '접근통제' },
  'A.9.4.1': { title: '정보 접근 제한', category: '접근통제' },
  'A.9.4.2': { title: '시스템 접근 제어', category: '접근통제' },
  'A.9.4.3': { title: '시스템 액세스 인증', category: '접근통제' },
  'A.10.1.1': { title: '암호화 정책', category: '암호화' },
  'A.10.1.2': { title: '키 관리', category: '암호화' },
  'A.11.1.1': { title: '악성코드 대응', category: '시스템보안' },
  'A.11.2.1': { title: '소프트웨어 설치 제한', category: '시스템보안' },
  'A.12.2.1': { title: '바이러스 검사', category: '시스템보안' },
  'A.12.4.1': { title: '이벤트 로깅', category: '감사' },
  'A.12.4.2': { title: '로그 정보 보호', category: '감사' },
  'A.12.6.1': { title: '취약점 관리', category: '시스템보안' },
  'A.13.1.1': { title: '네트워크 서비스 보안', category: '네트워크보안' },
  'A.13.1.2': { title: '네트워크 격리', category: '네트워크보안' },
  'A.14.1.1': { title: '사업 연속성 요구사항', category: '가용성' },
  'A.14.1.2': { title: '재해 복구', category: '가용성' },
  'A.15.1.1': { title: '공급자 관계', category: '공급자관리' },
  'A.15.2.1': { title: '공급자 계약', category: '공급자관리' },
};

// ISO 27001 Annex A 통제항목
export const ISO27001_CONTROLS: Record<string, { title: string; category: string }> = {
  'A.5.1': { title: 'Policies for information security', category: 'Information Security Policies' },
  'A.5.2': { title: 'Review of the policies for information security', category: 'Information Security Policies' },
  'A.6.1': { title: 'Internal organization', category: 'Organization of Information Security' },
  'A.6.2': { title: 'Mobile devices and teleworking', category: 'Organization of Information Security' },
  'A.7.1': { title: 'Prior to employment', category: 'Human Resource Security' },
  'A.7.2': { title: 'During employment', category: 'Human Resource Security' },
  'A.8.1': { title: 'Responsibility for assets', category: 'Asset Management' },
  'A.8.2': { title: 'Information classification', category: 'Asset Management' },
  'A.9.1': { title: 'Business requirements of access control', category: 'Access Control' },
  'A.9.2': { title: 'User access management', category: 'Access Control' },
  'A.9.3': { title: 'System and application access control', category: 'Access Control' },
  'A.9.4': { title: 'System and network protection', category: 'Access Control' },
  'A.10.1': { title: 'Cryptographic controls', category: 'Cryptography' },
  'A.11.1': { title: 'Secure areas', category: 'Physical and Environmental Security' },
  'A.11.2': { title: 'Equipment', category: 'Physical and Environmental Security' },
  'A.12.1': { title: 'Operational procedures and responsibilities', category: 'Operations Security' },
  'A.12.2': { title: 'Protection from malware', category: 'Operations Security' },
  'A.12.3': { title: 'Backup', category: 'Operations Security' },
  'A.12.4': { title: 'Logging and monitoring', category: 'Operations Security' },
  'A.12.5': { title: 'Control of operational software', category: 'Operations Security' },
  'A.12.6': { title: 'Technical vulnerability management', category: 'Operations Security' },
  'A.13.1': { title: 'Network security management', category: 'Communications Security' },
  'A.14.1': { title: 'System requirements', category: 'Systems Acquisition, Development and Maintenance' },
  'A.14.2': { title: 'Security in development', category: 'Systems Acquisition, Development and Maintenance' },
  'A.15.1': { title: 'Supplier relationships', category: 'Supplier Relationships' },
  'A.16.1': { title: 'Information security incident management', category: 'Incident Management' },
  'A.17.1': { title: 'Business continuity management', category: 'Business Continuity' },
  'A.18.1': { title: 'Compliance with legal requirements', category: 'Compliance' },
};

// CVSS 계산 함수
export function calculateCVSS(severity: string, impact: string, exploitability: string): number {
  const severityScores = { 'CRITICAL': 9.5, 'HIGH': 7.5, 'MEDIUM': 5.0, 'LOW': 2.5 };
  return severityScores[severity as keyof typeof severityScores] || 5.0;
}

// 위험도 계산
export function calculateRiskLevel(critical: number, high: number, medium: number, low: number): 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'MINIMAL' {
  if (critical >= 3) return 'CRITICAL';
  if (critical >= 1 || high >= 5) return 'HIGH';
  if (high >= 2 || medium >= 5) return 'MEDIUM';
  if (low >= 1) return 'LOW';
  return 'MINIMAL';
}

// 준수율 계산
export function calculateComplianceScore(totalChecks: number, critical: number, high: number, medium: number, low: number): number {
  const weights = { critical: 10, high: 7, medium: 4, low: 2 };
  const maxScore = totalChecks * 10;
  const currentScore = (critical * weights.critical) + (high * weights.high) + (medium * weights.medium) + (low * weights.low);
  return Math.max(0, Math.round(100 - (currentScore / maxScore) * 100));
}

// 권고사항 생성
export function generateRecommendations(vulnerabilities: VulnerabilityDetail[]): Recommendation[] {
  const recommendations: Recommendation[] = [];
  
  const criticalVulns = vulnerabilities.filter(v => v.severity === 'CRITICAL');
  const highVulns = vulnerabilities.filter(v => v.severity === 'HIGH');
  const mediumVulns = vulnerabilities.filter(v => v.severity === 'MEDIUM');
  
  if (criticalVulns.length > 0) {
    recommendations.push({
      priority: '긴급',
      category: 'Critical 취약점',
      action: `${criticalVulns.length}건의 CRITICAL 취약점을 즉시 조치하세요.`,
      impact: '보안 사고 발생 시 데이터 유출, 서비스 중단 위험',
      affectedSystems: Array.from(new Set(criticalVulns.map(v => v.affectedComponent))),
      estimatedEffort: '1-2일',
    });
  }
  
  if (highVulns.length > 0) {
    recommendations.push({
      priority: '높음',
      category: 'High 취약점',
      action: `${highVulns.length}건의 HIGH 취약점을 1주 이내에 조치하세요.`,
      impact: '비인가 접근, 권한 상승 위험',
      affectedSystems: Array.from(new Set(highVulns.map(v => v.affectedComponent))),
      estimatedEffort: '1주',
    });
  }
  
  return recommendations;
}

// 컴플라이언스 대시보드 생성
export function generateComplianceDashboard(vulnerabilities: VulnerabilityDetail[]): ComplianceDashboard {
  const ismsFindings: string[] = [];
  const isoFindings: string[] = [];
  const categoryScores: Map<string, { passed: number; total: number }> = new Map();
  
  vulnerabilities.forEach(v => {
    v.complianceMapping.ismsP.forEach(control => {
      if (!ismsFindings.includes(control)) {
        ismsFindings.push(control);
      }
    });
    v.complianceMapping.iso27001.forEach(control => {
      if (!isoFindings.includes(control)) {
        isoFindings.push(control);
      }
    });
    
    const category = v.category;
    const current = categoryScores.get(category) || { passed: 0, total: 0 };
    current.total++;
    if (v.severity === 'LOW') current.passed++;
    categoryScores.set(category, current);
  });
  
  const byCategory: CategoryCompliance[] = Array.from(categoryScores.entries()).map(([category, data]) => ({
    category,
    score: Math.round((data.passed / data.total) * 100),
    totalItems: data.total,
    passedItems: data.passed,
    failedItems: data.total - data.passed,
  }));
  
  return {
    overallScore: 0, // will be calculated
    ismsP: {
      score: Math.round(((114 - ismsFindings.length) / 114) * 100),
      totalControls: 114,
      compliant: 114 - ismsFindings.length,
      nonCompliant: ismsFindings.length,
      partiallyCompliant: 0,
      findings: ismsFindings,
    },
    iso27001: {
      score: Math.round(((114 - isoFindings.length) / 114) * 100),
      totalControls: 114,
      compliant: 114 - isoFindings.length,
      nonCompliant: isoFindings.length,
      findings: isoFindings,
    },
    byCategory,
  };
}

// 종합 보고서 생성
export function generateComprehensiveReport(
  assetType: string,
  osType: string,
  findings: VulnerabilityDetail[],
  zeroDayFindings: VulnerabilityDetail[],
  totalChecks: number,
  scanDuration: string
): ComprehensiveReport {
  const critical = findings.filter(f => f.severity === 'CRITICAL').length;
  const high = findings.filter(f => f.severity === 'HIGH').length;
  const medium = findings.filter(f => f.severity === 'MEDIUM').length;
  const low = findings.filter(f => f.severity === 'LOW').length;
  
  const complianceDashboard = generateComplianceDashboard(findings);
  complianceDashboard.overallScore = calculateComplianceScore(totalChecks, critical, high, medium, low);
  
  return {
    metadata: {
      reportId: crypto.randomUUID(),
      generatedAt: new Date().toISOString(),
      scanDuration,
      assetType,
      osType,
      totalChecks,
      toolVersion: 'CERTLAB AI v1.2.0',
      scanPolicy: 'KISA 기반 보안 점검 기준',
    },
    executiveSummary: {
      totalVulns: findings.length,
      critical,
      high,
      medium,
      low,
      complianceScore: complianceDashboard.overallScore,
      riskLevel: calculateRiskLevel(critical, high, medium, low),
      topRisk: findings.find(f => f.severity === 'CRITICAL')?.title,
    },
    vulnerabilities: findings,
    zeroDayVulns: zeroDayFindings,
    recommendations: generateRecommendations(findings),
    complianceDashboard,
    technicalDetails: {
      scanMethod: '정적 설정 파일 분석 + 패턴 매칭',
      checkPoints: totalChecks,
      filesAnalyzed: 1,
      linesScanned: 0,
      executionTime: scanDuration,
      environment: 'Production Scan',
    },
  };
}