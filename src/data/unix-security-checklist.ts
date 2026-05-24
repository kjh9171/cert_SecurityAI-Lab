export type Importance = '상' | '중' | '하';
export type CheckResult = 'PASS' | 'FAIL' | 'NA' | null;

export interface SecurityCheckItem {
  id: string;
  order: string;        // e.g. "1.1"
  category: string;     // e.g. "계정 및 패스워드 관리"
  categoryOrder: number;
  checkItem: string;
  importance: Importance;
  score: number;
  checkStandard: string;
  checkMethod?: string;
  result?: CheckResult;
}

export interface SecurityCheckCategory {
  name: string;
  order: number;
  items: SecurityCheckItem[];
}

const ITEMS: SecurityCheckItem[] = [
  // ===== 1. 계정 및 패스워드 관리 =====
  {
    id: 'U-01', order: '1.1', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: '로그인 설정',
    importance: '상', score: 3,
    checkStandard: '원격 터미널(Telnet, SSH 등) 서비스의 로그인 설정이 적절하게 구성되어 있는지 점검한다. 불필요한 원격 접속 서비스가 구동 중이거나, root 계정 직접 로그인이 허용되어서는 안 된다.',
    checkMethod: '/etc/ssh/sshd_config 파일에서 PermitRootLogin 설정 확인. 불필요한 Telnet 서비스가 실행 중인지 ps 명령으로 확인.'
  },
  {
    id: 'U-02', order: '1.2', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: 'root 이외의 UID가 0인 계정 존재여부',
    importance: '상', score: 3,
    checkStandard: 'root 계정(UID 0)과 동일한 UID를 가진 다른 계정이 존재해서는 안 된다. UID 0은 오직 root 계정만 소유해야 한다.',
    checkMethod: 'awk -F: \'($3 == 0) {print $1}\' /etc/passwd 명령으로 UID 0인 계정 목록 확인. root만 출력되어야 함.'
  },
  {
    id: 'U-03', order: '1.3', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: '불필요 계정 존재여부(Default 계정)',
    importance: '중', score: 2,
    checkStandard: '시스템 설치 시 기본으로 생성되는 불필요한 계정(daemon, bin, sys, games, lp, uucp 등)이 존재할 경우 해당 계정을 삭제 또는 잠금 처리하여야 한다.',
    checkMethod: '/etc/passwd 파일에서 불필요한 default 계정 존재 여부 확인. 불필요 계정은 passwd -l 명령으로 잠금 처리.'
  },
  {
    id: 'U-04', order: '1.4', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: 'Shell 제한',
    importance: '상', score: 3,
    checkStandard: '로그인이 필요하지 않은 시스템 계정(daemon, bin, sys 등)에 shell이 부여되어 있어서는 안 된다. 해당 계정의 shell은 /bin/false 또는 /sbin/nologin으로 설정되어야 한다.',
    checkMethod: '/etc/passwd 파일에서 시스템 계정의 shell 필드(/bin/bash, /bin/sh 등) 확인. 불필요한 shell은 usermod -s /sbin/nologin 명령으로 변경.'
  },
  {
    id: 'U-05', order: '1.5', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: 'passwd 파일 권한 설정',
    importance: '중', score: 2,
    checkStandard: '/etc/passwd 파일은 시스템 계정 정보를 포함하므로 권한이 적절히 설정되어야 한다. 소유자는 root이고 권한은 644 이하로 설정되어야 한다.',
    checkMethod: 'ls -l /etc/passwd로 권한 확인. chmod 644 /etc/passwd로 조치.'
  },
  {
    id: 'U-06', order: '1.6', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: 'group 파일 권한 설정',
    importance: '중', score: 2,
    checkStandard: '/etc/group 파일은 그룹 정보를 포함하므로 권한이 적절히 설정되어야 한다. 소유자는 root이고 권한은 644 이하로 설정되어야 한다.',
    checkMethod: 'ls -l /etc/group로 권한 확인. chmod 644 /etc/group로 조치.'
  },
  {
    id: 'U-07', order: '1.7', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: 'shadow 파일 권한 설정',
    importance: '중', score: 2,
    checkStandard: '/etc/shadow 파일은 암호화된 패스워드 정보를 포함하므로 반드시 root만 읽을 수 있어야 한다. 권한은 400 또는 600으로 설정되어야 한다.',
    checkMethod: 'ls -l /etc/shadow로 권한 확인. chmod 400 /etc/shadow로 조치.'
  },
  {
    id: 'U-08', order: '1.8', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: '패스워드의 최소 길이 제한 설정',
    importance: '중', score: 2,
    checkStandard: '패스워드 최소 길이는 8자 이상으로 설정되어야 한다. /etc/pam.d/system-auth 또는 /etc/security/pwquality.conf에서 minlen 값이 8 이상이어야 한다.',
    checkMethod: '/etc/pam.d/system-auth 또는 /etc/security/pwquality.conf에서 minlen 설정 확인.'
  },
  {
    id: 'U-09', order: '1.9', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: '패스워드의 최대 사용 기간 설정',
    importance: '상', score: 3,
    checkStandard: '패스워드 최대 사용 기간은 90일 이하로 설정되어야 한다. /etc/login.defs 파일에서 PASS_MAX_DAYS 값이 90 이하이어야 한다.',
    checkMethod: 'grep PASS_MAX_DAYS /etc/login.defs로 확인. chage -M 90 <username> 명령으로 개별 계정 설정 가능.'
  },
  {
    id: 'U-10', order: '1.10', category: '계정 및 패스워드 관리', categoryOrder: 1,
    checkItem: '취약한 패스워드 존재여부',
    importance: '상', score: 3,
    checkStandard: '사전 기반 공격에 취약한 패스워드를 사용하는 계정이 존재해서는 안 된다. 패스워드 복잡도(영문, 숫자, 특수문자 혼용) 설정이 적용되어야 한다.',
    checkMethod: 'John the Ripper 등의 도구로 /etc/shadow 사전 대입 공격 테스트. pwquality.conf에 dcredit, ucredit, lcredit, ocredit 설정 확인.'
  },

  // ===== 2. 접근제어 =====
  {
    id: 'U-11', order: '2.1', category: '접근제어', categoryOrder: 2,
    checkItem: '일반 사용자의 su 명령 제한',
    importance: '상', score: 3,
    checkStandard: '일반 사용자의 su 명령 사용을 제한하여 root 권한 획득을 통제해야 한다. wheel 그룹에 속한 사용자만 su 명령을 사용할 수 있도록 설정되어야 한다.',
    checkMethod: 'ls -l /bin/su로 권한 확인. /etc/pam.d/su에서 pam_wheel.so 설정 확인. usermod -aG wheel <username>으로 wheel 그룹 부여.'
  },
  {
    id: 'U-12', order: '2.2', category: '접근제어', categoryOrder: 2,
    checkItem: 'root 계정 Telnet 접속 제한',
    importance: '상', score: 3,
    checkStandard: 'Telnet 서비스는 평문 통신으로 보안에 취약하므로 root 계정의 Telnet 접속을 차단해야 한다. /etc/securetty 파일에 pts/[번호] 항목이 없거나, Telnet 서비스 자체를 중지해야 한다.',
    checkMethod: '/etc/securetty 파일 확인. systemctl disable telnet.socket으로 Telnet 서비스 중지.'
  },
  {
    id: 'U-13', order: '2.3', category: '접근제어', categoryOrder: 2,
    checkItem: 'root 계정 ftp 접속 제한',
    importance: '상', score: 3,
    checkStandard: 'FTP 서비스는 평문으로 패스워드를 전송하므로 root 계정의 FTP 접속을 차단해야 한다. /etc/ftpusers 또는 /etc/vsftpd/ftpusers 파일에 root 계정이 등록되어 있어야 한다.',
    checkMethod: '/etc/ftpusers 또는 /etc/vsftpd/ftpusers에 root 포함 여부 확인.'
  },
  {
    id: 'U-14', order: '2.4', category: '접근제어', categoryOrder: 2,
    checkItem: '익명 FTP(Anonymous FTP)를 제한',
    importance: '상', score: 3,
    checkStandard: '익명 FTP 접속을 제한하여 인증되지 않은 사용자의 파일 접근을 차단해야 한다. vsftpd.conf에서 anonymous_enable=NO로 설정되어야 한다.',
    checkMethod: 'grep anonymous_enable /etc/vsftpd/vsftpd.conf로 설정 확인.'
  },
  {
    id: 'U-15', order: '2.5', category: '접근제어', categoryOrder: 2,
    checkItem: '세션 타임 아웃을 설정',
    importance: '중', score: 2,
    checkStandard: '일정 시간 동안 입력이 없으면 세션이 자동으로 종료되어야 한다. /etc/profile 또는 /etc/bashrc에서 TMOUT 환경변수가 600초(10분) 이하로 설정되어야 한다.',
    checkMethod: 'grep TMOUT /etc/profile /etc/bashrc로 확인. "export TMOUT=600" 설정.'
  },
  {
    id: 'U-16', order: '2.6', category: '접근제어', categoryOrder: 2,
    checkItem: 'r-commands 제한',
    importance: '상', score: 3,
    checkStandard: 'rsh, rlogin, rexec 등 r-계열 명령은 인증 없이 원격 접속을 허용하므로 사용을 제한해야 한다. 해당 서비스가 구동 중이지 않아야 하며, /etc/hosts.equiv 및 .rhosts 파일이 존재하지 않거나 권한이 적절히 설정되어야 한다.',
    checkMethod: 'ps -ef | grep -E "rsh|rlogin|rexec"로 프로세스 확인. systemctl disable rsh.socket.'
  },
  {
    id: 'U-17', order: '2.7', category: '접근제어', categoryOrder: 2,
    checkItem: 'NFS 공유 관련 취약점을 제거 여부',
    importance: '하', score: 1,
    checkStandard: '불필요한 NFS 공유를 제거하고, NFS 서비스가 필요할 경우 접근 권한을 엄격히 제한해야 한다. /etc/exports 파일에 불필요한 공유 디렉터리가 없어야 하며, root_squash 옵션이 설정되어야 한다.',
    checkMethod: 'showmount -e localhost로 공유 목록 확인. /etc/exports 파일 확인.'
  },

  // ===== 3. 시스템 보안 =====
  {
    id: 'U-18', order: '3.1', category: '시스템 보안', categoryOrder: 3,
    checkItem: 'Crontab 관련 파일에 대한 접근 제한',
    importance: '중', score: 2,
    checkStandard: '/etc/crontab 파일과 /etc/cron.* 디렉터리의 권한이 적절히 설정되어야 한다. crontab 파일은 소유자와 root만 수정 가능해야 하며 권한은 640 이하로 설정되어야 한다.',
    checkMethod: 'ls -l /etc/crontab /etc/cron.daily /etc/cron.hourly 등으로 권한 확인.'
  },
  {
    id: 'U-19', order: '3.2', category: '시스템 보안', categoryOrder: 3,
    checkItem: 'PATH 환경 변수 설정',
    importance: '중', score: 2,
    checkStandard: 'PATH 환경 변수에 "." (현재 디렉터리)가 포함되어서는 안 된다. 포함될 경우 악성 스크립트 실행 위험이 있으므로 /etc/profile 및 각 사용자의 .profile에서 "."을 제거해야 한다.',
    checkMethod: 'echo $PATH로 확인. grep -E "^\s*PATH" /etc/profile에서 "." 포함 여부 확인.'
  },
  {
    id: 'U-20', order: '3.3', category: '시스템 보안', categoryOrder: 3,
    checkItem: 'UMASK 설정',
    importance: '중', score: 2,
    checkStandard: '기본 umask 값은 022 이하로 설정되어 새로 생성되는 파일에 대해 과도한 권한이 부여되지 않도록 해야 한다. /etc/profile 또는 /etc/bashrc에서 umask 022 이상으로 설정되어야 한다.',
    checkMethod: 'grep umask /etc/profile /etc/bashrc /etc/login.defs로 확인.'
  },
  {
    id: 'U-21', order: '3.4', category: '시스템 보안', categoryOrder: 3,
    checkItem: 'hosts 파일의 권한 설정',
    importance: '상', score: 3,
    checkStandard: '/etc/hosts 파일은 소유자가 root이고 권한이 644 이하로 설정되어야 한다. hosts 파일의 무단 변경을 방지하여 DNS 스푸핑 등의 공격을 예방한다.',
    checkMethod: 'ls -l /etc/hosts로 권한 확인. chmod 644 /etc/hosts로 조치.'
  },
  {
    id: 'U-22', order: '3.5', category: '시스템 보안', categoryOrder: 3,
    checkItem: 'inetd.conf 파일의 권한 설정',
    importance: '상', score: 3,
    checkStandard: '/etc/inetd.conf 파일(또는 xinetd.d 디렉터리)은 소유자가 root이고 권한이 600 이하로 설정되어야 한다. 불필요한 서비스를 비활성화하기 위해 이 파일의 무단 변경을 방지한다.',
    checkMethod: 'ls -l /etc/inetd.conf 또는 ls -l /etc/xinetd.d/*로 권한 확인.'
  },
  {
    id: 'U-23', order: '3.6', category: '시스템 보안', categoryOrder: 3,
    checkItem: 'hosts.equiv 파일의 권한 설정',
    importance: '상', score: 3,
    checkStandard: '/etc/hosts.equiv 파일이 존재할 경우 소유자는 root이고 권한이 600 이하로 설정되어야 한다. 불필요한 경우 hosts.equiv 파일은 삭제하는 것이 권장된다.',
    checkMethod: 'ls -l /etc/hosts.equiv로 파일 존재 여부 및 권한 확인.'
  },

  // ===== 4. 서비스 보안 =====
  {
    id: 'U-24', order: '4.1', category: '서비스 보안', categoryOrder: 4,
    checkItem: '서비스 파일권한 설정',
    importance: '하', score: 1,
    checkStandard: '주요 서비스 데몬의 실행 파일 권한이 적절히 설정되어야 한다. 일반 사용자가 서비스 실행 파일을 임의로 수정할 수 없도록 권한이 755 이하로 설정되어야 한다.',
    checkMethod: 'ls -l /usr/sbin/*.conf /etc/init.d/*로 주요 서비스 파일 권한 확인.'
  },
  {
    id: 'U-25', order: '4.2', category: '서비스 보안', categoryOrder: 4,
    checkItem: '기타 서비스 설정',
    importance: '중', score: 2,
    checkStandard: '시스템에 불필요한 서비스(Finger, Echo, Time, Daytime, Discard, Chargen, tftp, talk, ntalk 등)가 구동 중이지 않아야 한다. 각 서비스는 시스템 운영에 필요한 최소한만 활성화되어야 한다.',
    checkMethod: 'ps -ef 또는 netstat -tlnp로 현재 구동 중인 서비스 확인. 불필요 서비스는 systemctl disable로 중지.'
  },
  {
    id: 'U-26', order: '4.3', category: '서비스 보안', categoryOrder: 4,
    checkItem: '서비스 Banner 관리',
    importance: '상', score: 3,
    checkStandard: 'Telnet, SSH, FTP 등의 서비스 배너에 OS 버전, 호스트명 등 불필요한 시스템 정보가 노출되지 않아야 한다. 배너에는 "Warning: Authorized Users Only" 등의 법적 경고문을 표시해야 한다.',
    checkMethod: '/etc/ssh/sshd_config에서 Banner 지시어 확인. /etc/issue.net 파일 내용 확인.'
  },
  {
    id: 'U-27', order: '4.4', category: '서비스 보안', categoryOrder: 4,
    checkItem: 'SNMP 서비스 설정(Community String)',
    importance: '중', score: 2,
    checkStandard: 'SNMP 서비스 사용 시 Community String이 기본값(public/private)으로 설정되어서는 안 된다. 읽기 전용 Community String은 추측하기 어려운 값으로 변경하고, SNMP v3 사용을 권장한다.',
    checkMethod: '/etc/snmp/snmpd.conf에서 community string 확인. snmpwalk -v2c -c public localhost로 테스트.'
  },

  // ===== 5. 로그관리 및 보안패치 =====
  {
    id: 'U-28', order: '5.1', category: '로그관리 및 보안패치', categoryOrder: 5,
    checkItem: 'Syslog 기록 설정',
    importance: '중', score: 2,
    checkStandard: 'syslog(rsyslog) 서비스가 활성화되어 시스템 로그가 적절히 기록되고 있어야 한다. auth, authpriv, daemon, kern, mail, syslog 등의 주요 시설에 대한 로그가 /var/log/에 적절히 저장되고 있어야 한다.',
    checkMethod: 'systemctl status rsyslog로 서비스 상태 확인. /etc/rsyslog.conf 설정 확인. /var/log/messages, /var/log/secure 등 로그 파일 존재 확인.'
  },
  {
    id: 'U-29', order: '5.2', category: '로그관리 및 보안패치', categoryOrder: 5,
    checkItem: 'su 로그를 기록 설정',
    importance: '하', score: 1,
    checkStandard: 'su 명령 실행 로그가 syslog를 통해 기록되어야 한다. /etc/rsyslog.conf 또는 /etc/syslog.conf에서 authpriv.* 시설의 로그가 /var/log/secure 등에 기록되도록 설정되어야 한다.',
    checkMethod: 'grep authpriv /etc/rsyslog.conf로 설정 확인. su 명령 실행 후 /var/log/secure에 로그 기록 확인.'
  },
  {
    id: 'U-30', order: '5.3', category: '로그관리 및 보안패치', categoryOrder: 5,
    checkItem: '보안 패치',
    importance: '중', score: 2,
    checkStandard: '시스템에 최신 보안 패치가 적용되어 있어야 한다. 중요 보안 업데이트는 지체 없이 적용되어야 하며, 취약점 스캐닝 도구를 통해 정기적으로 패치 누락 여부를 점검해야 한다.',
    checkMethod: 'yum --security check-update 또는 apt list --upgradable 2>/dev/null | grep -i security로 보안 패치 확인.'
  },
];

