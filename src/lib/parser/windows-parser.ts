// Windows Server/PC 보안 진단 파서
// Windows Server 2016/2019/2022, Windows 10/11 지원

export interface WindowsVulnerability {
  id: string;
  title: string;
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  ismsControl: string;
  isoControl: string;
  remediation: string;
  category: string;
}

export interface WindowsScanResult {
  osVersion: string;
  totalChecks: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  complianceScore: number;
  findings: WindowsVulnerability[];
  patched: string[];
  notPatched: string[];
}

// KISA Windows 보안 점검 기준
const WINDOWS_CHECKS = [
  {
    pattern: /비밀번호 정책|password policy|password complexity/i,
    title: '비밀번호 복잡성 미준수',
    description: '비밀번호 복잡성 정책이 권고 수준(영문+숫자+특수문자 8자 이상)보다 낮게 설정되어 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.2.1',
    isoControl: 'A.9.4.3',
    remediation: '로컬 보안 정책 > 계정 정책 > 비밀번호 정책에서 복잡성 요구 사항 활성화',
    category: '접근통제'
  },
  {
    pattern: /계정 잠금|account lockout|lockout threshold/i,
    title: '계정 잠금 정책 미설정',
    description: '계정 잠금 임계값이 설정되지 않았거나 너무 높아 무차별 대입 공격에 취약합니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.2.1',
    isoControl: 'A.9.4.2',
    remediation: '잠금 임계값을 5회 이하로 설정',
    category: '접근통제'
  },
  {
    pattern: /Administrators|admin group|관리자 그룹/i,
    title: '관리자 그룹 과다 권한',
    description: 'Administrators 그룹에 불필요한 사용자가 포함되어 있습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.2.2',
    isoControl: 'A.9.4.3',
    remediation: '필요하지 않은 계정을 관리자 그룹에서 제거',
    category: '접근통제'
  },
  {
    pattern: /게스트 계정|guest account|disabled/i,
    title: '게스트 계정 활성화',
    description: '게스트 계정이 활성화되어 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.2.1',
    isoControl: 'A.9.4.3',
    remediation: '게스트 계정 비활성화',
    category: '접근통제'
  },
  {
    pattern: /방화벽|firewall|Windows Firewall/i,
    title: 'Windows 방화벽 비활성화',
    description: 'Windows 방화벽이 비활성화되어 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '모든 네트워크 프로필에서 방화벽 활성화',
    category: '네트워크보안'
  },
  {
    pattern: /자동 업데이트|automatic update|Windows Update/i,
    title: '자동 업데이트 미설정',
    description: 'Windows 자동 업데이트가 구성되지 않았습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.12.6.1',
    isoControl: 'A.8.8.1',
    remediation: '자동 업데이트 활성화 및 정기적인 패치 적용',
    category: '시스템보안'
  },
  {
    pattern: /안티바이러스|antivirus|백신|security center/i,
    title: '안티바이러스 미설치 또는 비활성화',
    description: '바이러스 백신이 설치되어 있지 않거나 비활성화되어 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.12.2.1',
    isoControl: 'A.8.8.1',
    remediation: '공인된 안티바이러스 솔루션 설치 및 실시간 보호 활성화',
    category: '시스템보안'
  },
  {
    pattern: /원격 데스크톱|RDP|remote desktop/i,
    title: '원격 데스크톱 활성화',
    description: '원격 데스크톱이 활성화되어 있습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: '필요하지 않은 경우 RDP 비활성화, 필요한 경우 NLA 적용',
    category: '네트워크보안'
  },
  {
    pattern: /UAC|User Account Control|사용자 계정 제어/i,
    title: 'UAC 비활성화',
    description: '사용자 계정 제어가 비활성화되어 있습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: 'UAC 활성화 (모든 프로필에 대해)',
    category: '시스템보안'
  },
  {
    pattern: /BitLocker|암호화|encryption/i,
    title: '디스크 암호화 미설정',
    description: 'BitLocker 드라이브 암호화가 활성화되어 있지 않습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.10.1.1',
    isoControl: 'A.8.10.1',
    remediation: 'BitLocker 활성화하여 데이터 유출 방지',
    category: '데이터보호'
  },
  {
    pattern: /powershell.*execution.*policy/i,
    title: 'PowerShell 실행 정책 제한',
    description: 'PowerShell 실행 정책이 제한되어 있지 않습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.12.4.1',
    isoControl: 'A.8.8.1',
    remediation: '실행 정책을 RemoteSigned로 설정',
    category: '시스템보안'
  },
  {
    pattern: /smb.*v1|SMB1|file and printer sharing/i,
    title: 'SMBv1 프로토콜 활성화',
    description: '취약한 SMBv1 프로토콜이 활성화되어 있습니다.',
    severity: 'CRITICAL' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: 'SMBv1 비활성화 (Windows 10 1709 이상은 기본 비활성화)',
    category: '네트워크보안'
  },
  {
    pattern: /netbios|NetBIOS|WINS/i,
    title: 'NetBIOS over TCP/IP 활성화',
    description: 'NetBIOS가 활성화되어 있어 정보 유출 위험이 있습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.13.1.1',
    remediation: '네트워크 어댑터에서 NetBIOS over TCP/IP 비활성화',
    category: '네트워크보안'
  },
  {
    pattern: /RDP.*NLA|Network Level Authentication/i,
    title: 'RDP NLA 미적용',
    description: 'RDP에 네트워크 수준 인증(NLA)이 적용되어 있지 않습니다.',
    severity: 'HIGH' as const,
    ismsControl: 'A.9.4.1',
    isoControl: 'A.9.4.2',
    remediation: 'RDP 속성에서 NLA 활성화',
    category: '네트워크보안'
  },
  {
    pattern: /audit|감사|logging/i,
    title: '보안 감사 정책 미설정',
    description: '보안 감사 정책이 충분히 구성되지 않았습니다.',
    severity: 'MEDIUM' as const,
    ismsControl: 'A.12.4.1',
    isoControl: 'A.12.4.1',
    remediation: '로그온/로그오프, 개체 액세스, 정책 변경 감사 활성화',
    category: '감사'
  },
];

