/**
 * CentOS Checklist Ver 2.0 실제 진단 결과 데이터
 * 
 * 프로젝트_result.txt 파일의 분석 결과를 기반으로 생성된 매핑 데이터입니다.
 * Unix 보안 체크리스트(SecurityCheckItem)의 order 필드와 1:1 매칭됩니다.
 * 
 * AI 분석: 실제 서버(prd-web-002, 10.1.1.12)에서 수집된 Raw 진단 데이터를
 * KISA 주요정보통신기반시설 기술적 취약점 분석·평가 기준에 따라 자동 매핑하였습니다.
 */

/** 실제 점검 결과 타입 */
export type ScanActualResult = 'GOOD' | 'BAD' | 'N/A';

/** 체크리스트 항목별 실제 진단 결과 (order → result) */
export const CENTOS_SCAN_ACTUAL_RESULTS: Record<string, ScanActualResult> = {
  '1.1': 'N/A',    // 모든 계정에 패스워드 존재 여부
  '1.2': 'GOOD',   // root UID 0 (root만 0)
  '1.3': 'BAD',    // lp 계정 존재 (불필요 기본 계정)
  '1.4': 'GOOD',   // 로그인 불필요 계정 Shell 제한
  '1.5': 'GOOD',   // /etc/passwd 권한 (644)
  '1.6': 'GOOD',   // /etc/group 권한 (644)
  '1.7': 'GOOD',   // /etc/shadow 권한 (400)
  '1.8': 'BAD',    // PASS_MIN_LEN = 5 (기준: 8 이상)
  '1.9': 'BAD',    // PASS_MAX_DAYS = 99999 (기준: 90일 이하)
  '1.10': 'GOOD',  // 암호 복잡도 (4종류, 11자리)
  '2.1': 'BAD',    // /bin/su 권한 4755 (rwsr-xr-x, 모든 사용자 허용)
  '2.2': 'GOOD',   // Telnet 서비스 미사용
  '2.3': 'BAD',    // ftpusers 파일 미존재, sftp-server 실행 중
  '2.4': 'GOOD',   // 익명 FTP 차단 (vsftpd.conf 미존재)
  '2.5': 'BAD',    // TMOUT 세션 타임아웃 미설정
  '2.6': 'GOOD',   // r-commands (rsh/rlogin/rexec) 미사용
  '2.7': 'GOOD',   // NFS 서비스 중지
  '3.1': 'GOOD',   // Crontab 파일 권한 (other 쓰기권한 없음)
  '3.2': 'GOOD',   // PATH 환경변수 설정 (./sbin:/bin:/usr/sbin:/usr/bin)
  '3.3': 'GOOD',   // UMASK 0022 (기준: 022 이상)
  '3.4': 'GOOD',   // /etc/hosts 권한 (644)
  '3.5': 'N/A',    // xinetd.conf 파일 미존재
  '3.6': 'N/A',    // hosts.equiv 파일 미존재
  '4.1': 'GOOD',   // /etc/services 권한 (644)
  '4.2': 'GOOD',   // 불필요 서비스 미구동
  '4.3': 'GOOD',   // 배너 정보 (OS 버전 정보 없음)
  '4.4': 'GOOD',   // SNMP 서비스 중지
  '5.1': 'BAD',    // rsyslog 중요 로그 설정 미흡
  '5.2': 'BAD',    // authpriv.* 로그 기록 누락
  '5.3': 'GOOD',   // 보안 패치 정책
};

/** CheckResult (PASS/FAIL/NA)로 변환 */
export function toCheckResult(actual: ScanActualResult): 'PASS' | 'FAIL' | 'NA' | null {
  switch (actual) {
    case 'GOOD': return 'PASS';
    case 'BAD':  return 'FAIL';
    case 'N/A':  return 'NA';
  }
}

