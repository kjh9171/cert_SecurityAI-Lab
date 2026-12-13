// 진단 카탈로그: 자산 유형별 점검 항목의 단일 원본(스크립트·화면·점수 계산이 모두 이 파일을 따른다)
// 주의: 코드(CU-01 등)는 서비스 자체 점검 코드이며 KISA 공식 항목 번호가 아니다

export const ASSET_KINDS = ['UNIX', 'WINDOWS', 'NETWORK', 'DATABASE', 'SECURITY', 'CLOUD', 'PC', 'WEB', 'ETC'] as const; // 지원 유형(미분류는 ETC로 받아 누락 자산을 없앤다)
export type AssetKind = (typeof ASSET_KINDS)[number]; // 유형 배열에서 타입을 파생해 목록과 타입의 불일치를 막는다
export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'; // 심각도 4단계

export interface CatalogItem { // 점검 항목 1건의 구조
  code: string; // 항목 식별 코드(업로드 결과와 대조하는 키)
  severity: Severity; // 점수 가중치를 결정하는 심각도
  category: string; // 화면 묶음에 쓰는 분류
  title: string; // 점검 항목명(만족해야 하는 상태로 서술)
  check: string; // 사람이 직접 확인하는 방법
  fix: string; // 취약 시 조치 방법
  auto: boolean; // true면 제공 스크립트가 이 항목의 결과를 출력한다
} // 구조 정의 끝

export interface CatalogEntry { // 자산 유형 1개의 진단 정의
  label: string; // 화면에 표시할 한글 이름
  script: string | null; // 다운로드할 스크립트 파일명(없으면 수동 점검만 제공)
  usage: string; // 스크립트 실행 방법 또는 수동 점검 안내
  items: CatalogItem[]; // 해당 유형의 점검 항목 목록
} // 구조 정의 끝

const A = true; // 자동 점검 항목 표시(표를 읽기 쉽게 하는 별칭)
const M = false; // 수동 점검 항목 표시
const i = (code: string, severity: Severity, category: string, title: string, check: string, fix: string, auto: boolean): CatalogItem => ({ code, severity, category, title, check, fix, auto }); // 항목을 한 줄로 선언하기 위한 생성 함수

