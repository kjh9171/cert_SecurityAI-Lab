// ============================================================
// ISMS-P 통제항목 데이터 & 매핑 로직
// 한국형 정보보안 관리체계 (ISMS-P) 통제항목 정의
// ISO 27001 Annex A 매핑 포함
// ============================================================

// ISMS-P 통제영역
export const ISMS_P_DOMAINS = [
  {
    id: 'SECURITY_POLICY',
    name: '보안정책',
    description: '보안정책의 수립 및 관리',
    controls: [
      { id: 'SP-01', name: '보안정책 수립', description: '조직의 보안목표와 요구사항에 기반한 보안정책을 수립한다.' },
      { id: 'SP-02', name: '보안정책 리뷰', description: '보안정책의 적합성을 주기적으로 검토한다.' },
      { id: 'SP-03', name: '보안정책 승인', description: '보안정책은 최고관리자의 승인을 받아 적용한다.' },
    ],
  },
  {
    id: 'ASSET_MANAGEMENT',
    name: '자산관리',
    description: '정보 및 정보처리시설의 자산관리',
    controls: [
      { id: 'AM-01', name: '자산 목록 관리', description: '정보자산의 목록을 관리하고 유지한다.' },
      { id: 'AM-02', name: '자산 분류', description: '정보자산을 기밀성, 무결성, 가용성에 따라 분류한다.' },
      { id: 'AM-03', name: '자산 소유자 지정', description: '정보자산별 관리 책임자를 지정한다.' },
      { id: 'AM-04', name: '매체 관리', description: '저장매체의 생성, 배포, 사용, 폐기에 대한 절차를 관리한다.' },
    ],
  },
  {
    id: 'HUMAN_RESOURCE',
    name: '인적보안',
    description: '인적보안 관리 및 훈련',
    controls: [
      { id: 'HR-01', name: '보안 교육', description: '전 직원을 대상으로 정기적인 보안교육을 실시한다.' },
      { id: 'HR-02', name: '보안 인식', description: '직원들의 정보보안 인식 제고를 위한 활동을 수행한다.' },
      { id: 'HR-03', name: '채용 관리', description: '직원 채용 시 배경조사 및 신원 확인 절차를 수행한다.' },
      { id: 'HR-04', name: '퇴직 관리', description: '퇴직자에 대한 정보보안 관리 절차를 수립·운영한다.' },
      { id: 'HR-05', name: 'NDA 체결', description: '기밀정보 접근자에 대해 비밀유지 계약을 체결한다.' },
    ],
  },
  {
    id: 'PHYSICAL_SECURITY',
    name: '물리적 보안',
    description: '물리적 보안 통제',
    controls: [
      { id: 'PS-01', name: '시설 보안', description: '정보처리시설에 대한 물리적 접근 통제를 실시한다.' },
      { id: 'PS-02', name: '출입 통제', description: '시설 출입을 통제하고 로그를 유지한다.' },
      { id: 'PS-03', name: 'CCTV 모니터링', description: '주요 구역에 CCTV를 설치하고 모니터링한다.' },
      { id: 'PS-04', name: '방재 관리', description: '화재, 수재 등 자연재해에 대한 대비책을 수립한다.' },
    ],
  },
  {
    id: 'ACCESS_CONTROL',
    name: '접근통제',
    description: '정보 및 정보처리시스템에 대한 접근 통제',
    controls: [
      { id: 'AC-01', name: '접근 권한 관리', description: '사용자 접근 권한을 업무 필요에 따라 부여하고 관리한다.' },
      { id: 'AC-02', name: '인증 관리', description: '사용자 인증을 위한 절차와 방법을 관리한다.' },
      { id: 'AC-03', name: '비밀번호 정책', description: '비밀번호의 생성, 변경, 관리에 대한 정책을 수립한다.' },
      { id: 'AC-04', name: '세션 관리', description: '세션의 생성, 유지, 종료에 대한 보안 조치를 적용한다.' },
      { id: 'AC-05', name: '원격 접근 관리', description: '원격 접속에 대한 보안 통제 절차를 적용한다.' },
      { id: 'AC-06', name: '무선 접근 관리', description: '무선 네트워크 접근에 대한 보안 통제를 실시한다.' },
    ],
  },
  {
    id: 'OPERATIONS_SECURITY',
    name: '운영보안',
    description: '운영 시스템 및 통신망의 보안 관리',
    controls: [
      { id: 'OS-01', name: '운영 절차 문서화', description: '운영 절차를 문서화하고 관리한다.' },
      { id: 'OS-02', name: '변경 관리', description: '시스템 변경에 대한 관리 절차를 수립한다.' },
      { id: 'OS-03', name: '취약점 관리', description: '시스템의 취약점을 식별하고 관리한다.' },
      { id: 'OS-04', name: '악성코드 방어', description: '악성코드에 대한 방어 및 조치 절차를 수립한다.' },
      { id: 'OS-05', name: '백업 관리', description: '데이터 백업 및 복구 절차를 수립·운영한다.' },
      { id: 'OS-06', name: '로깅 및 모니터링', description: '시스템 이벤트를 로깅하고 모니터링한다.' },
      { id: 'OS-07', name: '관리자 책임', description: '관리자 계정의 관리 책임을 명확히 한다.' },
      { id: 'OS-08', name: '시스템 가용성', description: '정보처리시스템의 가용성을 보장하기 위한 대책을 마련한다.' },
    ],
  },
  {
    id: 'COMMUNICATIONS_SECURITY',
    name: '통신보안',
    description: '통신구간의 보안 관리',
    controls: [
      { id: 'CS-01', name: '네트워크 보안 관리', description: '네트워크 인프라에 대한 보안 통제 절차를 적용한다.' },
      { id: 'CS-02', name: '정보 전송 보호', description: '전송 중인 정보를 보호하기 위한 암호화 등 보안 조치를 적용한다.' },
      { id: 'CS-03', name: 'VPN 관리', description: 'VPN의 사용을 승인하고 관리 절차를 수립한다.' },
    ],
  },
  {
    id: 'CRYPTOGRAPHY',
    name: '암호화',
    description: '암호화 정책 및 키 관리',
    controls: [
      { id: 'CR-01', name: '암호화 정책', description: '암호화 사용에 대한 정책을 수립하고 관리한다.' },
      { id: 'CR-02', name: '키 관리', description: '암호키의 생성, 배포, 저장, 폐기에 대한 관리 절차를 수립한다.' },
    ],
  },
  {
    id: 'SUPPLIER_RELATIONSHIPS',
    name: '공급자 관계',
    description: '외부 공급자와의 정보보안 관리',
    controls: [
      { id: 'SR-01', name: '공급자 보안 요건', description: '공급자에 대한 정보보안 요건을 명시한다.' },
      { id: 'SR-02', name: '공급자 관리', description: '공급자의 보안 준수 상태를 주기적으로 확인한다.' },
    ],
  },
  {
    id: 'INCIDENT_MANAGEMENT',
    name: '보안사고 관리',
    description: '보안사고의 예방, 대응, 복구',
    controls: [
      { id: 'IM-01', name: '보안사고 대응 절차', description: '보안사고 발생 시 대응 절차를 수립하고 운영한다.' },
      { id: 'IM-02', name: '보안사고 보고', description: '보안사고를 관련 당사자에게 보고한다.' },
      { id: 'IM-03', name: '복구 절차', description: '보안사고 후 복구 절차를 수립하고 운영한다.' },
      { id: 'IM-04', name: '증거 보존', description: '보안사고 관련 증거를 적절히 보존한다.' },
    ],
  },
  {
    id: 'BUSINESS_CONTINUITY',
    name: '비즈니스 연속성',
    description: '비즈니스 연속성 확보를 위한 관리',
    controls: [
      { id: 'BC-01', name: '비즈니스 영향 분석', description: '비즈니스 중단에 대한 영향 분석을 수행한다.' },
      { id: 'BC-02', name: '비즈니스 연속성 계획', description: '비즈니스 연속성 계획을 수립하고 유지한다.' },
      { id: 'BC-03', name: '복구 계획 검토', description: '복구 계획을 주기적으로 검토하고 테스트한다.' },
    ],
  },
  {
    id: 'COMPLIANCE',
    name: '준수',
    description: '법규 및 규정 준수',
    controls: [
      { id: 'CO-01', name: '법규 준수', description: '관련 법규 및 규정을 준수한다.' },
      { id: 'CO-02', name: '개인정보 보호', description: '개인정보보호법 등 개인정보 관련 법규를 준수한다.' },
      { id: 'CO-03', name: '지적재산권 보호', description: '지적재산권을 보호하기 위한 조치를 실시한다.' },
      { id: 'CO-04', name: '보안 기록 관리', description: '보안 관련 기록을 적절히 관리하고 보존한다.' },
    ],
  },
];

