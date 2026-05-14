// 네트워크 장비 보안 진단 파서
// Cisco IOS, Huawei VRP, Juniper Junos 지원

export interface NetworkVulnerability {
  id: string;
  title: string;
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  ismsControl: string;
  isoControl: string;
  remediation: string;
  category: string;
}

export interface NetworkScanResult {
  vendor: string;
  model: string;
  totalChecks: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  complianceScore: number;
  findings: NetworkVulnerability[];
}

// KISA 네트워크 장비 보안 점검 기준
const NETWORK_CHECKS = [
  // Cisco IOS Checks
  {
    pattern: /enable secret|enable password/i,
    title: '활성화된 비밀번호 암호화 미흡',
    description: '활성화된 비밀번호가 MD5 해시로 저장되어 있습니다. SHA-256 사용을 권장합니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.2.1',
    isoControl: 'A.9.4.3',
    remediation: 'enable secret [type 8] [password] 형식으로 SHA-256 사용',
    category: '인증',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /service password-encryption/i,
    title: '서비스 비밀번호 암호화 미활성화',
    description: 'service password-encryption이 활성화되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.2.1',
    isoControl: 'A.9.4.3',
    remediation: 'service password-encryption 활성화',
    category: '인증',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /line vty.*login|line console.*no password/i,
    title: '원격 접속 비밀번호 미설정',
    description: 'VTY 라인이 비밀번호 없이 구성되어 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: 'VTY 라인에 비밀번호 설정 및 AAA 인증 적용',
    category: '접근통제',
    vendor: ['CISCO_IOS', 'HUAWEI_VRP', 'JUNIPER_JUNOS']
  },
  {
    pattern: /aaa new-model/i,
    title: 'AAA 인증 미구성',
    description: 'AAA (Authentication, Authorization, Accounting)가 구성되지 않았습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.2.2',
    isoControl: 'A.9.4.2',
    remediation: 'aaa new-model 활성화 및 로컬/RADIUS/TACACS+ 인증 구성',
    category: '인증',
    vendor: ['CISCO_IOS', 'HUAWEI_VRP', 'JUNIPER_JUNOS']
  },
  {
    pattern: /ip http server|ip https server/i,
    title: 'HTTP/HTTPS 서버 활성화',
    description: 'HTTP 또는 HTTPS 서버가 불필요하게 활성화되어 있습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '불필요한 HTTP/HTTPS 서버 비활성화',
    category: '서비스',
    vendor: ['CISCO_IOS', 'HUAWEI_VRP']
  },
  {
    pattern: /snmp-server community|snmp community/i,
    title: 'SNMP 커뮤니티 문자열 기본값 사용',
    description: 'SNMP 커뮤니티 문자열이 기본값(public, private)을 사용하고 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.3',
    remediation: '강력한 커뮤니티 문자열 설정, SNMPv3 사용 권장',
    category: '서비스',
    vendor: ['CISCO_IOS', 'HUAWEI_VRP', 'JUNIPER_JUNOS']
  },
  {
    pattern: /no service tcp-small-servers|no service udp-small-servers/i,
    title: '소형 서버 서비스 비활성화',
    description: ' pequeñas TCP/UDP 서비스가 비활성화되어 있지 않습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'no service tcp-small-servers, no service udp-small-servers 활성화',
    category: '서비스',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /no ip source-route/i,
    title: 'IP 소스 라우팅 비활성화',
    description: 'IP 소스 라우팅이 비활성화되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'no ip source-route 활성화',
    category: '프로토콜',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /no ip directed-broadcast/i,
    title: 'Directed Broadcast 비활성화',
    description: 'Directed Broadcast가 비활성화되어 있지 않습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'no ip directed-broadcast 활성화',
    category: '프로토콜',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /no ip finger|no service finger/i,
    title: 'Finger 서비스 비활성화',
    description: 'Finger 서비스가 비활성화되어 있지 않습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'no ip finger 또는 no service finger 활성화',
    category: '서비스',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /no ip bootp server/i,
    title: 'BOOTP 서버 비활성화',
    description: 'BOOTP 서버가 비활성화되어 있지 않습니다.',
    severity: 'LOW' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'no ip bootp server 활성화',
    category: '서비스',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /logging buffered|logging trap/i,
    title: '로깅 미구성',
    description: '로깅이 적절하게 구성되지 않았습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.12.4.1',
    isoControl: 'A.12.4.1',
    remediation: '로깅 서버 설정, 로깅 레벨 적절히 구성',
    category: '감사',
    vendor: ['CISCO_IOS', 'HUAWEI_VRP', 'JUNIPER_JUNOS']
  },
  {
    pattern: /login|login local/i,
    title: 'VTY 접속 시-login 인증 미설정',
    description: 'VTY 라인에 login 또는 login local이 설정되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: 'VTY 라인에 login 또는 login local 설정',
    category: '접근통제',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /transport input ssh/i,
    title: 'SSH만 허용 미설정',
    description: 'VTY 라인에서 SSH만 허용하도록 설정되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: 'transport input ssh (telnet 비활성화)',
    category: '접근통제',
    vendor: ['CISCO_IOS', 'HUAWEI_VRP', 'JUNIPER_JUNOS']
  },
  {
    pattern: /crypto key generate rsa|system-view.*rsa local-key-pair/i,
    title: '암호화 키 미생성',
    description: 'RSA 키가 생성되지 않았습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.10.1.1',
    remediation: 'crypto key generate rsa (modulus 2048 이상)',
    category: '암호화',
    vendor: ['CISCO_IOS', 'HUAWEI_VRP']
  },
  {
    pattern: /ip ssh version 2/i,
    title: 'SSH 버전 2 미설정',
    description: 'SSH 버전 2가 강제 적용되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.10.1.1',
    remediation: 'ip ssh version 2 설정',
    category: '서비스',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /banner login|banner motd/i,
    title: '로그인 배너 미설정',
    description: '법적 고지 로그인 배너가 설정되어 있지 않습니다.',
    severity: 'LOW' as const,
    ismsControl: 'A.9.1.1',
    isoControl: 'A.9.1.1',
    remediation: 'banner login 또는 banner motd 설정',
    category: '정책',
    vendor: ['CISCO_IOS', 'HUAWEI_VRP', 'JUNIPER_JUNOS']
  },
  {
    pattern: /switchport mode trunk/i,
    title: '트렁크 포트 과다 설정',
    description: '불필요한 포트가 트렁크 모드로 설정되어 있습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '불필요한 트렁크 포트를 액세스 포트로 변경',
    category: '네트워크',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /spanning-tree portfast/i,
    title: 'PortFast 과다 사용',
    description: '대량의 포트에서 PortFast이 활성화되어 있습니다.',
    severity: 'LOW' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'PortFast은 연결된 포트에만 사용',
    category: '네트워크',
    vendor: ['CISCO_IOS']
  },
  {
    pattern: /no switchport trunk allowed vlan/i,
    title: '트렁크 VLAN 필터링 미설정',
    description: '트렁크 포트에서 VLAN 필터링이 구성되지 않았습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'switchport trunk allowed vlan 설정',
    category: '네트워크',
    vendor: ['CISCO_IOS']
  },
];