export const CATALOG: Record<AssetKind, CatalogEntry> = { // 유형별 카탈로그 본문
  UNIX: { label: '서버(Unix/Linux)', script: 'cert_unix_audit.sh', usage: 'sudo bash cert_unix_audit.sh > result.json', items: [ // Unix 계열 서버
    i('CU-01', 'CRITICAL', '계정', 'root 원격 SSH 로그인 차단', 'sshd -T | grep permitrootlogin', 'PermitRootLogin no 설정 후 sshd 재시작', A), // 관리자 계정 직접 접속은 침해 시 영향이 가장 크다
    i('CU-02', 'CRITICAL', '계정', '빈 패스워드 계정 없음', '/etc/shadow 2번째 필드 확인', '해당 계정 잠금 또는 패스워드 설정', A), // 인증 없는 접속 차단
    i('CU-03', 'HIGH', '계정', 'UID 0 계정은 root만 존재', '/etc/passwd 3번째 필드가 0인 계정 확인', '불필요한 UID 0 계정 제거', A), // 숨은 관리자 계정 탐지
    i('CU-04', 'MEDIUM', '계정', '패스워드 최대 사용기간 90일 이하', '/etc/login.defs PASS_MAX_DAYS', 'PASS_MAX_DAYS 90 이하 설정', A), // 장기 미변경 방지
    i('CU-05', 'HIGH', '파일', '/etc/passwd 권한 644 이하', 'stat -c "%a %U" /etc/passwd', 'chown root, chmod 644', A), // 계정 파일 변조 방지
    i('CU-06', 'CRITICAL', '파일', '/etc/shadow 권한 640 이하', 'stat -c "%a %U" /etc/shadow', 'chown root, chmod 640 이하', A), // 패스워드 해시 유출 방지
    i('CU-07', 'HIGH', '서비스', 'telnet·ftp 평문 서비스 미사용', '21, 23 포트 대기 여부', '서비스 중지 후 SSH/SFTP 사용', A), // 평문 인증 제거
    i('CU-08', 'MEDIUM', '로그', '시스템 로그 수집 서비스 동작', 'rsyslog/syslog-ng/journald 상태', '로그 서비스 활성화', A), // 사고 추적 근거 확보
    i('CU-09', 'MEDIUM', '시간', '시간 동기화(NTP) 동작', 'chronyd/ntpd/timesyncd 상태', 'NTP 서비스 활성화', A), // 로그 시각 신뢰성
    i('CU-10', 'HIGH', '패치', '보안 패치 주기적 적용', '패치 이력과 미적용 보안 업데이트 확인', '정기 패치 계획 수립·적용', M), // 업무 영향 판단이 필요해 수동
  ] }, // Unix 끝
  WINDOWS: { label: '서버(Windows)', script: 'cert_windows_audit.ps1', usage: '관리자 PowerShell: .\\cert_windows_audit.ps1 > result.json', items: [ // Windows 서버
    i('CW-01', 'HIGH', '계정', 'Guest 계정 비활성화', 'Get-LocalUser Guest', 'Disable-LocalUser Guest', A), // 익명 접속 차단
    i('CW-02', 'HIGH', '계정', '패스워드 최소 길이 8자 이상', 'net accounts', '로컬/도메인 암호 정책 변경', A), // 추측 공격 완화
    i('CW-03', 'HIGH', '계정', '계정 잠금 임계값 5회 이하', 'net accounts', '계정 잠금 정책 설정', A), // 무차별 대입 완화
    i('CW-04', 'CRITICAL', '서비스', 'SMBv1 비활성화', 'Get-SmbServerConfiguration', 'Set-SmbServerConfiguration -EnableSMB1Protocol $false', A), // 알려진 웜 경로 차단
    i('CW-05', 'HIGH', '방화벽', 'Windows 방화벽 전체 프로필 사용', 'Get-NetFirewallProfile', '모든 프로필 Enabled 설정', A), // 호스트 방어선
    i('CW-06', 'HIGH', '원격', 'RDP 네트워크 수준 인증(NLA) 사용', 'RDP-Tcp UserAuthentication 값', 'NLA 필수 설정', A), // 인증 전 접속 차단
    i('CW-07', 'HIGH', '백신', '백신 실시간 감시 사용', 'Get-MpComputerStatus 또는 3rd party 콘솔', '실시간 감시 활성화', A), // 악성코드 차단
    i('CW-08', 'HIGH', '패치', '최근 45일 이내 보안 업데이트 적용', 'Get-HotFix 설치일', 'Windows Update 적용', A), // 알려진 취약점 제거
  ] }, // Windows 끝
  NETWORK: { label: '네트워크 장비', script: 'cert_network_audit.sh', usage: '장비 설정을 파일로 저장 후: bash cert_network_audit.sh running-config.txt > result.json', items: [ // 라우터·스위치(Cisco IOS 유사 문법)
    i('CN-01', 'CRITICAL', '접근', 'Telnet 접속 비활성(SSH만 허용)', 'line vty의 transport input', 'transport input ssh', A), // 평문 관리 접속 차단
    i('CN-02', 'HIGH', '계정', '관리자 암호 해시 저장(enable secret)', 'enable secret / enable password', 'enable secret 사용, enable password 제거', A), // 평문 암호 방지
    i('CN-03', 'MEDIUM', '계정', '설정 파일 암호 암호화', 'service password-encryption', 'service password-encryption 설정', A), // 설정 유출 시 노출 완화
    i('CN-04', 'CRITICAL', '관리', '기본 SNMP community 미사용', 'snmp-server community public/private', '삭제 후 SNMPv3 사용', A), // 기본값 악용 차단
    i('CN-05', 'MEDIUM', '로그', '원격 로그 서버 지정', 'logging host', 'logging host <서버> 설정', A), // 장비 로그 보존
    i('CN-06', 'MEDIUM', '시간', 'NTP 서버 지정', 'ntp server', 'ntp server <서버> 설정', A), // 로그 시각 일치
    i('CN-07', 'MEDIUM', '접근', '유휴 세션 자동 종료', 'exec-timeout 설정', 'exec-timeout 5 0', A), // 방치 세션 차단
    i('CN-08', 'HIGH', '정책', '관리 접속 출발지 제한(ACL)', 'vty access-class 확인', '관리망만 허용하는 ACL 적용', A), // 관리면 노출 최소화
  ] }, // 네트워크 끝
  DATABASE: { label: '데이터베이스', script: 'cert_db_audit.sh', usage: 'DB_ENGINE=mysql|postgres bash cert_db_audit.sh > result.json (접속 정보는 클라이언트 설정 파일 사용)', items: [ // MySQL·PostgreSQL 자동, 그 외 수동
    i('CD-01', 'CRITICAL', '계정', '빈 패스워드 계정 없음', '계정 테이블의 인증 문자열 확인', '패스워드 설정 또는 계정 삭제', A), // 인증 우회 차단
    i('CD-02', 'HIGH', '접근', '임의 호스트 접속 허용 계정 없음', 'MySQL host=%, PostgreSQL pg_hba 0.0.0.0/0', '접속 허용 IP 제한', A), // 외부 접근 최소화
    i('CD-03', 'HIGH', '권한', '최고 권한 계정 2개 이하', 'SUPER/superuser 계정 수', '불필요한 권한 회수', A), // 최소 권한
    i('CD-04', 'HIGH', '암호화', '전송 구간 TLS 사용', 'have_ssl / ssl 설정', 'TLS 인증서 설정 및 강제', A), // 도청 방지
    i('CD-05', 'MEDIUM', '로그', '접속 감사 로그 기록', 'general/audit log, log_connections', '접속 로그 활성화', A), // 접속 추적
    i('CD-06', 'HIGH', '암호화', '개인정보 컬럼 암호화', '개인정보 컬럼 목록과 암호화 적용 확인', '컬럼 또는 TDE 암호화 적용', M), // 데이터 의미 판단 필요
    i('CD-07', 'HIGH', '백업', '백업 및 복구 시험 실시', '백업 이력과 복구 시험 기록', '백업 주기·복구 시험 절차 수립', M), // 기록 확인 필요
  ] }, // DB 끝
  SECURITY: { label: '보안시스템', script: null, usage: '방화벽·IPS·WAF·백신관리서버 등 제품 콘솔에서 확인 후 항목별로 판정합니다.', items: [ // 제품별 차이가 커서 수동 점검
    i('CS-01', 'CRITICAL', '계정', '기본 계정·기본 패스워드 변경', '관리 콘솔 계정 목록', '기본 계정 삭제 또는 변경', M), // 기본값 악용 차단
    i('CS-02', 'HIGH', '접근', '관리 콘솔 접속 IP 제한', '관리 접근 정책', '관리망 IP만 허용', M), // 관리면 보호
    i('CS-03', 'HIGH', '인증', '관리자 다중요소 인증 사용', '관리자 인증 설정', 'MFA 적용', M), // 계정 탈취 대응
    i('CS-04', 'CRITICAL', '정책', 'Any-Any 허용 정책 없음', '방화벽 정책 목록', '필요 출발지·목적지·포트만 허용', M), // 통제 무력화 방지
    i('CS-05', 'MEDIUM', '정책', '분기별 정책 검토 기록', '검토 결재 이력', '분기 검토 절차 운영', M), // 노후 정책 제거
    i('CS-06', 'HIGH', '갱신', '시그니처·엔진 최신 유지', '업데이트 일자', '자동 업데이트 설정', M), // 신규 위협 대응
    i('CS-07', 'HIGH', '로그', '탐지·접속 로그 1년 이상 보관', '로그 보존 설정', '로그 서버 연동 및 보존기간 설정', M), // 사고 조사 근거
    i('CS-08', 'MEDIUM', '백업', '정책·설정 백업', '백업 파일과 일자', '정기 설정 백업', M), // 장애 복구
  ] }, // 보안시스템 끝
  CLOUD: { label: '클라우드 환경', script: 'cert_cloud_audit.sh', usage: '읽기 전용 AWS CLI 권한으로: bash cert_cloud_audit.sh > result.json (Azure·GCP는 수동 점검)', items: [ // AWS 자동, 타사 수동
    i('CC-01', 'CRITICAL', 'IAM', '루트 계정 MFA 사용', 'IAM 계정 요약 AccountMFAEnabled', '루트 MFA 활성화', A), // 최상위 계정 보호
    i('CC-02', 'CRITICAL', 'IAM', '루트 액세스 키 없음', 'AccountAccessKeysPresent', '루트 키 삭제', A), // 장기 자격증명 제거
    i('CC-03', 'HIGH', 'IAM', 'IAM 패스워드 정책 14자 이상', 'get-account-password-policy', '정책 강화', A), // 계정 추측 완화
    i('CC-04', 'CRITICAL', '네트워크', '22·3389 전체 공개 없음', '보안 그룹 인바운드 0.0.0.0/0', '허용 IP 제한 또는 SSM 사용', A), // 원격 접속 노출 차단
    i('CC-05', 'HIGH', '로깅', 'CloudTrail 사용', 'describe-trails', '전 리전 추적 생성', A), // 행위 추적
    i('CC-06', 'CRITICAL', '저장소', '계정 단위 S3 퍼블릭 액세스 차단', 'get-public-access-block', '4개 차단 옵션 모두 사용', A), // 데이터 공개 사고 방지
    i('CC-07', 'MEDIUM', '암호화', 'EBS 기본 암호화 사용', 'get-ebs-encryption-by-default', '기본 암호화 활성화', A), // 저장 데이터 보호
    i('CC-08', 'HIGH', '관리', '미사용 계정·키 정기 정리', '자격증명 보고서의 최근 사용일', '90일 미사용 키 비활성화', M), // 업무 판단 필요
  ] }, // 클라우드 끝
  PC: { label: '업무용 PC', script: 'cert_pc_audit.ps1', usage: '관리자 PowerShell: .\\cert_pc_audit.ps1 > result.json (macOS는 수동 점검)', items: [ // 업무용 단말
    i('CP-01', 'HIGH', '백신', '백신 실시간 감시 사용', 'Windows 보안 센터', '실시간 감시 활성화', A), // 악성코드 차단
    i('CP-02', 'HIGH', '패치', '최근 45일 이내 보안 업데이트', 'Get-HotFix', 'Windows Update 적용', A), // 취약점 제거
    i('CP-03', 'HIGH', '방화벽', 'PC 방화벽 사용', 'Get-NetFirewallProfile', '방화벽 활성화', A), // 단말 방어
    i('CP-04', 'MEDIUM', '화면', '화면보호기 10분 이하 및 암호', '화면보호기 설정', '10분 이하, 로그온 화면 표시', A), // 자리 비움 노출 방지
    i('CP-05', 'HIGH', '암호화', '시스템 디스크 암호화(BitLocker)', 'Get-BitLockerVolume', 'BitLocker 활성화', A), // 분실·도난 대비
    i('CP-06', 'HIGH', '계정', '자동 로그온 미사용', 'Winlogon AutoAdminLogon', '자동 로그온 해제', A), // 무단 사용 차단
    i('CP-07', 'MEDIUM', '공유', '불필요한 공유 폴더 없음', 'Get-SmbShare', '일반 공유 해제', A), // 정보 유출 경로 제거
    i('CP-08', 'MEDIUM', '매체', '이동식 저장매체 통제', '매체제어 정책 확인', '승인 매체만 허용', M), // 조직 정책 확인 필요
  ] }, // PC 끝
  WEB: { label: '웹 서비스', script: null, usage: '운영자가 설정과 시험 결과를 확인해 판정합니다.', items: [ // 웹 애플리케이션 수동 점검
    i('CA-01', 'CRITICAL', '입력', 'SQL·명령 삽입 방어', '점검 도구 또는 코드 검토 결과', '파라미터 바인딩과 입력 검증', M), // 대표 취약점
    i('CA-02', 'HIGH', '입력', 'XSS 방어', '출력 인코딩 확인', '출력 인코딩과 CSP 적용', M), // 스크립트 삽입 방어
    i('CA-03', 'CRITICAL', '접근', '객체 단위 권한 검사', '타 사용자 식별자 접근 시험', '서버에서 소유권 확인', M), // 타인 데이터 접근 차단
    i('CA-04', 'HIGH', '인증', '로그인 시도 제한', '반복 실패 시험', '요청 제한·잠금', M), // 무차별 대입 완화
    i('CA-05', 'HIGH', '암호화', '전 구간 HTTPS', '리다이렉트와 HSTS', 'HTTPS 강제', M), // 도청 방지
  ] }, // 웹 끝
  ETC: { label: '기타 자산', script: null, usage: '분류되지 않은 자산의 공통 기본 점검입니다.', items: [ // 어떤 자산도 점검 대상에서 빠지지 않게 하는 안전망
    i('CE-01', 'CRITICAL', '계정', '기본 계정·패스워드 변경', '관리 화면 확인', '기본값 변경', M), // 기본값 악용 차단
    i('CE-02', 'HIGH', '접근', '관리 접속 경로 제한', '접속 허용 범위 확인', '관리망 제한', M), // 노출 최소화
    i('CE-03', 'HIGH', '패치', '펌웨어·소프트웨어 최신 유지', '버전과 권고 확인', '업데이트 적용', M), // 취약점 제거
    i('CE-04', 'MEDIUM', '로그', '접속·변경 기록 보관', '로그 설정 확인', '로그 기록 활성화', M), // 추적 가능성
  ] }, // 기타 끝
}; // 카탈로그 끝

