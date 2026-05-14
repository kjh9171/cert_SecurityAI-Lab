// 보안장비 보안 진단 파서
// Fortinet FortiGate, Palo Alto Networks, Cisco ASA 지원

export interface SecurityVulnerability {
  id: string;
  title: string;
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  ismsControl: string;
  isoControl: string;
  remediation: string;
  category: string;
}

export interface SecurityScanResult {
  vendor: string;
  model: string;
  totalChecks: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  complianceScore: number;
  findings: SecurityVulnerability[];
}

// KISA 보안장비 보안 점검 기준
const SECURITY_CHECKS = [
  // 공통 체크
  {
    pattern: /admin login|administrator access/i,
    title: '관리자 접근 제한 미흡',
    description: '관리 인터페이스가 내부 네트워크에서만 접근 가능하도록 설정되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: '관리 인터페이스를 신뢰된 IP에서만 접근 허용',
    category: '접근통제',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  {
    pattern: /ssl vpn|ssl-vpn|https admin/i,
    title: 'SSL VPN/관리 HTTPS 미구성',
    description: 'SSL VPN 또는 HTTPS 관리 연결이 적절히 구성되지 않았습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: 'SSL VPN 활성화 및 인증서 검증 설정',
    category: 'VPN',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  {
    pattern: /user authentication|local user|radius server|tacacs/i,
    title: '사용자 인증 미구성',
    description: '로컬 사용자 또는 외부 인증서버(RADIUS/TACACS)가 구성되지 않았습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.2.2',
    isoControl: 'A.9.4.2',
    remediation: 'RADIUS/TACACS 서버 연동 또는 로컬 사용자 최소 구성',
    category: '인증',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  {
    pattern: /log.*enable|logging|audit log/i,
    title: '로깅 미구성',
    description: '보안 이벤트 로깅이 활성화되어 있지 않습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.12.4.1',
    isoControl: 'A.12.4.1',
    remediation: '로깅 활성화 및 syslog 서버로 전송 설정',
    category: '감사',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  {
    pattern: /firmware|version|update/i,
    title: '펌웨어 업데이트 미실시',
    description: '보안장비 펌웨어가 최신 상태가 아닙니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.6.1',
    isoControl: 'A.8.8.1',
    remediation: '최신 펌웨어로 업데이트',
    category: '시스템보안',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  {
    pattern: /idle timeout|session timeout/i,
    title: '세션 타임아웃 미설정',
    description: '관리 세션 타임아웃이 설정되어 있지 않습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: '적절한 세션 타임아웃 설정 (5-15분)',
    category: '세션관리',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  // FortiGate 특화
  {
    pattern: /fortiguard|antivirus|web filter|ips/i,
    title: 'FortiGuard 서비스 미활성화',
    description: 'Antivirus, Web Filter, IPS 서비스가 활성화되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.2.1',
    isoControl: 'A.8.8.1',
    remediation: 'FortiGuard 서비스 활성화 및 프로필 적용',
    category: '보안서비스',
    vendor: ['FORTIGATE']
  },
  {
    pattern: /failover|ha|high availability/i,
    title: 'HA 이중화 미구성',
    description: '고가용성(HA) 구성이 되어 있지 않습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.14.1.1',
    isoControl: 'A.17.1.1',
    remediation: 'HA 구성으로 이중화 구현',
    category: '가용성',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  {
    pattern: /Intrusion.*prevention|ips profile|signature/i,
    title: 'IPS 시그니처 미적용',
    description: '침입 방지 시그니처가 업데이트되지 않았거나 적용되지 않았습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.2.1',
    isoControl: 'A.8.8.1',
    remediation: 'IPS 시그니처 업데이트 및 프로필 적용',
    category: '보안서비스',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  {
    pattern: /policy.*any|any.*any.*accept/i,
    title: '전체 허용 정책 존재',
    description: '출처/목적지/서비스가 모두 any인 허용 정책이 존재합니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '전체 허용 정책 삭제 및 명시적 규칙 구성',
    category: '정책',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  {
    pattern: /nat|pat|overload/i,
    title: 'NAT 규칙 과다 구성',
    description: '과도한 NAT 규칙이 설정되어 있습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '불필요한 NAT 규칙 제거',
    category: 'NAT',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  // Palo Alto 특화
  {
    pattern: /zone.*trust|zone.*untrust/i,
    title: '영역(Zone) 미설정',
    description: '네트워크 영역이 적절히 구분되지 않았습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '신뢰/비신뢰 영역 설정 및 정책 적용',
    category: '네트워크',
    vendor: ['PALO_ALTO']
  },
  {
    pattern: /url filtering|decryption|ssl inspect/i,
    title: 'URL 필터링/SSL 검사 미활성화',
    description: 'URL 필터링 또는 SSL 검증이 비활성화되어 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.2.1',
    isoControl: 'A.8.8.1',
    remediation: 'URL 프로필 활성화 및 SSL 검사 설정',
    category: '보안서비스',
    vendor: ['PALO_ALTO']
  },
  {
    pattern: /user-id|globalprotect| captive portal/i,
    title: 'User-ID 미구성',
    description: '사용자 기반 정책(User-ID)이 구성되지 않았습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.2.2',
    isoControl: 'A.9.4.2',
    remediation: 'User-ID 활성화 및 AD 연동',
    category: '인증',
    vendor: ['PALO_ALTO']
  },
  // Cisco ASA 특화
  {
    pattern: /nameif|interface.*security-level/i,
    title: '인터페이스 보안 레벨 미설정',
    description: '보안 레벨이 기본값으로 설정되어 있습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '인터페이스별 보안 레벨 적절히 설정',
    category: '네트워크',
    vendor: ['CISCO_ASA']
  },
  {
    pattern: /same-security-traffic|inspect.*ftp|inspect.*http/i,
    title: '애플리케이션 검사 미활성화',
    description: 'FTP, HTTP 등 애플리케이션 검사가 활성화되어 있지 않습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '필요한 애플리케이션 검사 활성화',
    category: '보안서비스',
    vendor: ['CISCO_ASA']
  },
  {
    pattern: /object network|nat.*global/i,
    title: 'NAT pools 미구성',
    description: 'NAT 풀(Pool)이 적절히 구성되지 않았습니다.',
    severity: 'LOW' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'NAT 풀 크기 및 주소 범위 적절히 설정',
    category: 'NAT',
    vendor: ['CISCO_ASA']
  },
  {
    pattern: /crypto ipsec|ikev2|transform-set/i,
    title: 'VPN 암호화 약함',
    description: 'VPN 암호화 프로토콜 또는 알고리즘이 약합니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.10.1.1',
    remediation: 'AES-256, SHA-256 이상 사용',
    category: 'VPN',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
  {
    pattern: /threat.*detection|tunnel.*inspection/i,
    title: '위협 탐지 미활성화',
    description: 'ATP(Advanced Threat Protection)가 비활성화되어 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.2.1',
    isoControl: 'A.8.8.1',
    remediation: 'ATP/위협 탐지 서비스 활성화',
    category: '보안서비스',
    vendor: ['FORTIGATE', 'PALO_ALTO']
  },
  {
    pattern: /certificate|self-signed|trusted ca/i,
    title: '인증서 검증 미흡',
    description: 'SSL 인증서 검증이 비활성화되어 있습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.10.1.1',
    remediation: '신뢰할 수 있는 CA 인증서 설치 및 검증 활성화',
    category: '암호화',
    vendor: ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA']
  },
];

// 벤더별 패턴
const VENDOR_PATTERNS: Record<string, RegExp[]> = {
  'FORTIGATE': [/fortigate|fortios/i, /config firewall/i],
  'PALO_ALTO': [/palo alto|pan-os/i, /set security/i],
  'CISCO_ASA': [/cisco asa|asa.*version/i, /object network/i],
};

export function parseSecurityConfig(content: string, osType: string): SecurityScanResult {
  const findings: SecurityVulnerability[] = [];
  
  // 벤더 감지
  let vendor = 'Unknown';
  let model = 'Unknown';
  
  if (VENDOR_PATTERNS['FORTIGATE'].some(p => p.test(content))) {
    vendor = 'Fortinet';
    const match = content.match(/FortiGate-(\w+)/i);
    model = match ? `FortiGate-${match[1]}` : 'FortiGate';
  } else if (VENDOR_PATTERNS['PALO_ALTO'].some(p => p.test(content))) {
    vendor = 'Palo Alto Networks';
    const match = content.match(/PAN-OS\s+(\d+\.\d+)/i);
    model = match ? `PAN-OS ${match[1]}` : 'Palo Alto Firewall';
  } else if (VENDOR_PATTERNS['CISCO_ASA'].some(p => p.test(content))) {
    vendor = 'Cisco';
    const match = content.match(/ASA\s+(\d+\.\d+)/i);
    model = match ? `ASA ${match[1]}` : 'Cisco ASA';
  }

  // 체크 패턴 검사
  for (const check of SECURITY_CHECKS) {
    const vendorCheck = check.vendor || ['FORTIGATE', 'PALO_ALTO', 'CISCO_ASA'];
    if (!vendorCheck.includes(osType)) continue;
    
    if (check.pattern.test(content)) {
      findings.push({
        id: `SEC-${check.title.substring(0, 3).toUpperCase()}-${findings.length + 1}`,
        title: check.title,
        description: check.description,
        severity: check.severity,
        ismsControl: check.ismsControl,
        isoControl: check.isoControl,
        remediation: check.remediation,
        category: check.category,
      });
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
  const availableChecks = SECURITY_CHECKS.filter(c => 
    c.vendor?.includes(osType) || !c.vendor
  ).length;
  const maxPoints = availableChecks * 10;
  const currentPoints = (criticalCount * 10) + (highCount * 7) + (mediumCount * 4) + (lowCount * 2);
  const complianceScore = Math.max(0, Math.round(100 - (currentPoints / maxPoints) * 100));

  return {
    vendor,
    model,
    totalChecks: availableChecks,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    complianceScore,
    findings: uniqueFindings,
  };
}