export function getChecklistByCategory(): SecurityCheckCategory[] {
  const categoryMap = new Map<string, SecurityCheckItem[]>();
  
  for (const item of ITEMS) {
    if (!categoryMap.has(item.category)) {
      categoryMap.set(item.category, []);
    }
    categoryMap.get(item.category)!.push(item);
  }
  
  const categories: SecurityCheckCategory[] = Array.from(categoryMap.entries()).map(([name, items]) => ({
    name,
    order: items[0].categoryOrder,
    items,
  }));
  
  return categories.sort((a, b) => a.order - b.order);
}

export function getAllItems(): SecurityCheckItem[] {
  return ITEMS;
}

export function getStats(items: SecurityCheckItem[]) {
  const total = items.length;
  const passed = items.filter(i => i.result === 'PASS').length;
  const failed = items.filter(i => i.result === 'FAIL').length;
  const na = items.filter(i => i.result === 'NA').length;
  const unchecked = total - passed - failed - na;
  const maxScore = items.reduce((sum, i) => sum + i.score, 0);
  const earnedScore = items.filter(i => i.result === 'PASS').reduce((sum, i) => sum + i.score, 0);
  const complianceRate = maxScore > 0 ? Math.round((earnedScore / maxScore) * 100) : 0;
  
  return { total, passed, failed, na, unchecked, maxScore, earnedScore, complianceRate };
}