/** syslog 설정 분석 결과 (상세) */
export const CENTOS_SCAN_DETAILS: Record<string, {
  checkName: string;
  actualValue: string;
  standardValue: string;
  description: string;
}> = {
  '1.1': {
    checkName: '로그인 설정',
    actualValue: 'N/A (점검 대상 아님)',
    standardValue: '모든 계정에 패스워드 존재 시 양호',
    description: '패스워드 기반 인증 계정에 대한 일괄 점검 항목으로, 시스템 계정은 제외'
  },
  '1.3': {
    checkName: '불필요 계정(lp) 존재',
    actualValue: 'lp:x:4:7:lp:/var/spool/lpd:/sbin/nologin',
    standardValue: 'lp, uucp, nuucp 계정이 존재하지 않아야 함',
    description: '프린팅 서비스를 사용하지 않는 WAS/Proxy 환경에서 기본 lp 계정이 활성 상태로 존재'
  },
  '1.8': {
    checkName: '패스워드 최소 길이',
    actualValue: 'PASS_MIN_LEN = 5',
    standardValue: 'PASS_MIN_LEN >= 8 (8자 이상)',
    description: '5자로 설정되어 GPU 기반 무차별 대입 공격에 1시간 이내 크랙 가능'
  },
  '1.9': {
    checkName: '패스워드 최대 사용 기간',
    actualValue: 'PASS_MAX_DAYS = 99999 (약 274년)',
    standardValue: 'PASS_MAX_DAYS <= 90 (90일 이하)',
    description: '패스워드 변경이 사실상 강제되지 않아 유출 시 장기간 노출 위험'
  },
  '2.1': {
    checkName: '/bin/su 권한 통제',
    actualValue: '-rwsr-xr-x (4755) root root',
    standardValue: '-rwsr-x--- (4750) root wheel',
    description: '모든 사용자가 su 실행 가능 → 내부 권한 상승(CVE-2021-3156 등) 공격에 노출'
  },
  '2.3': {
    checkName: 'FTP 제어 파일(ftpusers)',
    actualValue: '/etc/vsftpd/ftpusers: File Not Exist',
    standardValue: '/etc/ftpusers 또는 /etc/vsftpd/ftpusers에 root 등 차단 계정 명시',
    description: 'FTP 접속 제어 파일 미존재로 추후 FTP 서비스 활성화 시 root 접속 차단 불가'
  },
  '2.5': {
    checkName: '세션 타임아웃(TMOUT)',
    actualValue: '/etc/profile: TMOUT 설정 없음',
    standardValue: 'TMOUT <= 600 (10분 이하)',
    description: '방치된 관리자 SSH 세션을 통한 세션 하이재킹 공격 위험'
  },
  '5.1': {
    checkName: '중요 로그 설정',
    actualValue: 'rsyslog.conf에 *.info, *.emerg, uucp/news.crit만 설정',
    standardValue: 'auth, authpriv, kern, mail, daemon 등 주요 시설 로그 기록 필요',
    description: '시스템 장애/침해 흔적 로그 분석 불가로 침해 인지 지연'
  },
  '5.2': {
    checkName: '인증 로그(authpriv)',
    actualValue: 'authpriv.* 설정 누락 → /var/log/secure 미생성',
    standardValue: 'authpriv.* /var/log/secure 설정 필요',
    description: 'SSH 로그인 성공/실패, su/sudo 사용 기록 등 법적 감사 증적 미비'
  },
};

/** 서버 정보 */
export const CENTOS_SERVER_INFO = {
  hostname: 'prd-web-002',
  ip: '10.1.1.12',
  os: 'CentOS 7.6 / Kernel 3.10.0-957',
  diagnosticDate: '2019-10-15 14:10 KST',
  diagnosticTool: 'CentOS Checklist Ver 2.0',
  totalItems: 30,
  good: 19,
  bad: 8,
  na: 3,
  complianceRate: 70.4, // 19/(19+8)*100
} as const;
