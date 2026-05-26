import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_SCRIPTS: Array<{
  assetType: string;
  fileName: string;
  description: string;
  version: string;
  items: Array<{
    category: string;
    checkName: string;
    description: string;
    command: string;
    expectedResult: string;
    severity: string;
    remediation: string;
    order: number;
  }>;
}> = [
  {
    assetType: 'SERVER',
    fileName: 'linux_security_check.sh',
    description: 'Linux/Unix 서버 운영체제 보안 점검 스크립트 - 계정관리, 서비스관리, 패치관리, 로그관리 등',
    version: '1.0.0',
    items: [
      { category: '계정관리', checkName: 'root 계정 원격 접속 제한', description: 'root 계정으로 직접 SSH 접속을 차단하여 보안 위험 최소화', command: 'grep PermitRootLogin /etc/ssh/sshd_config', expectedResult: 'PermitRootLogin no', severity: 'high', remediation: '/etc/ssh/sshd_config에서 PermitRootLogin no 설정 후 sshd 재시작', order: 1 },
      { category: '계정관리', checkName: '패스워드 복잡도 정책 설정', description: '영문, 숫자, 특수문자 조합으로 최소 길이 8자 이상 설정', command: 'grep "minlen\|minclass\|pam_pwquality" /etc/pam.d/common-password', expectedResult: 'minlen=8, minclass=3 이상', severity: 'high', remediation: '/etc/pam.d/common-password에 pam_pwquality.so 설정', order: 2 },
      { category: '계정관리', checkName: '불필요한 계정 존재 여부', description: '사용하지 않는 시스템 계정 및 휴면 계정 점검', command: 'awk -F: \'$3<1000{print $1}\' /etc/passwd | grep -v "^#" | xargs -I{} sh -c \'passwd -S {} 2>/dev/null\' | grep " P "', expectedResult: '불필요한 계정 없음', severity: 'medium', remediation: '사용하지 않는 계정은 usermod -L 또는 userdel 처리', order: 3 },
      { category: '계정관리', checkName: '계정 잠금 임계값 설정', description: '반복된 로그인 실패 시 계정 잠금 정책 확인', command: 'grep "deny\|unlock_time" /etc/pam.d/common-auth 2>/dev/null || grep "deny\|unlock_time" /etc/pam.d/system-auth 2>/dev/null', expectedResult: 'deny=5, unlock_time=600 이상', severity: 'high', remediation: 'pam_tally2 또는 pam_faillock 모듈 설정', order: 4 },
      { category: '계정관리', checkName: '세션 타임아웃 설정', description: '일정 시간 미사용 시 자동 로그아웃 설정 확인', command: 'echo $TMOUT; grep TMOUT /etc/profile /etc/bash.bashrc 2>/dev/null', expectedResult: 'TMOUT=600 이상', severity: 'medium', remediation: '/etc/profile에 export TMOUT=600 추가', order: 5 },
      { category: '서비스관리', checkName: '불필요한 서비스 제거', description: '시스템 구동 시 불필요한 서비스가 실행되지 않도록 설정', command: 'systemctl list-unit-files --type=service --state=enabled', expectedResult: '필수 서비스만 실행 중', severity: 'medium', remediation: 'systemctl disable [서비스명]으로 불필요 서비스 중지', order: 6 },
      { category: '서비스관리', checkName: 'cron 파일 권한 설정', description: 'cron 관련 파일의 권한이 적절하게 설정되어 있는지 확인', command: 'ls -la /etc/crontab /etc/cron.d /etc/cron.daily /etc/cron.hourly /etc/cron.weekly /etc/cron.monthly 2>/dev/null | awk \'{print $1, $3, $4, $NF}\'', expectedResult: '소유자 root, 권한 640 이하', severity: 'low', remediation: 'chown root:root [파일]; chmod 640 [파일]', order: 7 },
      { category: '패치관리', checkName: '최신 보안 패치 적용 여부', description: 'OS 및 주요 패키지의 최신 보안 패치 적용 상태 확인', command: 'apt list --upgradable 2>/dev/null | grep -i security || yum check-update --security 2>/dev/null', expectedResult: '보안 업데이트 없음 (최신 상태)', severity: 'high', remediation: 'apt update && apt upgrade 또는 yum update 실행', order: 8 },
      { category: '로그관리', checkName: 'syslog 로그 설정', description: '시스템 로그가 정상적으로 수집되고 있는지 확인', command: 'grep "^[^#]" /etc/rsyslog.conf 2>/dev/null | head -20 || grep "^[^#]" /etc/syslog.conf 2>/dev/null | head -20', expectedResult: 'auth, authpriv, daemon, kern 로그 설정 존재', severity: 'medium', remediation: 'rsyslog 설치 및 /etc/rsyslog.conf에 로그 설정 추가', order: 9 },
      { category: '로그관리', checkName: '로그 파일 권한 설정', description: '시스템 로그 파일의 접근 권한이 적절하게 설정되어 있는지 확인', command: 'ls -la /var/log/secure /var/log/messages /var/log/syslog 2>/dev/null', expectedResult: 'root 소유, 일반 사용자 읽기 권한 없음', severity: 'medium', remediation: 'chmod 640 /var/log/secure', order: 10 },
      { category: '파일시스템', checkName: '세계 쓰기 가능 파일 존재 여부', description: '모든 사용자가 수정 가능한 파일이 있는지 점검', command: 'find / -type f -perm -0002 ! -path "/proc/*" ! -path "/sys/*" 2>/dev/null | head -20', expectedResult: '불필요한 world-writable 파일 없음', severity: 'high', remediation: 'chmod o-w [파일명]으로 불필요한 쓰기 권한 제거', order: 11 },
      { category: '파일시스템', checkName: '/tmp 파티션 분리 여부', description: '/tmp 디렉토리가 별도 파티션으로 마운트되어 있는지 확인', command: 'mount | grep " /tmp "', expectedResult: '/tmp가 별도 파티션으로 마운트됨', severity: 'medium', remediation: '/etc/fstab에 /tmp 파티션 추가 및 noexec,nosuid 옵션 설정', order: 12 },
      { category: '네트워크', checkName: 'SSH 프로토콜 버전 설정', description: 'SSH가 안전한 프로토콜 버전을 사용하는지 확인', command: 'grep Protocol /etc/ssh/sshd_config', expectedResult: 'Protocol 2', severity: 'high', remediation: '/etc/ssh/sshd_config에서 Protocol 2 설정 후 sshd 재시작', order: 13 },
      { category: '네트워크', checkName: '방화벽 실행 여부', description: '시스템 방화벽이 활성화되어 있는지 확인', command: 'ufw status 2>/dev/null || firewall-cmd --state 2>/dev/null || systemctl is-active iptables 2>/dev/null', expectedResult: '방화벽 활성 상태', severity: 'high', remediation: 'ufw enable 또는 firewall-cmd 명령으로 방화벽 활성화', order: 14 },
      { category: '네트워크', checkName: '불필요한 포트 오픈 확인', description: '시스템에서 불필요하게 열려있는 네트워크 포트 확인', command: 'ss -tlnp | grep LISTEN', expectedResult: '필수 포트만 오픈', severity: 'medium', remediation: '불필요한 서비스 중지 및 포트 차단', order: 15 },
    ],
  },
  {
    assetType: 'NETWORK',
    fileName: 'network_security_check.sh',
    description: '네트워크 장비(라우터, 스위치, 방화벽) 보안 점검 스크립트',
    version: '1.0.0',
    items: [
      { category: '계정관리', checkName: '관리자 계정 보안 설정', description: '네트워크 장비 관리자 계정의 보안 설정 확인', command: 'show running-config | include username', expectedResult: '관리자 계정에 privilege 레벨 적절히 설정', severity: 'high', remediation: 'username [이름] privilege 15 secret [비밀번호] 설정', order: 1 },
      { category: '계정관리', checkName: '원격 접속 프로토콜 설정', description: 'Telnet 등 보안에 취약한 프로토콜 대신 SSH 사용 확인', command: 'show running-config | include transport', expectedResult: 'input ssh (Telnet 미사용)', severity: 'high', remediation: 'line vty에 transport input ssh만 허용', order: 2 },
      { category: '네트워크', checkName: 'SNMP 커뮤니티 스트링', description: 'SNMP 기본 커뮤니티 스트링(public/private) 사용 여부 확인', command: 'show running-config | include snmp-server community', expectedResult: 'public/private 미사용, Read-only 권한으로 설정', severity: 'critical', remediation: 'snmp-server community [복잡한 문자열] ro ACL 번호', order: 3 },
      { category: '네트워크', checkName: 'ACL 설정 상태', description: '네트워크 트래픽 제어를 위한 ACL 적용 여부 확인', command: 'show access-lists', expectedResult: 'ACL이 인터페이스에 적용되어 있음', severity: 'high', remediation: 'ip access-list extended [이름]으로 ACL 설정 후 인터페이스에 적용', order: 4 },
      { category: '네트워크', checkName: '불필요한 포트 차단', description: '보안상 불필요한 포트가 차단되어 있는지 확인', command: 'show ip interface brief | grep up', expectedResult: '필수 포트 외 불필요한 포트 차단됨', severity: 'medium', remediation: 'interface [포트] shutdown으로 미사용 포트 차단', order: 5 },
      { category: '네트워크', checkName: '로그 기록 설정', description: '네트워크 장비의 로그 기록 정책 확인', command: 'show logging | include logging', expectedResult: 'syslog 서버로 로그 전송 중', severity: 'medium', remediation: 'logging host [syslog 서버 IP] 설정', order: 6 },
      { category: '네트워크', checkName: 'VTP/VLAN 설정 보안', description: 'VTP 도메인 및 VLAN 설정 보안 확인', command: 'show vtp status', expectedResult: 'VTP mode transparent 또는 off', severity: 'medium', remediation: 'vtp mode transparent으로 설정하여 VLAN 정보 무단 변경 방지', order: 7 },
      { category: '네트워크', checkName: 'STP 보안 설정', description: 'Spanning Tree Protocol 보안 설정 확인', command: 'show spanning-tree summary', expectedResult: 'BPDU guard, Root guard 설정됨', severity: 'low', remediation: 'spanning-tree portfast bpduguard default 설정', order: 8 },
      { category: '네트워크', checkName: '비밀번호 암호화 설정', description: '장비 설정 파일 내 비밀번호 암호화 설정 확인', command: 'show running-config | include service password-encryption', expectedResult: 'service password-encryption 활성화', severity: 'high', remediation: 'service password-encryption 명령어 설정', order: 9 },
      { category: '네트워크', checkName: 'NTP 설정 상태', description: '정확한 로그 기록을 위한 NTP 동기화 확인', command: 'show ntp status', expectedResult: 'NTP 동기화 상태 (synchronized)', severity: 'low', remediation: 'ntp server [NTP 서버] 설정', order: 10 },
    ],
  },
  {
    assetType: 'DATABASE',
    fileName: 'database_security_check.sql',
    description: '데이터베이스(MySQL, PostgreSQL, Oracle) 보안 점검 스크립트',
    version: '1.0.0',
    items: [
      { category: '계정관리', checkName: '기본 계정 제거', description: 'DB 설치 시 생성되는 기본 계정(root, test 등) 존재 여부 확인', command: "SELECT user FROM mysql.user WHERE user='root' OR user='test';", expectedResult: '기본 계정이 제거되거나 비밀번호가 변경됨', severity: 'high', remediation: 'DROP USER test; 또는 ALTER USER root PASSWORD 변경', order: 1 },
      { category: '계정관리', checkName: '불필요한 사용자 계정 존재 여부', description: '사용하지 않는 DB 사용자 계정 확인', command: "SELECT User, Host, account_locked FROM mysql.user WHERE account_locked='N';", expectedResult: '불필요한 계정 없음', severity: 'medium', remediation: 'DROP USER [사용자명]; 또는 ALTER USER ... ACCOUNT LOCK;', order: 2 },
      { category: '접근제어', checkName: '원격 접속 제한', description: 'root 계정의 원격 접속 허용 여부 확인', command: "SELECT user, host FROM mysql.user WHERE user='root' AND host!='localhost';", expectedResult: 'root의 원격 접속 차단 (localhost만 허용)', severity: 'critical', remediation: "DELETE FROM mysql.user WHERE user='root' AND host!='localhost';", order: 3 },
      { category: '접근제어', checkName: '네트워크 접근 제한 설정', description: 'DB 포트 접근 제어 및 바인드 주소 설정 확인', command: "SHOW VARIABLES LIKE 'bind_address';", expectedResult: "bind_address = '127.0.0.1' 또는 특정 IP", severity: 'high', remediation: "my.cnf에서 bind-address = '127.0.0.1' 설정 후 재시작", order: 4 },
      { category: '계정관리', checkName: '패스워드 정책 설정', description: 'DB 패스워드 복잡도 정책 및 만료 기간 확인', command: "SHOW VARIABLES LIKE 'validate_password%';", expectedResult: 'validate_password_length >= 8, validate_password_mixed_case_count >= 1', severity: 'high', remediation: 'validate_password 플러그인 설치 및 설정', order: 5 },
      { category: '감사', checkName: '감사 로그 설정', description: 'DB 감사 로그 활성화 상태 확인', command: "SHOW VARIABLES LIKE 'log_%';", expectedResult: 'general_log 또는 audit_log 활성화', severity: 'high', remediation: 'audit_log 플러그인 설치 및 설정, general_log=ON', order: 6 },
      { category: '감사', checkName: '에러 로그 설정', description: 'DB 에러 로그 기록 설정 확인', command: "SHOW VARIABLES LIKE 'log_error%';", expectedResult: 'log_error에 로그 파일 경로 설정됨', severity: 'medium', remediation: 'my.cnf에 log_error=/var/log/mysql/error.log 설정', order: 7 },
      { category: '암호화', checkName: '통신 구간 암호화', description: 'DB 클라이언트-서버 간 SSL/TLS 암호화 설정 확인', command: "SHOW VARIABLES LIKE '%ssl%';", expectedResult: 'have_ssl=YES, ssl_ca 설정 존재', severity: 'high', remediation: 'SSL 인증서 설치 및 require_secure_transport=ON 설정', order: 8 },
      { category: '암호화', checkName: '데이터 암호화 설정', description: '저장 데이터 암호화(TDE) 적용 여부 확인', command: "SHOW VARIABLES LIKE '%encrypt%';", expectedResult: 'innodb_encrypt_tables=ON 또는 TDE 적용', severity: 'high', remediation: 'innodb_encrypt_tables=ON 설정, 키 관리 시스템 구축', order: 9 },
      { category: '서비스관리', checkName: 'DB 버전 및 패치 상태', description: 'DBMS 최신 보안 패치 적용 여부 확인', command: "SELECT VERSION();", expectedResult: '최신 안정 버전 사용 중', severity: 'medium', remediation: '공식 사이트에서 최신 버전으로 업그레이드', order: 10 },
      { category: '파일시스템', checkName: 'DB 데이터 파일 권한', description: 'DB 데이터 파일 및 설정 파일 권한 확인', command: 'ls -la /var/lib/mysql /etc/my.cnf 2>/dev/null', expectedResult: 'mysql 사용자 소유, 타 사용자 접근 불가', severity: 'medium', remediation: 'chown mysql:mysql [파일]; chmod 640 [파일]', order: 11 },
    ],
  },
  {
    assetType: 'WEB',
    fileName: 'web_security_check.sh',
    description: '웹 애플리케이션 보안 점검 스크립트 - HTTP 헤더, 인증, 세션 관리 등',
    version: '1.0.0',
    items: [
      { category: '보안헤더', checkName: 'HTTP 보안 헤더 설정', description: '웹 서버의 HTTP 응답 헤더 보안 설정 확인', command: 'curl -sI https://target-domain.com | grep -i "strict-transport-security\\|x-content-type-options\\|x-frame-options\\|x-xss-protection"', expectedResult: 'HSTS, X-Content-Type-Options, X-Frame-Options 헤더 설정', severity: 'high', remediation: '웹 서버 설정에 Strict-Transport-Security 등 보안 헤더 추가', order: 1 },
      { category: '보안헤더', checkName: 'CORS 정책 설정', description: '교차 출처 리소스 공유(CORS) 정책 확인', command: 'curl -sI -H "Origin: https://evil.com" https://target-domain.com | grep -i access-control', expectedResult: 'Access-Control-Allow-Origin에 특정 도메인만 허용', severity: 'high', remediation: 'Access-Control-Allow-Origin을 와일드카드(*) 대신 특정 도메인으로 설정', order: 2 },
      { category: '보안헤더', checkName: 'Content Security Policy 설정', description: 'CSP 헤더를 통한 XSS 방어 설정 확인', command: 'curl -sI https://target-domain.com | grep -i content-security-policy', expectedResult: 'Content-Security-Policy 헤더 설정됨', severity: 'high', remediation: "Content-Security-Policy: default-src 'self' 지시문 추가", order: 3 },
      { category: '세션관리', checkName: '세션 쿠키 보안 속성', description: '세션 쿠키에 Secure, HttpOnly, SameSite 속성 설정 확인', command: 'curl -sI https://target-domain.com | grep -i set-cookie', expectedResult: 'Secure, HttpOnly, SameSite=Lax 또는 Strict 속성 포함', severity: 'high', remediation: '애플리케이션 설정에서 쿠키 속성을 Secure, HttpOnly, SameSite로 설정', order: 4 },
      { category: '세션관리', checkName: '세션 타임아웃 설정', description: '세션 만료 시간이 적절하게 설정되어 있는지 확인', command: '세션 설정 파일 확인 (web.xml, application.yml 등)', expectedResult: '세션 타임아웃 30분 이하', severity: 'medium', remediation: '세션 타임아웃을 10~30분으로 설정', order: 5 },
      { category: '인증', checkName: '로그인 시도 제한', description: '계정 탈취 방지를 위한 로그인 시도 제한 설정 확인', command: '로그인 관련 설정 파일 확인', expectedResult: '5회 이상 실패 시 계정 잠금 또는 CAPTCHA 적용', severity: 'high', remediation: 'rate limiting 또는 CAPTCHA 도입, 계정 잠금 정책 적용', order: 6 },
      { category: '인증', checkName: '비밀번호 정책 적용', description: '애플리케이션 비밀번호 정책 확인', command: '회원가입/비밀번호 변경 페이지 정책 확인', expectedResult: '최소 8자, 영문+숫자+특수문자 조합', severity: 'medium', remediation: '서버/클라이언트에서 비밀번호 복잡도 검증 로직 추가', order: 7 },
      { category: '입력검증', checkName: 'SQL Injection 방어', description: 'SQL Injection 취약점 방어 조치 확인', command: '소스 코드 내 PreparedStatement 또는 ORM 사용 여부 확인', expectedResult: '모든 DB 쿼리에 바인드 변수 사용 중', severity: 'critical', remediation: 'PreparedStatement 또는 ORM의 바인드 변수 기능 사용', order: 8 },
      { category: '입력검증', checkName: 'XSS 방어', description: 'Reflected/Stored XSS 방어 조치 확인', command: '소스 코드 내 출력값 인코딩 처리 확인', expectedResult: '사용자 입력값 출력 시 HTML 인코딩 처리', severity: 'critical', remediation: '출력값에 HTML 엔터티 인코딩(escape) 적용, CSP 헤더 설정', order: 9 },
      { category: '입력검증', checkName: '파일 업로드 제한', description: '파일 업로드 시 확장자 및 크기 제한 확인', command: '파일 업로드 기능 설정 확인', expectedResult: '허용된 확장자만 업로드 가능, 파일 크기 제한 있음', severity: 'high', remediation: '업로드 파일 확장자 화이트리스트 적용, 실행 권한 제거', order: 10 },
      { category: '암호화', checkName: 'HTTPS 강제 전환', description: 'HTTP 요청이 HTTPS로 리다이렉트되는지 확인', command: 'curl -sI http://target-domain.com | head -5', expectedResult: '301/302 리다이렉트로 HTTPS로 전환', severity: 'high', remediation: '웹 서버에서 HTTP→HTTPS 강제 리다이렉트 설정, HSTS 헤더 추가', order: 11 },
      { category: '암호화', checkName: '전송 구간 암호화(TLS)', description: 'TLS 프로토콜 버전 및 암호화 스위트 확인', command: 'nmap --script ssl-enum-ciphers -p 443 target-domain.com', expectedResult: 'TLS 1.2/1.3 사용, 취약한 암호화 스위트 미사용', severity: 'high', remediation: 'TLS 1.0/1.1 비활성화, TLS 1.2/1.3만 활성화', order: 12 },
      { category: '로그관리', checkName: '웹 접근 로그 설정', description: '웹 서버 접근 로그 기록 설정 확인', command: 'grep -r "access.log\\|LogFormat" /etc/httpd/ /etc/nginx/ 2>/dev/null', expectedResult: 'access.log 기록 중, combined 형식 사용', severity: 'medium', remediation: '웹 서버 설정에서 access.log 활성화, combined 로그 형식 사용', order: 13 },
    ],
  },
  {
    assetType: 'CLOUD',
    fileName: 'cloud_security_check.sh',
    description: '클라우드 인프라(AWS, GCP, Azure) 보안 점검 스크립트 - IAM, 네트워크, 스토리지 등',
    version: '1.0.0',
    items: [
      { category: 'IAM', checkName: '루트 계정 MFA 설정', description: '클라우드 루트 계정에 MFA가 활성화되어 있는지 확인', command: 'aws iam get-account-summary | grep AccountMFAEnabled', expectedResult: 'Root 계정 MFA 활성화', severity: 'critical', remediation: '루트 계정에 MFA 디바이스 연결', order: 1 },
      { category: 'IAM', checkName: 'IAM 사용자 MFA 활성화', description: '모든 IAM 사용자의 MFA 활성화 상태 확인', command: 'aws iam list-users --query "Users[?PasswordLastUsed!=null].UserName" | xargs -I {} aws iam list-mfa-devices --user-name {}', expectedResult: '콘솔 접근 가능한 모든 사용자 MFA 활성화', severity: 'high', remediation: '미적용 사용자에 MFA 디바이스 할당', order: 2 },
      { category: 'IAM', checkName: '불필요한 IAM 계정 및 키', description: '사용하지 않는 IAM 계정 및 액세스 키 확인', command: 'aws iam list-access-keys --user-name [사용자] | jq \'.AccessKeyMetadata[] | select(.Status == "Active")\'', expectedResult: '미사용 키 없음, 90일 이내 교체', severity: 'high', remediation: '미사용 키 비활성화/삭제, 정기적 키 로테이션 정책 적용', order: 3 },
      { category: 'IAM', checkName: 'IAM 정책 최소 권한 원칙', description: 'IAM 정책이 최소 권한 원칙을 따르는지 확인', command: 'aws iam list-policies --only-attached --scope Local | jq \'.Policies[].PolicyName\'', expectedResult: '와일드카드(*) 권한 최소화, 필요한 권한만 부여', severity: 'high', remediation: 'AWS 관리형 정책 대신 작업별 커스텀 정책 생성', order: 4 },
      { category: '스토리지', checkName: 'S3 버킷 공개 접근 차단', description: 'S3 버킷의 공개 접근 설정 확인', command: 'aws s3api get-public-access-block --bucket [버킷명]', expectedResult: 'BlockPublicAccess=True, RestrictPublicBuckets=True', severity: 'critical', remediation: 'S3 퍼블릭 액세스 차단 설정 활성화', order: 5 },
      { category: '스토리지', checkName: 'S3 버킷 암호화 설정', description: 'S3 버킷 기본 암호화 설정 확인', command: 'aws s3api get-bucket-encryption --bucket [버킷명]', expectedResult: 'SSE-S3 또는 SSE-KMS 암호화 설정', severity: 'high', remediation: 'S3 버킷에 기본 암호화(SSE-S3 또는 SSE-KMS) 설정', order: 6 },
      { category: '네트워크', checkName: '보안 그룹 규칙 감사', description: '0.0.0.0/0 오픈 포트 확인', command: 'aws ec2 describe-security-groups --query "SecurityGroups[?IpPermissions[?IpRanges[?CidrIp==\'0.0.0.0/0\']]]"', expectedResult: '22, 3389 등 민감 포트에 0.0.0.0/0 없음', severity: 'critical', remediation: '보안 그룹 인바운드 규칙에서 사용 IP만 허용', order: 7 },
      { category: '네트워크', checkName: 'VPC Flow Logs 활성화', description: 'VPC 네트워크 트래픽 로깅 설정 확인', command: 'aws ec2 describe-flow-logs --query "FlowLogs[*]"', expectedResult: '모든 VPC에 Flow Logs 활성화', severity: 'medium', remediation: '미적용 VPC에 Flow Logs 설정 (CloudWatch Logs 또는 S3 전송)', order: 8 },
      { category: '네트워크', checkName: 'CloudTrail 로깅 설정', description: 'AWS API 호출 로깅 활성화 확인', command: 'aws cloudtrail describe-trails --query "trailList[?IsMultiRegionTrail==\`true\`]"', expectedResult: '멀티 리전 CloudTrail 활성화', severity: 'high', remediation: 'CloudTrail 생성, 멀티 리전 및 글로벌 서비스 이벤트 로깅 활성화', order: 9 },
      { category: '감사', checkName: 'CloudWatch 알림 설정', description: '보안 관련 CloudWatch 알림 설정 확인', command: 'aws cloudwatch describe-alarms --query "MetricAlarms[?Namespace==\'AWS/CloudTrail\']"', expectedResult: 'ConsoleLogin, RootActivity 등 알림 설정', severity: 'medium', remediation: 'ConsoleLogin, RootActivity, Config 변경 알림 설정', order: 10 },
      { category: '암호화', checkName: 'EBS 볼륨 암호화', description: 'EC2 EBS 볼륨 암호화 설정 확인', command: 'aws ec2 describe-volumes --query "Volumes[?Encrypted==\`false\`]"', expectedResult: '모든 EBS 볼륨 암호화됨', severity: 'high', remediation: '미암호화 볼륨 스냅샷 후 암호화된 볼륨으로 복원', order: 11 },
      { category: 'IAM', checkName: '비밀번호 정책 설정', description: 'IAM 계정 비밀번호 정책 확인', command: 'aws iam get-account-password-policy', expectedResult: '최소 8자, 대문자/소문자/숫자/특수문자 포함, 90일 만료', severity: 'medium', remediation: 'aws iam update-account-password-policy 명령으로 정책 수정', order: 12 },
    ],
  },
  {
    assetType: 'ENDPOINT',
    fileName: 'endpoint_security_check.ps1',
    description: '엔드포인트(PC, 모바일, 노트북) 보안 점검 스크립트 - 백신, 암호화, USB 제어 등',
    version: '1.0.0',
    items: [
      { category: '엔드포인트보안', checkName: '백신 소프트웨어 설치 및 실행', description: '엔드포인트에 백신이 설치되어 실시간 보호 중인지 확인', command: 'Get-MpComputerStatus | Select-Object AMServiceEnabled, AntivirusEnabled, RealTimeProtectionEnabled', expectedResult: 'AMServiceEnabled=True, AntivirusEnabled=True, RealTimeProtectionEnabled=True', severity: 'critical', remediation: 'Windows Defender 활성화 또는 타 백신 설치', order: 1 },
      { category: '엔드포인트보안', checkName: '백신 정의 업데이트 상태', description: '백신 엔진 및 정의 파일이 최신 상태인지 확인', command: 'Get-MpComputerStatus | Select-Object AntivirusSignatureAge, AntivirusSignatureLastUpdated', expectedResult: 'AntivirusSignatureAge 7일 이내', severity: 'high', remediation: 'Microsoft 업데이트에서 최신 정의 파일 다운로드', order: 2 },
      { category: '엔드포인트보안', checkName: 'Windows Defender 방화벽 활성화', description: 'Windows 방화벽이 모든 프로필에서 활성화되어 있는지 확인', command: 'Get-NetFirewallProfile | Select-Object Name, Enabled', expectedResult: 'Domain, Private, Public 프로필 모두 Enabled=True', severity: 'high', remediation: 'Set-NetFirewallProfile -All -Enabled True', order: 3 },
      { category: '시스템보안', checkName: '화면 보호기 및 잠금 설정', description: '일정 시간 미사용 시 자동 잠금 설정 확인', command: 'Get-ItemProperty "HKCU:\\Control Panel\\Desktop" | Select-Object ScreenSaveActive, ScreenSaveTimeOut, ScreenSaverSecure', expectedResult: 'ScreenSaveActive=1, ScreenSaveTimeOut=900(15분), ScreenSaverSecure=1', severity: 'medium', remediation: '제어판 > 개인 설정 > 화면 보호기에서 설정 변경', order: 4 },
      { category: '시스템보안', checkName: '최신 보안 업데이트 상태', description: 'Windows Update 최신 상태 확인', command: 'Get-WUInstall -MicrosoftUpdate -ListOnly | Select-Object Title, KBArticleID', expectedResult: '중요/보안 업데이트 미설치 없음', severity: 'high', remediation: 'Install-WUInstall -MicrosoftUpdate -AcceptAll -AutoReboot', order: 5 },
      { category: '암호화', checkName: '디스크 암호화(BitLocker) 상태', description: '운영체제 드라이브 암호화 설정 확인', command: 'Get-BitLockerVolume -MountPoint $env:SystemDrive | Select-Object ProtectionStatus, EncryptionPercentage', expectedResult: 'ProtectionStatus=On, EncryptionPercentage=100', severity: 'high', remediation: 'Enable-BitLocker 명령어로 BitLocker 활성화', order: 6 },
      { category: '암호화', checkName: 'BitLocker 복구 키 백업', description: 'BitLocker 복구 키가 AD 또는 MS 계정에 백업되어 있는지 확인', command: 'Get-BitLockerVolume -MountPoint $env:SystemDrive | Select-Object KeyProtector', expectedResult: '복구 키가 AD/Azure AD에 백업됨', severity: 'medium', remediation: 'Manage-bde -protectors -adbackup C: 명령어로 복구 키 백업', order: 7 },
      { category: '접근제어', checkName: 'UAC(사용자 계정 컨트롤) 설정', description: 'UAC가 적절한 수준으로 설정되어 있는지 확인', command: 'Get-ItemProperty "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System" | Select-Object EnableLUA, ConsentPromptBehaviorAdmin', expectedResult: 'EnableLUA=1, ConsentPromptBehaviorAdmin=2', severity: 'medium', remediation: '제어판 > UAC 설정을 "항상 알림"으로 변경', order: 8 },
      { category: '접근제어', checkName: 'USB 저장 장치 제어', description: 'USB 저장 장치 사용 제한 정책 확인', command: 'Get-ItemProperty "HKLM:\\SYSTEM\\CurrentControlSet\\Services\\USBSTOR" | Select-Object Start', expectedResult: 'Start=4 (disabled, USB 저장 장치 차단됨)', severity: 'medium', remediation: '레지스트리 HKLM\\...\\USBSTOR의 Start 값을 4로 변경', order: 9 },
      { category: '시스템보안', checkName: '원격 데스크톱 설정', description: '원격 데스크톱 연결이 필요한 경우에만 활성화 확인', command: 'Get-ItemProperty "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Terminal Server" | Select-Object fDenyTSConnections', expectedResult: 'fDenyTSConnections=1 (비활성화)', severity: 'high', remediation: '불필요 시 원격 데스크톱 비활성화, 필요 시 NLA(네트워크 수준 인증) 설정', order: 10 },
      { category: '계정관리', checkName: '로컬 관리자 계정 관리', description: '로컬 관리자 계정 이름 변경 및 비밀번호 설정 확인', command: 'Get-LocalUser | Where-Object {$_.SID -like "S-1-5-*-500"} | Select-Object Name, Enabled', expectedResult: 'Administrator 계정 이름 변경, 강력한 비밀번호 설정', severity: 'medium', remediation: '로컬 관리자 계정 이름 변경, 복잡한 비밀번호로 변경', order: 11 },
      { category: '계정관리', checkName: '게스트 계정 비활성화', description: '로컬 게스트 계정 비활성화 확인', command: 'Get-LocalUser | Where-Object {$_.SID -like "S-1-5-*-501"} | Select-Object Name, Enabled', expectedResult: 'Guest 계정 Enabled=False', severity: 'high', remediation: 'Disable-LocalUser -Name Guest', order: 12 },
      { category: '로그관리', checkName: 'Windows 이벤트 로그 설정', description: '보안 이벤트 로그 최대 크기 및 보관 정책 확인', command: 'Get-WinEvent -ListLog Security | Select-Object LogName, MaximumSizeInBytes, IsLogFull', expectedResult: '최대 크기 1GB 이상, 로그 덮어쓰기 설정', severity: 'medium', remediation: '이벤트 뷰어 > 보안 로그 속성에서 최대 로그 크기 및 보관 설정', order: 13 },
      { category: '네트워크', checkName: 'Wi-Fi 보안 설정', description: '무선 네트워크 암호화 방식 확인', command: 'netsh wlan show profiles | Select-String "모든 사용자 프로필"', expectedResult: 'WPA2-AES 또는 WPA3 암호화 사용', severity: 'high', remediation: '무선 AP 설정에서 WPA2-AES 또는 WPA3 암호화 방식 선택', order: 14 },
      { category: '시스템보안', checkName: 'PowerShell 실행 정책', description: 'PowerShell 스크립트 실행 제한 정책 확인', command: 'Get-ExecutionPolicy', expectedResult: 'Restricted 또는 RemoteSigned', severity: 'medium', remediation: 'Set-ExecutionPolicy RemoteSigned로 실행 정책 제한', order: 15 },
    ],
  },
];

