// 클라우드 서비스 보안 설정 진단 파서
// AWS, Azure, GCP 지원

export interface CloudVulnerability {
  id: string;
  title: string;
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  ismsControl: string;
  isoControl: string;
  remediation: string;
  category: string;
  cveId?: string;
}

export interface CloudScanResult {
  provider: string;
  serviceType: string;
  totalChecks: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  complianceScore: number;
  findings: CloudVulnerability[];
  zeroDayVulns?: CloudVulnerability[];
}

// KISA 클라우드 보안 점검 기준
const CLOUD_CHECKS = [
  // AWS Checks
  {
    pattern: /"Public":\s*true|"Acl":\s*"public"|"Effect":\s*"Allow".*"Principal":\s*"\*"/i,
    title: 'S3 버킷 Public 접근 허용',
    description: 'S3 버킷이 공개되어 외부에서 anyone이 읽기/쓰기 가능한 상태입니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '버킷 정책을 통해 특정 IP 또는 IAM 역할만 접근 허용',
    category: '스토리지보안',
    provider: 'AWS',
    cweId: 'CWE-284'
  },
  {
    pattern: /"Version":\s*"2012-10-17".*"Statement".*"Effect":\s*"Allow".*"Principal":\s*"\*"/i,
    title: 'IAM 정책이 모든 사용자에게 허용',
    description: 'IAM 정책이 Principal: * 로 모든 사용자에게 권한을 허용하고 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.2.2',
    isoControl: 'A.9.4.2',
    remediation: '특정 사용자/역할에만 권한 부여, 최소 권한 원칙 적용',
    category: 'IAM',
    cweId: 'CWE-862'
  },
  {
    pattern: /"SourceIp":\s*"0\.0\.0\.0\/0"|"CidrIp":\s*"0\.0\.0\.0\/0"/i,
    title: '보안그룹에서 모든 IP 허용',
    description: '보안그룹 또는 NACL이 0.0.0.0/0 (모든 IP)에서 접근을 허용하고 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: '필요한 IP 범위만 허용, 특정 포트만 개방',
    category: '네트워크',
    cweId: 'CWE-1188'
  },
  {
    pattern: /"StorageEncryption":\s*false|encryption\s*disabled/i,
    title: '스토리지 암호화 미활성화',
    description: 'RDS/EBS/EFS 저장 데이터 암호화가 비활성화되어 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.8.10.1',
    remediation: 'AWS KMS를 활용한 암호화 활성화',
    category: '데이터보호',
    provider: 'AWS',
    cweId: 'CWE-311'
  },
  {
    pattern: /"LoggingEnabled":\s*false|cloudtrail.*not configured/i,
    title: 'CloudTrail 로깅 미구성',
    description: 'AWS CloudTrail이 활성화되지 않았습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.4.1',
    isoControl: 'A.12.4.1',
    remediation: 'CloudTrail 활성화, S3 버킷에 로깅 저장',
    category: '감사',
    provider: 'AWS'
  },
  {
    pattern: /"MfaDelete":\s*false|"MultiFactorAuthPresent":\s*false/i,
    title: 'MFA 미활성화',
    description: 'MFA(Multi-Factor Authentication)가 활성화되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.2.1',
    isoControl: 'A.9.4.2',
    remediation: '루트 계정 및 IAM 사용자 MFA 활성화',
    category: '인증',
    provider: 'AWS',
    cweId: 'CWE-287'
  },
  {
    pattern: /kms.*key.*default|default.*kms/i,
    title: '기본 KMS 키 사용',
    description: '기본 KMS 키를 사용하고 있어 키 교체 및 접근 통제가 어렵습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.10.1.1',
    remediation: '사용자 정의 KMS 키 생성 및 사용',
    category: '키관리',
    provider: 'AWS'
  },
  {
    pattern: /lambda.*public|FunctionUrl.*AuthType.*NONE/i,
    title: 'Lambda 함수 Public 노출',
    description: 'Lambda 함수가 공개되어 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: 'Lambda 함수 URL 비공개 또는 API Gateway 활용',
    category: '서버리스',
    provider: 'AWS'
  },
  // Azure Checks
  {
    pattern: /PublicAccess.*Enabled|AllowPublicAccess.*true/i,
    title: 'Azure Storage Public 접근 허용',
    description: 'Azure Storage 계정이 공개 접근을 허용하고 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '네트워크 규칙을 통해 특정 IP/VNET만 접근 허용',
    category: '스토리지보안',
    provider: 'AZURE',
    cweId: 'CWE-284'
  },
  {
    pattern: /enable.*firewall.*false|firewall.*enabled.*false/i,
    title: 'Storage 방화벽 미설정',
    description: 'Azure Storage 방화벽이 비활성화되어 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: '방화벽 규칙 설정 및 Trusted Services 허용',
    category: '네트워크',
    provider: 'AZURE'
  },
  {
    pattern: /sql.*transparentDataEncryption.*disabled/i,
    title: 'SQL 암호화 미활성화',
    description: 'Azure SQL Database 투명 암호화(TDE)가 비활성화되어 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.8.10.1',
    remediation: 'TDE 활성화',
    category: '데이터보호',
    provider: 'AZURE'
  },
  {
    pattern: /auditing.*enabled.*false|auditLogs.*enabled.*false/i,
    title: '감사 로깅 미설정',
    description: 'Azure 감사 로그가 활성화되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.4.1',
    isoControl: 'A.12.4.1',
    remediation: 'Audit Logs 활성화',
    category: '감사',
    provider: 'AZURE'
  },
  {
    pattern: /private.*endpoint.*not.*configured/i,
    title: 'Private Endpoint 미사용',
    description: 'Private Endpoint가 구성되지 않아 공용 네트워크 통해 접근합니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'Private Endpoint 구성으로 프라이빗 네트워크 접근만 허용',
    category: '네트워크',
    provider: 'AZURE'
  },
  // GCP Checks
  {
    pattern: /allUsers|allAuthenticatedUsers|iam\.policy.*principal.*allUsers/i,
    title: 'GCP Storage 공개 접근',
    description: 'GCP Cloud Storage 버킷이 allUsers 또는 allAuthenticatedUsers에게 공개되어 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'IAM 정책에서 불필요한Bindings 제거',
    category: '스토리지보안',
    provider: 'GCP',
    cweId: 'CWE-284'
  },
  {
    pattern: /firewall.*allow.*0\.0\.0\.0\/0|sourceRanges.*0\.0\.0\.0\/0/i,
    title: 'GCP 방화벽 모든 IP 허용',
    description: '방화벽 규칙이 0.0.0.0/0 에서 모든 포트를 허용하고 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: '특정 IP 범위 및 포트만 허용하는 규칙 생성',
    category: '네트워크',
    provider: 'GCP',
    cweId: 'CWE-1188'
  },
  {
    pattern: /enableLogging.*false|logConfig.*enabled.*false/i,
    title: 'GCP 로깅 미활성화',
    description: 'Cloud Logging이 활성화되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.4.1',
    isoControl: 'A.12.4.1',
    remediation: 'Cloud Logging 활성화',
    category: '감사',
    provider: 'GCP'
  },
  {
    pattern: /kmsKeyName.*default|cmek.*not.*configured/i,
    title: 'CMEK 미사용',
    description: '기본 CMEK(고객 관리 암호화 키) 대신 기본 키를 사용하고 있습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.10.1.1',
    remediation: 'Cloud KMS에서 사용자 정의 키 생성 및 사용',
    category: '키관리',
    provider: 'GCP'
  },
  {
    pattern: /serviceAccount.*iam\.googleusercontent\.com|principal.*instance/i,
    title: '기본 서비스 계정 과다 권한',
    description: '기본 서비스 계정이 과도한 권한을 가지고 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.2.2',
    isoControl: 'A.9.4.2',
    remediation: '사용자 정의 서비스 계정 생성 및 최소 권한 할당',
    category: 'IAM',
    provider: 'GCP'
  },
  // 공통 체크
  {
    pattern: /password|pwd|secret|access.key|api.key/i,
    title: '민감 정보 하드코딩',
    description: '코드 또는 설정 파일에 비밀번호/API 키가 평문으로 포함되어 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.10.1.1',
    remediation: '시크릿 관리 서비스 사용 (AWS Secrets Manager, Azure Key Vault, GCP Secret Manager)',
    category: '시크릿관리',
    cweId: 'CWE-798'
  },
  {
    pattern: /tls.*1\.0|tls.*1\.1|ssl.*v3|protocol.*version.*1\.0/i,
    title: '취약한 TLS 버전 사용',
    description: 'TLS 1.0/1.1 또는 SSL을 사용하고 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.10.1.1',
    remediation: 'TLS 1.2 이상 사용',
    category: '암호화',
    cweId: 'CWE-326'
  },
  {
    pattern: /crossDomainPolicy|jsonp|cors.*allow.*\*|Access-Control-Allow-Origin.*\*/i,
    title: 'CORS 과다 허용',
    description: 'CORS가 모든 도메인(*)을 허용하고 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: '특정 도메인만 허용',
    category: '웹보안',
    cweId: 'CWE-346'
  },
  {
    pattern: /debug.*true|DEBUG.*true|mode.*development/i,
    title: '디버그 모드 활성화',
    description: '애플리케이션이 디버그 모드로 실행되고 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.4.1',
    isoControl: 'A.12.4.1',
    remediation: '프로덕션에서는 디버그 모드 비활성화',
    category: '설정'
  },
  {
    pattern: /backup.*enabled.*false|replication.*disabled/i,
    title: '백업/복제 미설정',
    description: '데이터 백업 또는 복제가 구성되지 않았습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.14.1.1',
    isoControl: 'A.17.1.1',
    remediation: '백업 주기 및 복제 구성',
    category: '가용성'
  },
];