// ISMS-P 도메인 매핑
export const ISMS_P_DOMAIN_MAP: Record<string, string> = {};
ISMS_P_DOMAINS.forEach(domain => {
  domain.controls.forEach(control => {
    ISMS_P_DOMAIN_MAP[control.id] = domain.id;
  });
});

// 취약점 유형 → ISMS-P 통제항목 매핑 규칙
export const VULNERABILITY_TO_ISMSP: Record<string, string[]> = {
  // 인증/권한 관련
  'SQL_INJECTION': ['AC-01', 'AC-02', 'OS-03'],
  'XSS': ['AC-02', 'OS-03'],
  'CSRF': ['AC-02', 'OS-03'],
  'AUTH_BYPASS': ['AC-01', 'AC-02', 'AC-03', 'OS-03'],
  'PRIVILEGE_ESCALATION': ['AC-01', 'AC-02', 'OS-07'],
  'INSECURE_SESSION': ['AC-04', 'AC-02'],
  'WEAK_PASSWORD': ['AC-03', 'AC-02'],

  // 데이터 보호 관련
  'DATA_EXPOSURE': ['CR-01', 'CS-02', 'AC-01'],
  'SQL_INJECTION_DATA': ['AC-01', 'OS-03', 'CR-01'],
  'SENSITIVE_DATA': ['CR-01', 'CR-02', 'CS-02'],
  'HARDCODED_SECRET': ['CR-01', 'CR-02', 'OS-03'],

  // 네트워크/통신 관련
  'OPEN_PORT': ['CS-01', 'AC-06'],
  'SSL_TLS': ['CS-02', 'CR-01'],
  'WEAK_CIPHER': ['CR-01', 'CS-02'],
  'NETWORK_MISCONFIG': ['CS-01', 'CS-03'],
  'DNS_SPOOFING': ['CS-01', 'CS-02'],

  // 운영보안 관련
  'MISSING_SECURITY_HEADER': ['OS-03', 'CS-02'],
  'DEPENDENCY_VULN': ['OS-03', 'OS-04'],
  'OUTDATED_SOFTWARE': ['OS-03', 'OS-04'],
  'MISCONFIGURATION': ['OS-01', 'OS-03'],
  'UNSAFE_FUNCTION': ['OS-03', 'OS-04'],
  'PATH_TRAVERSAL': ['AC-01', 'OS-03'],
  'COMMAND_INJECTION': ['AC-01', 'OS-03', 'OS-07'],
  'FILE_UPLOAD': ['AC-01', 'OS-03', 'OS-04'],

  // 물리적/환경적
  'FIRE_HAZARD': ['PS-04'],
  'PHYSICAL_ACCESS': ['PS-01', 'PS-02'],

  // 제로데이 관련
  'ZERO_DAY': ['OS-03', 'OS-04', 'IM-01'],
  'IOC_PATTERN': ['OS-03', 'IM-01'],

  // 기타
  'INFORMATION_DISCLOSURE': ['AC-01', 'OS-03'],
  'DENIAL_OF_SERVICE': ['OS-08', 'CS-01'],
  'BUFFER_OVERFLOW': ['OS-03'],
  'RACE_CONDITION': ['OS-03', 'AC-01'],
  'CRYPTOGRAPHIC_FAILURE': ['CR-01', 'CR-02'],
  'INSUFFICIENT_LOGGING': ['OS-06', 'IM-01'],
};