async function main() {
  console.log('🔒 SecuAudit - 기본 보안 점검 스크립트 생성 시작...\n');

  // Find admin user
  const admin = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
    orderBy: { createdAt: 'asc' },
  });

  if (!admin) {
    console.error('❌ 관리자 계정을 찾을 수 없습니다. 먼저 seed:admin을 실행해주세요.');
    process.exit(1);
  }

  console.log(`✅ 관리자 계정: ${admin.email}\n`);

  for (const scriptDef of DEFAULT_SCRIPTS) {
    // Check if script already exists for this asset type
    const existingScript = await prisma.scanScript.findFirst({
      where: { assetType: scriptDef.assetType, version: scriptDef.version },
    });

    if (existingScript) {
      // Check if items already exist
      const existingItemsCount = await prisma.scriptCheckItem.count({
        where: { scriptId: existingScript.id },
      });
      if (existingItemsCount > 0) {
        console.log(`⏭️  [${scriptDef.assetType}] 이미 ${existingItemsCount}개의 점검 항목이 존재합니다. 건너<0xEB><0x8A><0x90>니다.`);
        continue;
      }
    }

    // Create or update script
    const script = existingScript || await prisma.scanScript.create({
      data: {
        userId: admin.id,
        assetType: scriptDef.assetType,
        fileName: scriptDef.fileName,
        description: scriptDef.description,
        version: scriptDef.version,
        downloaded: false,
        isActive: true,
      },
    });

    // Create check items
    const items = scriptDef.items.map((item) => ({
      ...item,
      scriptId: script.id,
    }));

    await prisma.scriptCheckItem.createMany({
      data: items,
    });

    console.log(`✅ [${scriptDef.assetType}] ${scriptDef.fileName} - ${scriptDef.items.length}개 점검 항목 생성 완료`);
  }

  console.log('\n🎉 모든 기본 보안 점검 스크립트 생성이 완료되었습니다.');
}

main()
  .catch((e) => {
    console.error('❌ 오류 발생:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