// 제공자 감지 패턴
const PROVIDER_PATTERNS: Record<string, RegExp[]> = {
  'AWS': [/"AWS":/i, /arn:aws:/i, /"Amazon":/i, /aws_/i, /"s3":/i, /"ec2":/i],
  'AZURE': [/"azure":/i, /"Microsoft.Azure":/i, /azure_/i, /"storageAccount":/i, /"Microsoft.Compute":/i],
  'GCP': [/"google":/i, /"gcp":/i, /googleapis/i, /"storage":/i, /"compute":/i],
};

export function parseCloudConfig(content: string, assetType: string): CloudScanResult {
  const findings: CloudVulnerability[] = [];
  const zeroDayVulns: CloudVulnerability[] = [];
  
  // 제공자 감지
  let provider = 'Unknown';
  let serviceType = 'Multi-Service';
  
  if (PROVIDER_PATTERNS['AWS'].some(p => p.test(content))) {
    provider = 'AWS';
    const match = content.match(/"service":\s*"(\w+)"/i);
    serviceType = match ? match[1] : 'EC2/S3/RDS/IAM';
  } else if (PROVIDER_PATTERNS['AZURE'].some(p => p.test(content))) {
    provider = 'Azure';
    const match = content.match(/"type":\s*"Microsoft\.(\w+)"/i);
    serviceType = match ? match[1] : 'VM/Storage/SQL';
  } else if (PROVIDER_PATTERNS['GCP'].some(p => p.test(content))) {
    provider = 'GCP';
    const match = content.match(/"type":\s*"(\w+)"/i);
    serviceType = match ? match[1] : 'Compute/Storage';
  }

  // 클라우드 제공자 결정
  const providerMap: Record<string, string[]> = {
    'CLOUD_AWS': ['AWS'],
    'CLOUD_AZURE': ['AZURE'],
    'CLOUD_GCP': ['GCP'],
  };
  const allowedProviders = providerMap[assetType] || ['AWS', 'AZURE', 'GCP'];

  // 체크 패턴 검사
  for (const check of CLOUD_CHECKS) {
    const checkProviders = check.provider ? [check.provider] : ['AWS', 'AZURE', 'GCP'];
    const hasMatchProvider = checkProviders.some(p => allowedProviders.includes(p));
    
    if (!hasMatchProvider) continue;
    
    if (check.pattern.test(content)) {
      const vulnerability: CloudVulnerability = {
        id: `CLOUD-${check.title.substring(0, 3).toUpperCase()}-${findings.length + 1}`,
        title: check.title,
        description: check.description,
        severity: check.severity,
        ismsControl: check.ismsControl,
        isoControl: check.isoControl,
        remediation: check.remediation,
        category: check.category,
      };
      
      // 제로daya 취약점 체크 (취약한 암호화, 민감 정보 노출 등)
      if (check.cweId && ['CWE-284', 'CWE-287', 'CWE-798'].includes(check.cweId)) {
        vulnerability.cveId = `CWE-${check.cweId}`;
        zeroDayVulns.push(vulnerability);
      }
      
      findings.push(vulnerability);
    }
  }

  // 중복 제거
  const uniqueFindings = findings.filter((item, index, self) => 
    index === self.findIndex(t => t.title === item.title)
  );

  // 취약점 수 계산
  const criticalCount = uniqueFindings.filter(f => f.severity === 'CRITICAL').length;
  const highCount = uniqueFindings.filter(f => f.severity === 'HIGH').length;
  const mediumCount = uniqueFindings.filter(f => f.severity === 'MEDIUM').length;
  const lowCount = uniqueFindings.filter(f => f.severity === 'LOW').length;

  // 준수율 계산
  const availableChecks = CLOUD_CHECKS.filter(c => 
    !c.provider || allowedProviders.includes(c.provider)
  ).length;
  const maxPoints = availableChecks * 10;
  const currentPoints = (criticalCount * 10) + (highCount * 7) + (mediumCount * 4) + (lowCount * 2);
  const complianceScore = Math.max(0, Math.round(100 - (currentPoints / maxPoints) * 100));

  return {
    provider,
    serviceType,
    totalChecks: availableChecks,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    complianceScore,
    findings: uniqueFindings,
    zeroDayVulns: zeroDayVulns.length > 0 ? zeroDayVulns : undefined,
  };
}