// ISO 27001 Annex A 매핑 (주요)
export const VULNERABILITY_TO_ISO27001: Record<string, string[]> = {
  'SQL_INJECTION': ['A.8.2', 'A.8.23', 'A.8.25'],
  'XSS': ['A.8.2', 'A.8.23'],
  'CSRF': ['A.8.2'],
  'AUTH_BYPASS': ['A.5.15', 'A.5.16', 'A.8.2'],
  'PRIVILEGE_ESCALATION': ['A.5.15', 'A.5.18'],
  'INSECURE_SESSION': ['A.8.2', 'A.8.31'],
  'WEAK_PASSWORD': ['A.5.17'],
  'DATA_EXPOSURE': ['A.5.12', 'A.8.24'],
  'SENSITIVE_DATA': ['A.5.12', 'A.8.24'],
  'HARDCODED_SECRET': ['A.5.7', 'A.8.2'],
  'OPEN_PORT': ['A.8.20', 'A.8.21'],
  'SSL_TLS': ['A.8.24', 'A.5.33'],
  'WEAK_CIPHER': ['A.5.33', 'A.8.24'],
  'NETWORK_MISCONFIG': ['A.8.20', 'A.8.22'],
  'MISSING_SECURITY_HEADER': ['A.8.9', 'A.8.25'],
  'DEPENDENCY_VULN': ['A.8.8', 'A.8.29'],
  'OUTDATED_SOFTWARE': ['A.8.8', 'A.8.32'],
  'MISCONFIGURATION': ['A.5.21', 'A.8.9'],
  'COMMAND_INJECTION': ['A.8.2', 'A.8.25'],
  'FILE_UPLOAD': ['A.8.12', 'A.8.23'],
  'ZERO_DAY': ['A.5.7', 'A.8.8'],
  'DENIAL_OF_SERVICE': ['A.5.29', 'A.8.14'],
  'BUFFER_OVERFLOW': ['A.8.25'],
  'INSUFFICIENT_LOGGING': ['A.8.15', 'A.8.16'],
  'DNS_SPOOFING': ['A.8.20', 'A.8.21'],
  'PATH_TRAVERSAL': ['A.8.2', 'A.8.3'],
  'INFORMATION_DISCLOSURE': ['A.5.12', 'A.8.2'],
  'RACE_CONDITION': ['A.8.25'],
  'CRYPTOGRAPHIC_FAILURE': ['A.5.33', 'A.8.24'],
};