const KIND_RULES: Array<[AssetKind, RegExp]> = [ // 기존·CSV의 자유 입력 유형명을 표준 유형으로 바꾸는 규칙(위에서부터 우선)
  ['SECURITY', /security|firewall|ips|ids|waf|utm|보안|방화벽/i], // 보안장비는 네트워크 규칙보다 먼저 판별
  ['NETWORK', /network|router|switch|네트워크|라우터|스위치/i], // 네트워크 장비
  ['DATABASE', /database|\bdb\b|mysql|oracle|postgres|mssql|maria|데이터베이스/i], // 데이터베이스
  ['CLOUD', /cloud|aws|azure|gcp|kubernetes|k8s|클라우드/i], // 클라우드
  ['PC', /\bpc\b|endpoint|laptop|desktop|노트북|단말/i], // 업무 단말
  ['WEB', /^web|웹/i], // 웹 서비스
  ['WINDOWS', /windows|윈도우/i], // Windows 서버
  ['UNIX', /unix|linux|aix|solaris|hp-?ux|ubuntu|centos|rhel|rocky|리눅스|유닉스/i], // Unix 계열 서버
]; // 규칙 끝

export function normalizeKind(type: string, os = ''): AssetKind { // 자산 유형과 OS 문자열로 표준 유형 결정
  const upper = type.trim().toUpperCase(); // 대소문자와 공백 차이를 제거
  if ((ASSET_KINDS as readonly string[]).includes(upper)) return upper as AssetKind; // 이미 표준 유형이면 그대로 사용
  if (/^(server|서버)$/i.test(type.trim())) return /windows|윈도우/i.test(os) ? 'WINDOWS' : /\S/.test(os) ? 'UNIX' : 'ETC'; // 'SERVER'는 OS로 구분하고 OS를 모르면 추측하지 않는다
  return KIND_RULES.find(([, pattern]) => pattern.test(type))?.[0] ?? 'ETC'; // 규칙에 없으면 공통 점검(ETC)으로 받는다
} // 유형 정규화 끝