export function parseWindowsResults(content: string, osType: string): WindowsScanResult {
  const findings: WindowsVulnerability[] = [];
  const lines = content.split('\n');
  
  // 각 체크 패턴 검사
  for (const check of WINDOWS_CHECKS) {
    for (const line of lines) {
      if (check.pattern.test(line)) {
        findings.push({
          id: `WIN-${check.title.substring(0, 3).toUpperCase()}-${findings.length + 1}`,
          title: check.title,
          description: check.description,
          severity: check.severity,
          ismsControl: check.ismsControl,
          isoControl: check.isoControl,
          remediation: check.remediation,
          category: check.category,
        });
        break;
      }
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

  // 준수율 계산 (100 - (가중치 적용 취약점 수 / 최대 취약점 수) * 100)
  const maxPoints = WINDOWS_CHECKS.length * 10;
  const currentPoints = (criticalCount * 10) + (highCount * 7) + (mediumCount * 4) + (lowCount * 2);
  const complianceScore = Math.max(0, Math.round(100 - (currentPoints / maxPoints) * 100));

  // OS 버전 결정
  const osVersionMap: Record<string, string> = {
    'WINDOWS_SERVER_2016': 'Windows Server 2016',
    'WINDOWS_SERVER_2019': 'Windows Server 2019',
    'WINDOWS_SERVER_2022': 'Windows Server 2022',
    'WINDOWS_10': 'Windows 10',
    'WINDOWS_11': 'Windows 11',
  };

  return {
    osVersion: osVersionMap[osType] || 'Windows',
    totalChecks: WINDOWS_CHECKS.length,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    complianceScore,
    findings: uniqueFindings,
    patched: [],
    notPatched: [],
  };
}