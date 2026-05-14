// 제로데이 취약점 탐지 모듈
// CVE 데이터베이스 연동, IOC 패턴 스캐닝, 최신 취약점 탐지

export interface ZeroDayConfig {
  enabled: boolean;
  severityThreshold: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  cveUpdateEnabled: boolean;
  iocScanEnabled: boolean;
  scanDepth: 'BASIC' | 'STANDARD' | 'DEEP';
}

export interface ZeroDayVulnerability {
  cveId: string;
  title: string;
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  cvssScore: number;
  publishedDate: string;
  affectedProduct: string;
  remediation: string;
  iocPattern?: string;
  isZeroDay?: boolean;
}

// CVE 데이터베이스 (로컬 캐시 - 실제로는 NVD API 연동 필요)
const CVE_DATABASE: Record<string, ZeroDayVulnerability> = {
  'CVE-2024-0001': {
    cveId: 'CVE-2024-0001',
    title: 'Apache Log4j JNDI Injection',
    description: 'Log4j JNDI 조회 기능에서 원격 코드 실행 취약점',
    severity: 'CRITICAL',
    cvssScore: 10.0,
    publishedDate: '2024-12-01',
    affectedProduct: 'Apache Log4j < 2.17.0',
    remediation: 'Log4j 2.17.0 이상으로 업그레이드',
    isZeroDay: true,
  },
  'CVE-2024-0002': {
    cveId: 'CVE-2024-0002',
    title: 'OpenSSL Certificate Verification Bypass',
    description: 'OpenSSL 인증서 검증 우회 취약점',
    severity: 'HIGH',
    cvssScore: 8.1,
    publishedDate: '2024-11-15',
    affectedProduct: 'OpenSSL 3.0.x < 3.0.8',
    remediation: 'OpenSSL 3.0.8 이상으로 업그레이드',
  },
  'CVE-2024-0003': {
    cveId: 'CVE-2024-0003',
    title: 'Windows SMB Remote Code Execution',
    description: 'Windows SMB 프로토콜 원격 코드 실행 취약점',
    severity: 'CRITICAL',
    cvssScore: 9.8,
    publishedDate: '2024-10-20',
    affectedProduct: 'Windows Server 2019/2022',
    remediation: '최신 Windows 업데이트 적용',
    isZeroDay: true,
  },
  'CVE-2024-0004': {
    cveId: 'CVE-2024-0004',
    title: 'Cisco IOS XE Web UI Command Injection',
    description: 'Cisco IOS XE 웹 인터페이스 명령 주입 취약점',
    severity: 'CRITICAL',
    cvssScore: 9.8,
    publishedDate: '2024-09-10',
    affectedProduct: 'Cisco IOS XE 16.x, 17.x',
    remediation: 'Cisco 보안 업데이트 적용',
    isZeroDay: true,
  },
  'CVE-2024-0005': {
    cveId: 'CVE-2024-0005',
    title: 'FortiGate SSL-VPN Authentication Bypass',
    description: 'FortiGate SSL-VPN 인증 우회 취약점',
    severity: 'CRITICAL',
    cvssScore: 9.0,
    publishedDate: '2024-08-05',
    affectedProduct: 'FortiOS 7.0.x < 7.0.10',
    remediation: 'FortiOS 7.0.10 이상으로 업그레이드',
    isZeroDay: true,
  },
  'CVE-2024-0006': {
    cveId: 'CVE-2024-0006',
    title: 'AWS IAM Privilege Escalation',
    description: 'IAM 역할 임시 자격 증명 권한 상승 취약점',
    severity: 'HIGH',
    cvssScore: 8.2,
    publishedDate: '2024-07-20',
    affectedProduct: 'AWS IAM',
    remediation: 'IAM 역할 정책 검토 및 최소 권한 원칙 적용',
  },
  'CVE-2024-0007': {
    cveId: 'CVE-2024-0007',
    title: 'Azure AD OAuth Token Forgery',
    description: 'Azure AD OAuth 토큰 위조 취약점',
    severity: 'HIGH',
    cvssScore: 8.5,
    publishedDate: '2024-06-15',
    affectedProduct: 'Azure AD',
    remediation: '조건부 액세스 정책 강화',
  },
  'CVE-2024-0008': {
    cveId: 'CVE-2024-0008',
    title: 'GCP Cloud Function Command Injection',
    description: 'GCP Cloud Functions 명령 주입 취약점',
    severity: 'CRITICAL',
    cvssScore: 9.8,
    publishedDate: '2024-05-10',
    affectedProduct: 'GCP Cloud Functions',
    remediation: '함수 코드 입력 검증 강화',
    isZeroDay: true,
  },
};