// 취약점 심각도 → 위험도 매핑
export const SEVERITY_TO_RISK_LEVEL: Record<string, 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'> = {
  CRITICAL: 'CRITICAL',
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
};

// ISMS-P 통제항목 상세 설명
export const ISMS_P_CONTROL_DESCRIPTIONS: Record<string, string> = {
  'SP-01': '조직의 정보보안목표와 업무 환경, 법규 요건 등을 반영하여 보안정책을 수립한다.',
  'SP-02': '내부·외부 환경 변화를 주기적으로 분석하여 보안정책의 유효성을 검토한다.',
  'SP-03': '최고관리자가 보안정책의 승인 및 이행을 확인한다.',
  'AM-01': '정보자산을 식별하고 목록으로 관리하며, 변경 시 목록을 갱신한다.',
  'AM-02': '정보자산의 기밀성, 무결성, 가용성 손실 시 영향을 분석하여 등급을 분류한다.',
  'AM-03': '정보자산의 관리 책임자를 지정하고 역할을 정의한다.',
  'AM-04': '저장매체의 생성, 배포, 사용, 파기 전 처리 등 전 과정 관절을 관리한다.',
  'HR-01': '입사 시 및 정기적으로 정보보안 교육을 실시하고 그 결과를 관리한다.',
  'HR-02': '보안 인식 제고를 위한 캠페인, 공지 등을 정기적으로 실시한다.',
  'HR-03': '채용 시 배경조사 절차를 수립·운영한다.',
  'HR-04': '퇴직자에게 보안 의무를 통보하고 정보 접근 권한을 철회한다.',
  'HR-05': '기밀정보에 접근하는 자에 대해 비밀유지 계약을 체결한다.',
  'PS-01': '정보처리시설에 대한 물리적 접근을 통제한다.',
  'PS-02': '구역별 출입 통제를 실시하고 로그를 기록한다.',
  'PS-03': '주요 구역에 CCTV 등 감시 장비를 설치한다.',
  'PS-04': '화재, 수재, 지진 등 자연재해 및 시설 장애에 대한 대비책을 마련한다.',
  'AC-01': '업무 필요 최소한의 접근 권한을 부여하고 주기적으로 검토한다.',
  'AC-02': '사용자 인증 절차를 수립하고 다중 인증을 적용한다.',
  'AC-03': '비밀번호 길이, 복잡성, 변경 주기 등을 규정한 정책을 수립한다.',
  'AC-04': '세션 타임아웃, 동시 접속 제한 등을 설정한다.',
  'AC-05': '원격 접속 시 VPN, 다중 인증 등 보안 조치를 적용한다.',
  'AC-06': '무선 네트워크 접근에 대해 인증 및 암호화를 적용한다.',
  'OS-01': '운영 절차를 문서화하고 변경 시 승인 절차를 거친다.',
  'OS-02': '시스템 변경 전 위험 평가를 실시하고 승인 후 적용한다.',
  'OS-03': '취약점 스캐닝 도구를 활용하여 주기적으로 취약점을 점검한다.',
  'OS-04': '악성코드 탐지 프로그램을 설치하고 최신 패턴으로 유지한다.',
  'OS-05': '주기적으로 백업을 수행하고 복구 테스트를 실시한다.',
  'OS-06': '시스템 로그를 수집, 보관하고 이상 징후를 모니터링한다.',
  'OS-07': '관리자 계정에 대해 엄격한 접근 통제와 감사 로그를 유지한다.',
  'OS-08': '시스템 장애 시 서비스 복구를 위한 절차와 대체 시설을 마련한다.',
  'CS-01': '네트워크를 세분화하고 경계에서 접근을 통제한다.',
  'CS-02': '전송 중인 정보를 암호화하고 무결성을 확인한다.',
  'CS-03': 'VPN 사용을 승인하고 보안 설정을 관리한다.',
  'CR-01': '암호화 사용 범위, 알고리즘 등을 규정한 정책을 수립한다.',
  'CR-02': '암호키의 안전한 생성, 배포, 저장, 폐기 절차를 수립한다.',
  'SR-01': '공급자에 대한 보안 요구사항을 계약에 포함한다.',
  'SR-02': '공급자의 보안 준수 상태를 주기적으로 확인한다.',
  'IM-01': '보안사고 대응 절차를 수립하고 담당자를 지정한다.',
  'IM-02': '보안사고 발생 시 관련 당사자에게 신속히 보고한다.',
  'IM-03': '시스템 복구 절차를 수립하고 복구 우선순위를 정한다.',
  'IM-04': '보안사고 증거를 적절히 수집하고 보존한다.',
  'BC-01': '핵심 업무 중단 시 영향을 분석하고 복구 순위를 정한다.',
  'BC-02': '비즈니스 연속성 계획(BCP)을 수립하고 주기적으로 갱신한다.',
  'BC-03': 'BCP를 정기적으로 검토하고 훈련 및 시뮬레이션을 실시한다.',
  'CO-01': '관련 법규를 식별하고 준수 절차를 수립한다.',
  'CO-02': '개인정보보호법 등 개인정보 관련 법규를 준수한다.',
  'CO-03': '저작권, 특허 등 지적재산권을 보호한다.',
  'CO-04': '보안 관련 기록을 적절히 분류하고 보존 기간을 준수한다.',
};