// 벤더별 패턴 매핑
const VENDOR_PATTERNS: Record<string, RegExp[]> = {
  'CISCO_IOS': [/cisco ios|ios version|cisco/i, /configure terminal/i],
  'HUAWEI_VRP': [/huawei|vrp version|sysname/i, /system-view/i],
  'JUNIPER_JUNOS': [/juniper|junos version/i, /configure/i],
};

export function parseNetworkConfig(content: string, osType: string): NetworkScanResult {
  const findings: NetworkVulnerability[] = [];
  
  // 벤더 감지
  let vendor = 'Unknown';
  let model = 'Unknown';
  
  if (VENDOR_PATTERNS['CISCO_IOS'].some(p => p.test(content))) {
    vendor = 'Cisco';
    const match = content.match(/IOS.*Version\s+(\d+\.\d+)/i);
    if (match) model = `IOS ${match[1]}`;
    else model = 'IOS Switch/Router';
  } else if (VENDOR_PATTERNS['HUAWEI_VRP'].some(p => p.test(content))) {
    vendor = 'Huawei';
    const match = content.match(/VRP.*Version\s+(\d+\.\d+)/i);
    if (match) model = `VRP ${match[1]}`;
    else model = 'VRP Switch/Router';
  } else if (VENDOR_PATTERNS['JUNIPER_JUNOS'].some(p => p.test(content))) {
    vendor = 'Juniper';
    const match = content.match(/Junos\s+(\d+\.\d+)/i);
    if (match) model = `Junos ${match[1]}`;
    else model = 'Junos Router';
  }

  // 체크 패턴 검사
  for (const check of NETWORK_CHECKS) {
    // 벤더 필터
    const vendorCheck = check.vendor || ['CISCO_IOS', 'HUAWEI_VRP', 'JUNIPER_JUNOS'];
    if (!vendorCheck.includes(osType)) continue;
    
    if (check.pattern.test(content)) {
      findings.push({
        id: `NET-${check.title.substring(0, 3).toUpperCase()}-${findings.length + 1}`,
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
  const availableChecks = NETWORK_CHECKS.filter(c => 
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