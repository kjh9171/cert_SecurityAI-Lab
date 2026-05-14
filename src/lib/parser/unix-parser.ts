// 전문 UNIX/Linux 보안 진단 파서
// 25+ 체크 항목, 상세 취약점 분석, ISMS-P/ISO 27001 매핑

import { VulnerabilityDetail, calculateCVSS } from '../report-generator';

interface UnixCheck {
  id: string;
  category: '인증보안' | '접근통제' | '네트워크보안' | '로깅감사' | '패치관리' | '암호화' | '서비스보안';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  description: string;
  impact: string;
  pattern: RegExp;
  remediation: {
    action: string;
    steps: string[];
    estimatedTime: string;
    references: string[];
  };
  ismsControls: string[];
  isoControls: string[];
  falsePositiveRisk: 'LOW' | 'MEDIUM' | 'HIGH';
}

// 25+ 전문 보안 체크 항목
const UNIX_CHECKS: UnixCheck[] = [
  // === 인증보안 (5항목) ===
  {
    id: 'AUTH-001',
    category: '인증보안',
    severity: 'CRITICAL',
    title: 'root 계정 원격 접속 허용',
    description: 'sshd_config에서 PermitRootLogin이 yes로 설정되어 있습니다.',
    impact: '공격자가 루트 계정으로 무차별 대입 또는 키 훔치기를 통해 서버에 접근할 수 있습니다.',
    pattern: /^\s*PermitRootLogin\s+(yes|without-password|prohibit-password)\s*$/mi,
    remediation: {
      action: 'PermitRootLogin을 no로 변경',
      steps: [
        '1. vi /etc/ssh/sshd_config 파일 열기',
        '2. PermitRootLogin no 추가 또는 기존 값 변경',
        '3. systemctl restart sshd 서비스 재시작',
        '4. 키 기반 인증 설정 확인',
      ],
      estimatedTime: '30분',
      references: ['CIS Linux Benchmark 5.2.10', 'KISA ServerSec 3.1.1'],
    },
    ismsControls: ['A.9.4.1', 'A.9.4.2'],
    isoControls: ['A.9.4.2', 'A.9.4.3'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'AUTH-002',
    category: '인증보안',
    severity: 'HIGH',
    title: '비밀번호 없는 계정 존재',
    description: '비밀번호가 설정되지 않은 계정이 시스템에 존재합니다.',
    impact: '해당 계정으로 비밀번호 없이 시스템에 접근할 수 있습니다.',
    pattern: /^[^:]+::/m,
    remediation: {
      action: '모든 계정에 비밀번호 설정',
      steps: [
        '1. passwd [username]으로 비밀번호 설정',
        '2. 비밀번호 복잡도 정책 적용',
        '3. 로그인 가능한 계정 목록 정기 검토',
      ],
      estimatedTime: '1시간',
      references: ['CIS Linux Benchmark 5.3.1', 'KISA ServerSec 3.2.1'],
    },
    ismsControls: ['A.9.2.1', 'A.9.4.1'],
    isoControls: ['A.9.4.3', 'A.9.4.2'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'AUTH-003',
    category: '인증보안',
    severity: 'HIGH',
    title: '비밀번호 없는 sudo 권한',
    description: 'sudoers 파일에 NOPASSWD 옵션이 설정되어 있습니다.',
    impact: '비밀번호 없이 root 권한을 획득할 수 있어 권한 상승 공격에 취약합니다.',
    pattern: /^\s*\S+\s+ALL=\(ALL\)\s+NOPASSWD\s*:/m,
    remediation: {
      action: 'NOPASSWD 옵션 제거',
      steps: [
        '1. visudo 명령으로 sudoers 파일 편집',
        '2. NOPASSWD가 포함된 줄 제거 또는 수정',
        '3.Defaults !requiretty 옵션 확인',
      ],
      estimatedTime: '20분',
      references: ['CIS Linux Benchmark 5.4.1', 'KISA ServerSec 3.2.2'],
    },
    ismsControls: ['A.9.2.2', 'A.9.4.2'],
    isoControls: ['A.9.4.2', 'A.9.4.3'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'AUTH-004',
    category: '인증보안',
    severity: 'HIGH',
    title: '취약한 PAM 암호화 모듈',
    description: 'PAM 구성에서 md5 또는 des 암호화를 사용하고 있습니다.',
    impact: '암호가 쉽게 해독되어Credential Stuffing 공격에 취약합니다.',
    pattern: /password\s+(required|optional)\s+pam_unix\.so.*md5|encrypt\s*=\s*md5|encrypt\s*=\s*des/mi,
    remediation: {
      action: 'SHA-512 암호화 사용',
      steps: [
        '1. /etc/login.defs에서 ENCRYPT_METHOD SHA512 설정',
        '2. PAM 설정에서 sha512 옵션 추가',
        '3. 기존 사용자 비밀번호 재설정',
      ],
      estimatedTime: '1시간',
      references: ['CIS Linux Benchmark 5.3.2', 'KISA ServerSec 3.2.3'],
    },
    ismsControls: ['A.10.1.1', 'A.9.2.1'],
    isoControls: ['A.10.1.1', 'A.9.4.3'],
    falsePositiveRisk: 'MEDIUM',
  },
  {
    id: 'AUTH-005',
    category: '인증보안',
    severity: 'MEDIUM',
    title: 'SSH 버전 1 활성화',
    description: 'SSH 프로토콜 버전 1이 활성화되어 있습니다.',
    impact: 'SSHv1은 CVE-1999-0524 등 심각한 취약점이 있어 중간자 공격에 취약합니다.',
    pattern: /^\s*Protocol\s+1\s*$/mi,
    remediation: {
      action: 'SSH 프로토콜 버전 2만 허용',
      steps: [
        '1. /etc/ssh/sshd_config에서 Protocol 2 설정',
        '2. sshd 서비스 재시작',
        '3. SSH 클라이언트 호환성 확인',
      ],
      estimatedTime: '15분',
      references: ['CIS Linux Benchmark 5.2.2', 'KISA ServerSec 3.1.2'],
    },
    ismsControls: ['A.10.1.1', 'A.9.4.1'],
    isoControls: ['A.10.1.1', 'A.13.1.1'],
    falsePositiveRisk: 'LOW',
  },

  // === 접근통제 (5항목) ===
  {
    id: 'AC-001',
    category: '접근통제',
    severity: 'HIGH',
    title: '_world 쓰기 권한 디렉토리',
    description: '모든 사용자에게 쓰기 권한이 허용된 디렉토리가 존재합니다.',
    impact: '모든 사용자가 해당 디렉토리에 악성 파일을 생성할 수 있습니다.',
    pattern: /^(d|rwx|w+)\s+\w+\s+\w+\s+\w+\s+\d+\s+\w+\s+[\d:]\d+\s+(\/tmp|\/var\/tmp|\/home)\s*$/m,
    remediation: {
      action: ' sticky bit 설정 또는 권한 축소',
      steps: [
        '1. chmod +t [directory]로 sticky bit 설정',
        '2. chmod 1777 [directory]로 제한',
        '3. 정기적인 디렉토리 감사',
      ],
      estimatedTime: '20분',
      references: ['CIS Linux Benchmark 6.1.1', 'KISA ServerSec 4.1.1'],
    },
    ismsControls: ['A.9.4.1', 'A.9.4.2'],
    isoControls: ['A.9.4.2', 'A.9.4.3'],
    falsePositiveRisk: 'MEDIUM',
  },
  {
    id: 'AC-002',
    category: '접근통제',
    severity: 'MEDIUM',
    title: 'SUID/SGID 과다 할당',
    description: '불필요하게 많은 SUID/SGID 파일이 존재합니다.',
    impact: '특권 상승 및 권한 남용 위험이 있습니다.',
    pattern: /^-[r-][w-][sS][-r-][w-][sS][-r-][w-][tT]\s+/m,
    remediation: {
      action: '불필요한 SUID/SGID 제거',
      steps: [
        '1. find / -perm /6000 -type f >/list.txt',
        '2. 필요한 파일만 제외하고 제거: chmod -s [filename]',
        '3. 정기적인 검토 프로세스 수립',
      ],
      estimatedTime: '2시간',
      references: ['CIS Linux Benchmark 6.1.2', 'KISA ServerSec 4.1.2'],
    },
    ismsControls: ['A.9.4.1', 'A.9.2.2'],
    isoControls: ['A.9.4.2', 'A.9.4.3'],
    falsePositiveRisk: 'MEDIUM',
  },
  {
    id: 'AC-003',
    category: '접근통제',
    severity: 'CRITICAL',
    title: '/etc/passwd 파일 권한 취약',
    description: '/etc/passwd 파일이 모든 사용자에게 읽기 가능합니다.',
    impact: '사용자 계정 정보를 탈취당할 수 있습니다.',
    pattern: /^-r--r--r--\s+1\s+root\s+root\s+\d+\s+\w+\s+[\d:]\d+\s+\/etc\/passwd\s*$/m,
    remediation: {
      action: '권한을 644로 변경',
      steps: [
        '1. chmod 644 /etc/passwd',
        '2. chown root:root /etc/passwd',
        '3. 정기적인 권한 감사',
      ],
      estimatedTime: '10분',
      references: ['CIS Linux Benchmark 6.1.3', 'KISA ServerSec 4.1.3'],
    },
    ismsControls: ['A.9.4.1', 'A.10.1.1'],
    isoControls: ['A.9.4.2', 'A.10.1.1'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'AC-004',
    category: '접근통제',
    severity: 'HIGH',
    title: '/etc/shadow 파일 권한 취약',
    description: '/etc/shadow 파일이 잘못된 권한으로 설정되어 있습니다.',
    impact: '비밀번호 해시를 탈취당할 수 있습니다.',
    pattern: /^-rw-r--r--\s+1\s+root\s+root\s+\d+\s+\w+\s+[\d:]\d+\s+\/etc\/shadow\s*$/m,
    remediation: {
      action: '권한을 000 또는 400으로 변경',
      steps: [
        '1. chmod 000 /etc/shadow (접근 불가)',
        '2. 또는 chmod 400 /etc/shadow (root만)',
        '3. chmod root:root /etc/shadow',
      ],
      estimatedTime: '10분',
      references: ['CIS Linux Benchmark 6.1.4', 'KISA ServerSec 4.1.4'],
    },
    ismsControls: ['A.9.4.1', 'A.10.1.1'],
    isoControls: ['A.9.4.2', 'A.10.1.1'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'AC-005',
    category: '접근통제',
    severity: 'MEDIUM',
    title: '사용자 .ssh 디렉토리 권한',
    description: '사용자 home 디렉토리의 .ssh 디렉토리 권한이 느슨합니다.',
    impact: 'SSH 키를 탈취당할 수 있습니다.',
    pattern: /drwx[-rwx][-rwx][-rwx]\s+\d+\s+\d+\s+\d+\s+.*\/.ssh\s*$/m,
    remediation: {
      action: '권한을 700으로 변경',
      steps: [
        '1. chmod 700 ~/.ssh',
        '2. chmod 600 ~/.ssh/authorized_keys',
        '3. chmod 644 ~/.ssh/known_hosts',
      ],
      estimatedTime: '15분',
      references: ['CIS Linux Benchmark 5.2.6', 'KISA ServerSec 4.1.5'],
    },
    ismsControls: ['A.9.4.1', 'A.9.4.2'],
    isoControls: ['A.9.4.2', 'A.9.4.3'],
    falsePositiveRisk: 'LOW',
  },

  // === 네트워크보안 (5항목) ===
  {
    id: 'NET-001',
    category: '네트워크보안',
    severity: 'CRITICAL',
    title: 'iptables 비활성화 상태',
    description: '시스템 방화벽(iptables)이 비활성화되어 있습니다.',
    impact: '네트워크 기반 공격에 대한 방어가 없습니다.',
    pattern: /iptables\s+-L|firewall-cmd\s+--state.*inactive|ufw\s+status.*inactive/i,
    remediation: {
      action: '방화벽 활성화',
      steps: [
        '1. systemctl enable iptables 또는 ufw',
        '2. 기본 정책 설정 (DROP)',
        '3. 필요한 포트만 허용',
      ],
      estimatedTime: '1시간',
      references: ['CIS Linux Benchmark 7.1.1', 'KISA ServerSec 5.1.1'],
    },
    ismsControls: ['A.9.4.1', 'A.13.1.1'],
    isoControls: ['A.13.1.1', 'A.9.4.2'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'NET-002',
    category: '네트워크보안',
    severity: 'HIGH',
    title: '불필요한 포트 활성화',
    description: '사용하지 않는 서비스 포트가 Listen 상태입니다.',
    impact: '불필요한 서비스가 공격 표면이 됩니다.',
    pattern: /LISTEN.*:(\d+)\s+/m,
    remediation: {
      action: '불필요한 서비스 비활성화',
      steps: [
        '1. netstat -tulpn으로 열려 있는 포트 확인',
        '2. systemctl stop [service] 및 disable',
        '3. 필요 서비스만 허용',
      ],
      estimatedTime: '30분',
      references: ['CIS Linux Benchmark 7.2.1', 'KISA ServerSec 5.1.2'],
    },
    ismsControls: ['A.9.4.1', 'A.13.1.1'],
    isoControls: ['A.13.1.1', 'A.9.4.2'],
    falsePositiveRisk: 'MEDIUM',
  },
  {
    id: 'NET-003',
    category: '네트워크보안',
    severity: 'HIGH',
    title: 'IPv6 비활성화',
    description: 'IPv6가 활성화되어 있지만 IPv4만 사용 중입니다.',
    impact: 'IPv6 관련 보안 위협에 노출됩니다.',
    pattern: /net\.ipv6\.conf\.all\.disable_ipv6\s*=\s*1|net\.ipv6\.conf\.default\.disable_ipv6\s*=\s*1/i,
    remediation: {
      action: 'IPv6 보안 강화',
      steps: [
        '1. IPv6 사용 시 방화벽 규칙 적용',
        '2. sysctl 설정으로 IPv6 보안 강화',
        '3. 사용하지 않으면 비활성화 고려',
      ],
      estimatedTime: '20분',
      references: ['CIS Linux Benchmark 7.3.1', 'KISA ServerSec 5.1.3'],
    },
    ismsControls: ['A.13.1.1', 'A.9.4.1'],
    isoControls: ['A.13.1.1', 'A.9.4.2'],
    falsePositiveRisk: 'MEDIUM',
  },
  {
    id: 'NET-004',
    category: '네트워크보안',
    severity: 'MEDIUM',
    title: 'IP 포워딩 활성화',
    description: 'IP 포워딩이 활성화되어 있습니다.',
    impact: '서버가 중간자 공격에 악용될 수 있습니다.',
    pattern: /net\.ipv4\.ip_forward\s*=\s*1/i,
    remediation: {
      action: 'IP 포워딩 비활성화',
      steps: [
        '1. sysctl -w net.ipv4.ip_forward=0',
        '2. /etc/sysctl.conf에 영구 설정',
        '3. 필요한 경우에만 일시적 활성화',
      ],
      estimatedTime: '10분',
      references: ['CIS Linux Benchmark 7.4.1', 'KISA ServerSec 5.1.4'],
    },
    ismsControls: ['A.13.1.1', 'A.9.4.1'],
    isoControls: ['A.13.1.1', 'A.9.4.2'],
    falsePositiveRisk: 'MEDIUM',
  },
  {
    id: 'NET-005',
    category: '네트워크보안',
    severity: 'MEDIUM',
    title: 'ICMP_redirect 허용',
    description: 'ICMP 리다이렉트가 허용되어 있습니다.',
    impact: 'Man-in-the-Middle 공격에 취약합니다.',
    pattern: /net\.ipv4\.conf\.all\.accept_redirects\s*=\s*1|net\.ipv4\.conf\.default\.accept_redirects\s*=\s*1/i,
    remediation: {
      action: 'ICMP 리다이렉트 비활성화',
      steps: [
        '1. sysctl -w net.ipv4.conf.all.accept_redirects=0',
        '2. sysctl -w net.ipv4.conf.default.accept_redirects=0',
        '3. /etc/sysctl.conf에 영구 설정',
      ],
      estimatedTime: '10분',
      references: ['CIS Linux Benchmark 7.4.2', 'KISA ServerSec 5.1.5'],
    },
    ismsControls: ['A.13.1.1', 'A.9.4.1'],
    isoControls: ['A.13.1.1', 'A.9.4.2'],
    falsePositiveRisk: 'LOW',
  },

  // === 로깅감사 (4항목) ===
  {
    id: 'LOG-001',
    category: '로깅감사',
    severity: 'HIGH',
    title: '시스템 로깅 미설정',
    description: 'rsyslog 또는 syslog-ng가 구성되지 않았습니다.',
    impact: '보안 이벤트를 추적할 수 없어 사고 대응이 어렵습니다.',
    pattern: /rsyslog|syslog-ng|systemd.*journald/i,
    remediation: {
      action: '로깅 시스템 활성화',
      steps: [
        '1. systemctl enable rsyslog',
        '2. /etc/rsyslog.conf 설정 확인',
        '3. 원격 로깅 서버 구성 권장',
      ],
      estimatedTime: '30분',
      references: ['CIS Linux Benchmark 8.1.1', 'KISA ServerSec 6.1.1'],
    },
    ismsControls: ['A.12.4.1', 'A.12.4.2'],
    isoControls: ['A.12.4.1', 'A.12.4.2'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'LOG-002',
    category: '로깅감사',
    severity: 'HIGH',
    title: '감사 규칙 미설정',
    description: 'auditd 서비스가 없거나 감사 규칙이 구성되지 않았습니다.',
    impact: '파일 접근, 명령 실행 등 핵심 이벤트를 감시할 수 없습니다.',
    pattern: /auditd|audit\.rules|augenrules/i,
    remediation: {
      action: 'auditd 설치 및 규칙 구성',
      steps: [
        '1. yum install audit 또는 apt install auditd',
        '2. /etc/audit/audit.rules에 규칙 추가',
        '3. systemctl enable auditd',
      ],
      estimatedTime: '1시간',
      references: ['CIS Linux Benchmark 8.1.2', 'KISA ServerSec 6.1.2'],
    },
    ismsControls: ['A.12.4.1', 'A.12.4.2'],
    isoControls: ['A.12.4.1', 'A.12.4.2'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'LOG-003',
    category: '로깅감사',
    severity: 'MEDIUM',
    title: '로그 파일 권한 취약',
    description: '로그 파일이 world-readable이거나 쓰기 가능합니다.',
    impact: '로그 조작 또는 민감정보 유출 위험이 있습니다.',
    pattern: /^-rw-rw-rw-|^-rw--rw-r--/m,
    remediation: {
      action: '로그 파일 권한 강화',
      steps: [
        '1. chmod 640 /var/log/*',
        '2. chown root:root /var/log/*',
        '3. 로그 로테이션 설정 확인',
      ],
      estimatedTime: '20분',
      references: ['CIS Linux Benchmark 8.2.1', 'KISA ServerSec 6.1.3'],
    },
    ismsControls: ['A.12.4.2', 'A.10.1.1'],
    isoControls: ['A.12.4.2', 'A.10.1.1'],
    falsePositiveRisk: 'MEDIUM',
  },
  {
    id: 'LOG-004',
    category: '로깅감사',
    severity: 'MEDIUM',
    title: '로그 보관 기간 미설정',
    description: '로그 파일 보관 기간이 설정되지 않았습니다.',
    impact: '장기적인 추세 분석 및 포렌식 분석이 어렵습니다.',
    pattern: /maxage|rotate|compress|missingok/i,
    remediation: {
      action: '로그 로테이션 정책 설정',
      steps: [
        '1. /etc/logrotate.conf 설정',
        '2. 보관 기간: 90일 이상',
        '3. 압축 및 아카이브 정책',
      ],
      estimatedTime: '30분',
      references: ['CIS Linux Benchmark 8.2.2', 'KISA ServerSec 6.1.4'],
    },
    ismsControls: ['A.12.4.1', 'A.12.4.2'],
    isoControls: ['A.12.4.1', 'A.12.4.2'],
    falsePositiveRisk: 'MEDIUM',
  },

  // === 패치관리 (3항목) ===
  {
    id: 'PATCH-001',
    category: '패치관리',
    severity: 'CRITICAL',
    title: '자동 업데이트 비활성화',
    description: '자동 보안 업데이트가 구성되지 않았습니다.',
    impact: '알려진 취약점에 대한 패치가 적용되지 않습니다.',
    pattern: / unattended-upgrades|automatic-update|enabled\s*=\s*0|auto-update\s*disabled/i,
    remediation: {
      action: '자동 업데이트 활성화',
      steps: [
        '1. yum-cron 또는 dnf-automatic 설정',
        '2. 보안 업데이트만 자동 적용',
        '3. 업데이트 알림 설정',
      ],
      estimatedTime: '20분',
      references: ['CIS Linux Benchmark 9.1.1', 'KISA ServerSec 7.1.1'],
    },
    ismsControls: ['A.12.6.1', 'A.8.8.1'],
    isoControls: ['A.8.8.1', 'A.12.6.1'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'PATCH-002',
    category: '패치관리',
    severity: 'HIGH',
    title: '구버전 커널 사용',
    description: '시스템이 구버전 커널을 사용하고 있습니다.',
    impact: '커널 취약점에 노출됩니다.',
    pattern: /kernel\s+(2\.|3\.|4\.[0-9])/i,
    remediation: {
      action: '최신 커널로 업데이트',
      steps: [
        '1. yum update kernel 또는 apt upgrade linux-image',
        '2. reboot 후 새 커널 적용',
        '3. 구버전 커널 제거',
      ],
      estimatedTime: '1시간',
      references: ['CIS Linux Benchmark 9.2.1', 'KISA ServerSec 7.1.2'],
    },
    ismsControls: ['A.12.6.1', 'A.8.8.1'],
    isoControls: ['A.8.8.1', 'A.12.6.1'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'PATCH-003',
    category: '패치관리',
    severity: 'HIGH',
    title: '취약한 OpenSSL 버전',
    description: '취약한 OpenSSL 버전이 설치되어 있습니다.',
    impact: 'Heartbleed, POODLE 등 심각한 취약점에 취약합니다.',
    pattern: /openssl\s+(1\.0\.[0-1]|1\.1\.0[a-z])/i,
    remediation: {
      action: 'OpenSSL 업데이트',
      steps: [
        '1. yum update openssl 또는 apt upgrade openssl',
        '2. 서비스 재시작',
        '3. 버전 확인: openssl version',
      ],
      estimatedTime: '30분',
      references: ['CIS Linux Benchmark 9.3.1', 'KISA ServerSec 7.1.3'],
    },
    ismsControls: ['A.12.6.1', 'A.10.1.1'],
    isoControls: ['A.8.8.1', 'A.10.1.1'],
    falsePositiveRisk: 'LOW',
  },

  // === 암호화 (3항목) ===
  {
    id: 'CRYPTO-001',
    category: '암호화',
    severity: 'HIGH',
    title: '취약한 SSL/TLS 버전',
    description: 'SSLv3 또는 TLS 1.0/1.1이 활성화되어 있습니다.',
    impact: 'POODLE, BEAST 등 암호화 공격에 취약합니다.',
    pattern: /SSLProtocol\s+all|SSLProtocol\s+\+SSLv3|TLSv1\s*\+TLSv1\.0/i,
    remediation: {
      action: 'TLS 1.2 이상만 허용',
      steps: [
        '1. /etc/httpd/conf.d/ssl.conf 편집',
        '2. SSLProtocol -All +TLSv1.2 +TLSv1.3 설정',
        '3. Apache/Nginx 재시작',
      ],
      estimatedTime: '30분',
      references: ['CIS Linux Benchmark 10.1.1', 'KISA ServerSec 8.1.1'],
    },
    ismsControls: ['A.10.1.1', 'A.13.1.1'],
    isoControls: ['A.10.1.1', 'A.13.1.1'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'CRYPTO-002',
    category: '암호화',
    severity: 'MEDIUM',
    title: '취약한 암호スイート',
    description: '취약한 암호スイート(예: RC4, 3DES)가 활성화되어 있습니다.',
    impact: '암호화된 통신이 해독될 수 있습니다.',
    pattern: /SSLCipherSuite\s+.*(RC4|3DES|EXP|NULL)/i,
    remediation: {
      action: '안전한 암호スイート만 허용',
      steps: [
        '1. SSLCipherSuite HIGH:!aNULL:!MD5 설정',
        '2. SSLHonorCipherOrder on 설정',
        '3. 테스트: openssl s_client -cipher',
      ],
      estimatedTime: '20분',
      references: ['CIS Linux Benchmark 10.1.2', 'KISA ServerSec 8.1.2'],
    },
    ismsControls: ['A.10.1.1', 'A.13.1.1'],
    isoControls: ['A.10.1.1', 'A.13.1.1'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'CRYPTO-003',
    category: '암호화',
    severity: 'MEDIUM',
    title: '랜덤 엔트로피 부족',
    description: '시스템 랜덤 엔트로피가 부족할 수 있습니다.',
    impact: '예측 가능한 난수로 암호 키 생성 시 ضعف해집니다.',
    pattern: /random.*entropy|entropy.*avail/i,
    remediation: {
      action: '엔트로피 소스 확보',
      steps: [
        '1. haveged 또는 rng-tools 설치',
        '2. systemctl enable haveged',
        '3. cat /proc/sys/kernel/random/entropy_avail 확인',
      ],
      estimatedTime: '20분',
      references: ['CIS Linux Benchmark 10.2.1', 'KISA ServerSec 8.2.1'],
    },
    ismsControls: ['A.10.1.1'],
    isoControls: ['A.10.1.1'],
    falsePositiveRisk: 'MEDIUM',
  },

  // === 서비스보안 (4항목) ===
  {
    id: 'SVC-001',
    category: '서비스보안',
    severity: 'HIGH',
    title: '불필요한 서비스 활성화',
    description: '사용하지 않는 서비스가 실행 중입니다.',
    impact: '불필요한 공격 표면이 생성됩니다.',
    pattern: /^active\s+\(running\).*\s+(telnet|ftp|rsh|rlogin|xinetd|tftp)/m,
    remediation: {
      action: '불필요한 서비스 제거/비활성화',
      steps: [
        '1. systemctl stop [service]',
        '2. systemctl disable [service]',
        '3. yum remove [package] 또는 apt remove [package]',
      ],
      estimatedTime: '30분',
      references: ['CIS Linux Benchmark 11.1.1', 'KISA ServerSec 9.1.1'],
    },
    ismsControls: ['A.9.4.1', 'A.13.1.1'],
    isoControls: ['A.9.4.2', 'A.13.1.1'],
    falsePositiveRisk: 'MEDIUM',
  },
  {
    id: 'SVC-002',
    category: '서비스보안',
    severity: 'HIGH',
    title: 'xinetd 기반 서비스 활성화',
    description: 'xinetd 또는 inetd 서비스가 활성화되어 있습니다.',
    impact: '구식 서비스로 보안 취약점이 많습니다.',
    pattern: /xinetd|inetd.*active|running.*inetd/i,
    remediation: {
      action: 'xinetd 비활성화',
      steps: [
        '1. systemctl stop xinetd',
        '2. systemctl disable xinetd',
        '3. chkconfig --del xinetd',
      ],
      estimatedTime: '15분',
      references: ['CIS Linux Benchmark 11.1.2', 'KISA ServerSec 9.1.2'],
    },
    ismsControls: ['A.9.4.1', 'A.13.1.1'],
    isoControls: ['A.9.4.2', 'A.13.1.1'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'SVC-003',
    category: '서비스보안',
    severity: 'MEDIUM',
    title: 'cron/at 서비스 미제한',
    description: 'cron/at 서비스 접근 제어가 없습니다.',
    impact: '비인가 사용자가 작업을 예약할 수 있습니다.',
    pattern: /cron\.allow|at\.allow/i,
    remediation: {
      action: 'cron/at 접근 제어 설정',
      steps: [
        '1. /etc/cron.deny, /etc/at.deny 생성',
        '2. /etc/cron.allow, /etc/at.allow에 허용 사용자 추가',
        '3. chmod 600 /etc/cron*',
      ],
      estimatedTime: '20분',
      references: ['CIS Linux Benchmark 11.2.1', 'KISA ServerSec 9.2.1'],
    },
    ismsControls: ['A.9.2.2', 'A.9.4.1'],
    isoControls: ['A.9.4.2', 'A.9.4.3'],
    falsePositiveRisk: 'LOW',
  },
  {
    id: 'SVC-004',
    category: '서비스보안',
    severity: 'MEDIUM',
    title: 'NFS 서비스 활성화',
    description: 'NFS 서비스가 활성화되어 있습니다.',
    impact: '파일 공유 관련 취약점 노출, 데이터 유출 위험.',
    pattern: /nfs.*running|nfsd.*active|rpcinfo.*nfs/i,
    remediation: {
      action: 'NFS 비활성화 또는 보안 강화',
      steps: [
        '1. systemctl stop nfs-server',
        '2. systemctl disable nfs-server',
        '3. 필요한 경우 secure NFS (kerberos) 사용',
      ],
      estimatedTime: '20분',
      references: ['CIS Linux Benchmark 11.3.1', 'KISA ServerSec 9.3.1'],
    },
    ismsControls: ['A.9.4.1', 'A.13.1.1'],
    isoControls: ['A.9.4.2', 'A.13.1.1'],
    falsePositiveRisk: 'MEDIUM',
  },
];

interface UnixScanResult {
  totalChecks: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  complianceScore: number;
  findings: VulnerabilityDetail[];
  osVersion: string;
  scannedItems: string[];
}

export function parseUnixResults(content: string, osType: string): UnixScanResult {
  const findings: VulnerabilityDetail[] = [];
  const lines = content.split('\n');
  
  // OS 버전 감지
  let osVersion = 'Linux (Unknown)';
  const rhelMatch = content.match(/Red Hat Enterprise Linux.*release\s+(\d+)/i);
  const ubuntuMatch = content.match(/Ubuntu\s+(\d+\.\d+)/i);
  const centosMatch = content.match(/CentOS\s+Linux\s+release\s+(\d+)/i);
  
  if (rhelMatch) osVersion = `RHEL ${rhelMatch[1]}`;
  else if (ubuntuMatch) osVersion = `Ubuntu ${ubuntuMatch[1]}`;
  else if (centosMatch) osVersion = `CentOS ${centosMatch[1]}`;
  else if (content.includes('AIX')) osVersion = 'AIX';
  else if (content.includes('HP-UX')) osVersion = 'HP-UX';
  else if (content.includes('Solaris')) osVersion = 'Solaris';
  
  const scannedItems: string[] = [];
  
  // 각 체크 항목 검증
  for (const check of UNIX_CHECKS) {
    let matchedLine: string | null = null;
    let matchedLineNumber = 0;
    
    for (let i = 0; i < lines.length; i++) {
      if (check.pattern.test(lines[i])) {
        matchedLine = lines[i].trim();
        matchedLineNumber = i + 1;
        break;
      }
    }
    
    if (matchedLine) {
      scannedItems.push(check.title);
      
      findings.push({
        id: check.id,
        category: check.category,
        subCategory: check.category,
        severity: check.severity,
        title: check.title,
        description: check.description,
        impact: check.impact,
        evidence: matchedLine.substring(0, 100),
        affectedComponent: 'Linux System',
        remediation: {
          priority: check.severity === 'CRITICAL' ? 'P1' : check.severity === 'HIGH' ? 'P2' : check.severity === 'MEDIUM' ? 'P3' : 'P4',
          action: check.remediation.action,
          steps: check.remediation.steps,
          estimatedTime: check.remediation.estimatedTime,
          references: check.remediation.references,
        },
        complianceMapping: {
          ismsP: check.ismsControls,
          iso27001: check.isoControls,
        },
        cvssScore: calculateCVSS(check.severity, check.impact, 'medium'),
        falsePositiveRisk: check.falsePositiveRisk,
      });
    }
  }
  
  // 취약점 수 계산
  const criticalCount = findings.filter(f => f.severity === 'CRITICAL').length;
  const highCount = findings.filter(f => f.severity === 'HIGH').length;
  const mediumCount = findings.filter(f => f.severity === 'MEDIUM').length;
  const lowCount = findings.filter(f => f.severity === 'LOW').length;
  
  // 준수율 계산
  const maxPoints = UNIX_CHECKS.length * 10;
  const currentPoints = (criticalCount * 10) + (highCount * 7) + (mediumCount * 4) + (lowCount * 2);
  const complianceScore = Math.max(0, Math.round(100 - (currentPoints / maxPoints) * 100));
  
  return {
    totalChecks: UNIX_CHECKS.length,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    complianceScore,
    findings,
    osVersion,
    scannedItems,
  };
}