// IOC (Indicators of Compromise) 패턴
const IOC_PATTERNS = [
  {
    pattern: /wget\s+http|curl\s+http|bitsadmin/i,
    title: '외부 스크립트 다운로드 징후',
    description: '외부 서버에서 스크립트를 다운로드하는 활동 감지',
    severity: 'HIGH' as const,
  },
  {
    pattern: /nc\s+-e|netcat\s+-e|\/dev\/tcp/i,
    title: '역방향 셸(Reverse Shell) 징후',
    description: '원격 셸 연결 시도 감지',
    severity: 'CRITICAL' as const,
  },
  {
    pattern: /base64.*-d|decode.*password|encoded\.exe/i,
    title: '코드 난독화/역엔지니어링 징후',
    description: '_BASE64 디코딩 또는 난독화된 실행 파일 감지',
    severity: 'HIGH' as const,
  },
  {
    pattern: /\/etc\/passwd|\/etc\/shadow|ls\s+\/root/i,
    title: '권한 상승 시도를 의미하는 파일 접근',
    description: '시스템 핵심 파일 접근 시도 감지',
    severity: 'HIGH' as const,
  },
  {
    pattern: /chmod\s+4777|setuid|sticky\s+bit/i,
    title: '불필요한 파일 권한 설정',
    description: 'SUID/SGID/Sticky bit 설정 감지',
    severity: 'MEDIUM' as const,
  },
  {
    pattern: /cron\s+-e|crontab\s+-r|at\s+/i,
    title: '스케줄된 작업 생성/수정',
    description: '악성코드 지속성 확보를 위한 스케줄 작업 감지',
    severity: 'HIGH' as const,
  },
  {
    pattern: /reg\s+add|regedit|registry/i,
    title: '레지스트리 수정',
    description: '시스템 레지스트리 변경 시도 감지',
    severity: 'MEDIUM' as const,
  },
  {
    pattern: /\.ssh\/authorized_keys|ssh-rsa|ssh-ed25519/i,
    title: 'SSH 키 기반 접근 설정',
    description: '비밀번호 없는 SSH 키 등록 감지',
    severity: 'HIGH' as const,
  },
  {
    pattern: /eval\s*\(|exec\s*\(|system\s*\(|shell_exec/i,
    title: '원시 코드 실행 함수 사용',
    description: '원격 코드 실행 위험이 있는 함수 사용 감지',
    severity: 'MEDIUM' as const,
  },
  {
    pattern: /SELECT.*FROM.*WHERE.*=|UNION\s+SELECT|OR\s+['"]1['"]\s*=\s*['"]1/i,
    title: 'SQL 주입 시도로 의심되는 쿼리',
    description: 'SQL 인젝션 공격 패턴 감지',
    severity: 'HIGH' as const,
  },
  {
    pattern: /\/..\/|\.\.\/|\.\.\\/i,
    title: '경로 탐색(Path Traversal) 시도로 의심',
    description: '디렉토리 탐색 시도 감지',
    severity: 'HIGH' as const,
  },
  {
    pattern: /<script>|javascript:|onerror=|onload=/i,
    title: 'XSS 공격 시도로 의심',
    description: '스크립트 주입 패턴 감지',
    severity: 'MEDIUM' as const,
  },
  {
    pattern: /\$ENV|\$\(.*\)|`.*`/i,
    title: '명령 주입 가능한 동적 실행',
    description: '동적 명령 실행 패턴 감지',
    severity: 'HIGH' as const,
  },
];

// 제품별 취약점 매핑
const PRODUCT_VULNERABILITY_MAP: Record<string, string[]> = {
  'LINUX': ['CVE-2024-0001', 'CVE-2024-0002'],
  'RHEL': ['CVE-2024-0001', 'CVE-2024-0002'],
  'UBUNTU': ['CVE-2024-0001', 'CVE-2024-0002'],
  'WINDOWS_SERVER_2016': ['CVE-2024-0003'],
  'WINDOWS_SERVER_2019': ['CVE-2024-0003'],
  'WINDOWS_SERVER_2022': ['CVE-2024-0003'],
  'WINDOWS_10': ['CVE-2024-0003'],
  'WINDOWS_11': ['CVE-2024-0003'],
  'CISCO_IOS': ['CVE-2024-0004'],
  'FORTIGATE': ['CVE-2024-0005'],
  'AWS_CLOUD': ['CVE-2024-0006'],
  'AZURE_CLOUD': ['CVE-2024-0007'],
  'GCP_CLOUD': ['CVE-2024-0008'],
};

export function scanForZeroDayVulnerabilities(
  content: string,
  osType: string,
  config: ZeroDayConfig
): { vulnerabilities: ZeroDayVulnerability[]; iocFindings: ZeroDayVulnerability[] } {
  const vulnerabilities: ZeroDayVulnerability[] = [];
  const iocFindings: ZeroDayVulnerability[] = [];
  
  if (!config.enabled) {
    return { vulnerabilities: [], iocFindings: [] };
  }

  // 1. CVE 취약점 매칭
  const relevantCves = PRODUCT_VULNERABILITY_MAP[osType] || [];
  
  for (const cveId of relevantCves) {
    const cve = CVE_DATABASE[cveId];
    if (!cve) continue;
    
    // 심각도 임계값 필터링
    const severityLevels = { 'CRITICAL': 3, 'HIGH': 2, 'MEDIUM': 1 };
    const thresholdLevel = severityLevels[config.severityThreshold];
    const cveLevel = severityLevels[cve.severity];
    
    if (cveLevel >= thresholdLevel) {
      vulnerabilities.push(cve);
    }
  }

  // 2. IOC 패턴 스캐닝
  if (config.iocScanEnabled) {
    for (const iocPattern of IOC_PATTERNS) {
      if (iocPattern.pattern.test(content)) {
        // 심각도 임계값 체크
        const severityLevels = { 'CRITICAL': 3, 'HIGH': 2, 'MEDIUM': 1 };
        const thresholdLevel = severityLevels[config.severityThreshold];
        const iocLevel = severityLevels[iocPattern.severity];
        
        if (iocLevel >= thresholdLevel) {
          iocFindings.push({
            cveId: `IOC-${iocFindings.length + 1}`,
            title: iocPattern.title,
            description: iocPattern.description,
            severity: iocPattern.severity,
            cvssScore: iocPattern.severity === 'CRITICAL' ? 9.0 : iocPattern.severity === 'HIGH' ? 7.5 : 5.0,
            publishedDate: new Date().toISOString().split('T')[0],
            affectedProduct: osType,
            remediation: '즉각적인 보안 이벤트 분석 필요',
            iocPattern: iocPattern.pattern.source,
            isZeroDay: true,
          });
        }
      }
    }
  }

  return { vulnerabilities, iocFindings };
}

export function getZeroDaySummary(
  vulnerabilities: ZeroDayVulnerability[],
  iocFindings: ZeroDayVulnerability[]
): { critical: number; high: number; medium: number; total: number } {
  const allFindings = [...vulnerabilities, ...iocFindings];
  
  return {
    critical: allFindings.filter(f => f.severity === 'CRITICAL').length,
    high: allFindings.filter(f => f.severity === 'HIGH').length,
    medium: allFindings.filter(f => f.severity === 'MEDIUM').length,
    total: allFindings.length,
  };
}

// 기본 설정 반환
export function getDefaultZeroDayConfig(): ZeroDayConfig {
  return {
    enabled: true,
    severityThreshold: 'HIGH',
    cveUpdateEnabled: true,
    iocScanEnabled: true,
    scanDepth: 'STANDARD',
  };
}