// 매핑 규칙에 따라 취약점 목록을 ISMS-P/ISO 27001에 매핑
export function mapVulnerabilitiesToCompliance(
  findings: Array<{
    category: string;
    severity: string;
    title: string;
    description: string;
  }>
): Array<{
  title: string;
  severity: string;
  description: string;
  recommendation: string;
  ismsControl: string;
  isoControl: string;
  ismsDomain: string;
}> {
  return findings.map((finding) => {
    const categoryKey = finding.category.toUpperCase();
    const ismsControls = VULNERABILITY_TO_ISMSP[categoryKey] || ['OS-03'];
    const isoControls = VULNERABILITY_TO_ISO27001[categoryKey] || ['A.8.2'];

    const ismsControlStr = ismsControls.join(', ');
    const isoControlStr = isoControls.join(', ');
    const ismsDomain = ISMS_P_DOMAIN_MAP[ismsControls[0]] || 'OPERATIONS_SECURITY';

    const recommendation = generateRecommendation(finding, ismsControls);

    return {
      title: finding.title,
      severity: finding.severity as any,
      description: finding.description,
      recommendation,
      ismsControl: ismsControlStr,
      isoControl: isoControlStr,
      ismsDomain,
    };
  });
}

// ISMS-P 통제항목 기반 개선 권고사항 생성
function generateRecommendation(
  finding: { category: string; severity: string; title: string },
  ismsControls: string[]
): string {
  const recommendations: string[] = [];

  if (ismsControls.includes('OS-03')) {
    recommendations.push('취약점 스캐닝 도구를 활용하여 정기적으로 점검하고 패치를 적용하세요.');
  }
  if (ismsControls.includes('AC-01')) {
    recommendations.push('접근 권한을 최소 권한 원칙에 따라 재검토하고 제한하세요.');
  }
  if (ismsControls.includes('AC-02')) {
    recommendations.push('다중 인증(MFA)을 적용하고 인증 절차를 강화하세요.');
  }
  if (ismsControls.includes('CR-01')) {
    recommendations.push('데이터 전송 및 저장에 암호화를 적용하세요.');
  }
  if (ismsControls.includes('OS-04')) {
    recommendations.push('악성코드 탐지 프로그램을 최신 상태로 유지하세요.');
  }
  if (ismsControls.includes('OS-06')) {
    recommendations.push('시스템 로깅을 강화하고 이상 징후를 모니터링하세요.');
  }
  if (ismsControls.includes('IM-01')) {
    recommendations.push('보안사고 대응 절차를 수립하고 정기적으로 훈련하세요.');
  }
  if (ismsControls.includes('CS-02')) {
    recommendations.push('TLS 1.2 이상을 사용하고 오래된 암호화 프로토콜을 비활성화하세요.');
  }

  // 중복 제거
  return Array.from(new Set(recommendations)).join(' ');
}

// 도메인별 통제항목 통계
export function getComplianceSummary(
  mappedFindings: Array<{
    ismsControl: string;
    severity: string;
  }>
): {
  totalFindings: number;
  byDomain: Record<string, { total: number; critical: number; high: number; medium: number; low: number }>;
  complianceRate: number;
} {
  const domainNames = ISMS_P_DOMAINS.map(d => d.id);
  const byDomain: Record<string, { total: number; critical: number; high: number; medium: number; low: number }> = {};

  domainNames.forEach(domain => {
    byDomain[domain] = { total: 0, critical: 0, high: 0, medium: 0, low: 0 };
  });

  mappedFindings.forEach(finding => {
    const controls = finding.ismsControl.split(', ');
    controls.forEach(ctrl => {
      const domain = ISMS_P_DOMAIN_MAP[ctrl.trim()];
      if (domain && byDomain[domain]) {
        byDomain[domain].total++;
        const severity = finding.severity.toLowerCase();
        if (severity === 'critical') byDomain[domain].critical++;
        else if (severity === 'high') byDomain[domain].high++;
        else if (severity === 'medium') byDomain[domain].medium++;
        else if (severity === 'low') byDomain[domain].low++;
      }
    });
  });

  const totalFindings = mappedFindings.length;
  // 기준: CRITICAL 제거 시 100%, HIGH 이하만 90%, MEDIUM 이하만 80%, LOW만 70%
  const maxSeverity = mappedFindings.reduce((max, f) => {
    const sev = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].indexOf(f.severity);
    return sev < max ? sev : max;
  }, 3);
  const complianceRate = Math.max(0, 100 - (maxSeverity * 10));

  return { totalFindings, byDomain, complianceRate };
}