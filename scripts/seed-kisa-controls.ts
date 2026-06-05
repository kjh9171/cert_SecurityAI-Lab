import { PrismaClient, KisaDomain } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * KISA CIIP 2026 기반 통제항목 Seed 스크립트
 *
 * - Linux Server: scripts/kisa-server-linux.sh 와 1:1 대응 (SVR-001 ~ SVR-030)
 *   ※ 기존 스크립트는 3자리 숫자 형식(KISA-SVR-001) 사용. 하위 호환성 유지.
 * - Windows Server: KISA-SVR-W-01 ~ KISA-SVR-W-64 (Windows 스크립트 작성 대기 중, 골격만)
 * - Database:      KISA-DB-01 ~ KISA-DB-26 (D-01 ~ D-26 매핑)
 * - Web:           KISA-WEB-01 ~ KISA-WEB-26 (WEB-01 ~ WEB-26 매핑)
 * - PC:            KISA-PC-01 ~ KISA-PC-18 (P-01 ~ P-18 매핑)
 * - Network:       KISA-NET-01 ~ KISA-NET-15 (KISA CIIP 2026 에는 별도 카테고리 없음, 자체 정의)
 * - Cloud:         KISA-CLD-01 ~ KISA-CLD-15 (KISA CIIP 2026 에는 별도 카테고리 없음, 자체 정의)
 *
 * 실행: npx tsx scripts/seed-kisa-controls.ts
 * idempotent: code unique 기준으로 upsert 처리되어 재실행 안전.
 */
type SeedControl = {
  code: string;
  kisaItemId: string;
  domain: KisaDomain;
  title: string;
  description?: string;
  threat?: string;
  criteriaGood?: string;
  criteriaBad?: string;
  remediation?: string;
  defaultSeverity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
};

// ── Linux Server (30 controls) ───────────────────────────────────────────
const linuxControls: SeedControl[] = [
  { code: 'KISA-SVR-001', kisaItemId: 'CUSTOM-L-01', domain: KisaDomain.SERVER_LINUX, title: 'SSH Root 로그인 제한', category: '계정관리', defaultSeverity: 'high', threat: 'root 계정 직접 SSH 로그인 허용 시 무차별 대입 공격 및 권한 상승 위험', criteriaGood: 'PermitRootLogin no 설정', criteriaBad: 'PermitRootLogin yes 또는 주석 처리', remediation: '/etc/ssh/sshd_config 에서 PermitRootLogin no 설정 후 sshd 재시작' },
  { code: 'KISA-SVR-002', kisaItemId: 'CUSTOM-L-02', domain: KisaDomain.SERVER_LINUX, title: 'SSH 비밀번호 인증 제한', category: '계정관리', defaultSeverity: 'medium', threat: '비밀번호 인증만 허용 시 키 탈취/추측 공격에 취약', criteriaGood: 'PasswordAuthentication no 및 공개키 인증 사용', criteriaBad: 'PasswordAuthentication yes', remediation: '공개키 인증 활성화 후 PasswordAuthentication no 설정' },
  { code: 'KISA-SVR-003', kisaItemId: 'CUSTOM-L-03', domain: KisaDomain.SERVER_LINUX, title: 'SSH 프로토콜 버전 2 사용', category: '네트워크보안', defaultSeverity: 'critical', threat: 'SSH v1 프로토콜은 중간자 공격 및 약한 암호화 알고리즘 사용', criteriaGood: 'Protocol 2 설정', criteriaBad: 'Protocol 1 또는 미설정 (기본값이 1인 구버전)', remediation: '/etc/ssh/sshd_config 에서 Protocol 2 명시' },
  { code: 'KISA-SVR-004', kisaItemId: 'CUSTOM-L-04', domain: KisaDomain.SERVER_LINUX, title: 'SSH 빈 패스워드 로그인 금지', category: '계정관리', defaultSeverity: 'critical', threat: '빈 패스워드 계정으로 원격 접속 가능 시 비인가 접근', criteriaGood: 'PermitEmptyPasswords no 설정', criteriaBad: 'PermitEmptyPasswords yes', remediation: '/etc/ssh/sshd_config 에서 PermitEmptyPasswords no 설정' },
  { code: 'KISA-SVR-005', kisaItemId: 'CUSTOM-L-05', domain: KisaDomain.SERVER_LINUX, title: '비밀번호 최소 길이 8자 이상', category: '계정관리', defaultSeverity: 'high', threat: '짧은 비밀번호는 무차별 대입 공격에 취약', criteriaGood: 'minlen >= 8 (또는 PASS_MIN_LEN 8 이상)', criteriaBad: 'minlen < 8', remediation: '/etc/security/pwquality.conf 의 minlen 을 8 이상으로 설정' },
  { code: 'KISA-SVR-006', kisaItemId: 'CUSTOM-L-06', domain: KisaDomain.SERVER_LINUX, title: '비밀번호 최대 사용 기간 90일 이하', category: '계정관리', defaultSeverity: 'high', threat: '장기간 동일 비밀번호 사용 시 유출 위험 증가', criteriaGood: 'PASS_MAX_DAYS <= 90', criteriaBad: 'PASS_MAX_DAYS > 90 또는 99999 (무제한)', remediation: '/etc/login.defs 의 PASS_MAX_DAYS 를 90 이하로 설정' },
  { code: 'KISA-SVR-007', kisaItemId: 'CUSTOM-L-07', domain: KisaDomain.SERVER_LINUX, title: '비밀번호 최소 사용 기간', category: '계정관리', defaultSeverity: 'medium', threat: '즉시 비밀번호 변경을 통한 재사용 공격 가능', criteriaGood: 'PASS_MIN_DAYS >= 1', criteriaBad: 'PASS_MIN_DAYS 0', remediation: '/etc/login.defs 의 PASS_MIN_DAYS 를 1 이상으로 설정' },
  { code: 'KISA-SVR-008', kisaItemId: 'CUSTOM-L-08', domain: KisaDomain.SERVER_LINUX, title: '/etc/passwd 파일 권한', category: '파일관리', defaultSeverity: 'high', threat: 'passwd 파일 위변조 시 권한 상승 위험', criteriaGood: '/etc/passwd 권한 644 이하', criteriaBad: '권한 644 초과 또는 소유자 root 외', remediation: 'chown root:root /etc/passwd && chmod 644 /etc/passwd' },
  { code: 'KISA-SVR-009', kisaItemId: 'CUSTOM-L-09', domain: KisaDomain.SERVER_LINUX, title: '/etc/shadow 파일 권한', category: '파일관리', defaultSeverity: 'critical', threat: 'shadow 파일 유출 시 모든 계정의 해시된 비밀번호 노출', criteriaGood: '소유자 root, 권한 640 이하', criteriaBad: '권한 640 초과 또는 shadow 그룹 외 읽기 가능', remediation: 'chown root:shadow /etc/shadow && chmod 640 /etc/shadow' },
  { code: 'KISA-SVR-010', kisaItemId: 'CUSTOM-L-10', domain: KisaDomain.SERVER_LINUX, title: '/etc/group 파일 권한', category: '파일관리', defaultSeverity: 'medium', threat: 'group 파일 위변조 시 권한 상승 위험', criteriaGood: '소유자 root, 권한 644', criteriaBad: '권한 644 초과', remediation: 'chown root:root /etc/group && chmod 644 /etc/group' },
  { code: 'KISA-SVR-011', kisaItemId: 'CUSTOM-L-11', domain: KisaDomain.SERVER_LINUX, title: '방화벽 활성화', category: '네트워크보안', defaultSeverity: 'high', threat: '방화벽 미사용 시 불필요한 포트 노출', criteriaGood: 'ufw/firewalld/nftables/iptables 중 하나 동작 중', criteriaBad: '모든 방화벽 비활성', remediation: 'ufw enable 또는 systemctl enable --now firewalld' },
  { code: 'KISA-SVR-012', kisaItemId: 'CUSTOM-L-12', domain: KisaDomain.SERVER_LINUX, title: 'ASLR 활성화', category: '시스템보안', defaultSeverity: 'high', threat: 'ASLR 비활성 시 메모리 취약점 익스플로잇 용이', criteriaGood: 'kernel.randomize_va_space = 2', criteriaBad: 'randomize_va_space = 0', remediation: 'sysctl -w kernel.randomize_va_space=2 및 /etc/sysctl.conf 영구 설정' },
  { code: 'KISA-SVR-013', kisaItemId: 'CUSTOM-L-13', domain: KisaDomain.SERVER_LINUX, title: 'SYN Flood 보호', category: '네트워크보안', defaultSeverity: 'high', threat: 'SYN Flood 공격 시 서비스 거부', criteriaGood: 'net.ipv4.tcp_syncookies = 1', criteriaBad: 'tcp_syncookies = 0', remediation: 'sysctl -w net.ipv4.tcp_syncookies=1' },
  { code: 'KISA-SVR-014', kisaItemId: 'CUSTOM-L-14', domain: KisaDomain.SERVER_LINUX, title: 'IP 포워딩 비활성화', category: '네트워크보안', defaultSeverity: 'high', threat: '서버에서 IP 포워딩 활성화 시 라우터로 오용 가능', criteriaGood: 'net.ipv4.ip_forward = 0 (라우터 역할이 아닌 경우)', criteriaBad: 'ip_forward = 1', remediation: 'sysctl -w net.ipv4.ip_forward=0' },
  { code: 'KISA-SVR-015', kisaItemId: 'CUSTOM-L-15', domain: KisaDomain.SERVER_LINUX, title: 'ICMP Redirect 비활성화', category: '네트워크보안', defaultSeverity: 'medium', threat: 'ICMP redirect 수용 시 경로 조작 공격', criteriaGood: 'net.ipv4.conf.all.accept_redirects = 0', criteriaBad: 'accept_redirects = 1', remediation: 'sysctl -w net.ipv4.conf.all.accept_redirects=0' },
  { code: 'KISA-SVR-016', kisaItemId: 'CUSTOM-L-16', domain: KisaDomain.SERVER_LINUX, title: '로그 수집 데몬 동작', category: '로그관리', defaultSeverity: 'high', threat: '로그 미수집 시 침해사고 추적 불가', criteriaGood: 'rsyslog 또는 syslog-ng 또는 journald 동작 중', criteriaBad: '모든 로그 데몬 중지', remediation: 'systemctl enable --now rsyslog' },
  { code: 'KISA-SVR-017', kisaItemId: 'CUSTOM-L-17', domain: KisaDomain.SERVER_LINUX, title: 'cron/at 권한 제한', category: '계정관리', defaultSeverity: 'medium', threat: 'cron 디렉토리 권한 미흡 시 비인가 사용자 작업 등록', criteriaGood: 'crontab 명령 root 전용 또는 cron.allow 사용', criteriaBad: '일반 사용자가 crontab 사용 가능', remediation: '/etc/cron.allow 및 /etc/at.allow 에 허용 사용자만 등록' },
  { code: 'KISA-SVR-018', kisaItemId: 'CUSTOM-L-18', domain: KisaDomain.SERVER_LINUX, title: '불필요한 서비스 비활성화', category: '시스템보안', defaultSeverity: 'medium', threat: '불필요 서비스 활성화 시 공격 표면 증가', criteriaGood: 'telemetry, debug 등 불필요 서비스 비활성', criteriaBad: 'telemetry 등 불필요 서비스 enabled', remediation: 'systemctl disable --now <service>' },
  { code: 'KISA-SVR-019', kisaItemId: 'CUSTOM-L-19', domain: KisaDomain.SERVER_LINUX, title: 'USB Storage 비활성화', category: '시스템보안', defaultSeverity: 'medium', threat: 'USB 저장장치 무제한 사용 시 데이터 유출/악성코드 반입', criteriaGood: 'usb-storage 모듈 blacklist 또는 install usb-storage /bin/false', criteriaBad: 'usb-storage 모듈 사용 가능', remediation: 'echo "install usb-storage /bin/false" > /etc/modprobe.d/disable-usb-storage.conf' },
  { code: 'KISA-SVR-020', kisaItemId: 'CUSTOM-L-20', domain: KisaDomain.SERVER_LINUX, title: 'NTP 동기화', category: '시스템보안', defaultSeverity: 'medium', threat: '시계 부정합 시 로그 상관분석 및 인증서 검증 실패', criteriaGood: 'chrony 또는 systemd-timesyncd 동작 및 NTP 서버 동기화', criteriaBad: 'NTP 미동기화', remediation: 'systemctl enable --now chronyd 또는 timedatectl set-ntp true' },
  { code: 'KISA-SVR-021', kisaItemId: 'CUSTOM-L-21', domain: KisaDomain.SERVER_LINUX, title: '파일 무결성 검사 도구', category: '파일관리', defaultSeverity: 'high', threat: '핵심 바이너리/설정 파일 위변조 탐지 불가', criteriaGood: 'AIDE/Tripwire/Samhain 등 설치 및 초기 DB 생성', criteriaBad: '무결성 검사 도구 미설치', remediation: 'apt install aide 또는 yum install aide, aide --init' },
  { code: 'KISA-SVR-022', kisaItemId: 'CUSTOM-L-22', domain: KisaDomain.SERVER_LINUX, title: 'SUID/SGID 파일 감사', category: '파일관리', defaultSeverity: 'medium', threat: '불필요한 SUID/SGID 파일이 권한 상승 경로로 악용', criteriaGood: 'SUID/SGID 파일 목록 주기적 감사', criteriaBad: 'SUID/SGID 파일 미점검', remediation: 'find / -perm /6000 -type f 로 목록화 및 불필요 파일 chmod u-s,g-s' },
  { code: 'KISA-SVR-023', kisaItemId: 'CUSTOM-L-23', domain: KisaDomain.SERVER_LINUX, title: 'World-writable 파일 제한', category: '파일관리', defaultSeverity: 'high', threat: 'world-writable 파일/디렉토리로 임의 사용자 파일 변경', criteriaGood: 'world-writable 파일 없음 또는 sticky bit 설정', criteriaBad: 'world-writable 파일/디렉토리 존재', remediation: 'chmod o-w <file> 또는 sticky bit 설정' },
  { code: 'KISA-SVR-024', kisaItemId: 'CUSTOM-L-24', domain: KisaDomain.SERVER_LINUX, title: 'root UID 0 중복 금지', category: '계정관리', defaultSeverity: 'critical', threat: 'UID 0 계정 중복 시 비인가 root 권한 부여', criteriaGood: '/etc/passwd 에서 root(UID 0) 유일', criteriaBad: 'root 외 UID 0 계정 존재', remediation: '중복 UID 0 계정 제거 또는 UID 변경' },
  { code: 'KISA-SVR-025', kisaItemId: 'CUSTOM-L-25', domain: KisaDomain.SERVER_LINUX, title: '보안 패치 적용', category: '패치관리', defaultSeverity: 'high', threat: '보안 패치 미적용 시 알려진 취약점 노출', criteriaGood: 'apt upgrade / yum update 주기 적용, 보안 업데이트 30일 이내', criteriaBad: '보안 업데이트 90일 이상 미적용', remediation: 'unattended-upgrades 설정 또는 주기적 yum update' },
  { code: 'KISA-SVR-026', kisaItemId: 'CUSTOM-L-26', domain: KisaDomain.SERVER_LINUX, title: '핵심 프로세스 동작', category: '시스템보안', defaultSeverity: 'high', threat: 'sshd, cron 등 핵심 데몬 미동작 시 서비스 중단', criteriaGood: 'sshd, cron, rsyslog 등 핵심 데몬 active', criteriaBad: '핵심 데몬 inactive/failed', remediation: 'systemctl status <service> 로 확인 및 재시작' },
  { code: 'KISA-SVR-027', kisaItemId: 'CUSTOM-L-27', domain: KisaDomain.SERVER_LINUX, title: '불필요한 NFS/SMB 비활성화', category: '네트워크보안', defaultSeverity: 'medium', threat: 'NFS/SMB 서비스가 불필요하게 활성화 시 파일 공유 노출', criteriaGood: 'nfs-server, smb 서비스 비활성 (파일 서버가 아닌 경우)', criteriaBad: 'nfs-server/smb enabled 및 동작', remediation: 'systemctl disable --now nfs-server smb' },
  { code: 'KISA-SVR-028', kisaItemId: 'CUSTOM-L-28', domain: KisaDomain.SERVER_LINUX, title: 'SNMP 기본 커뮤니티 변경', category: '계정관리', defaultSeverity: 'high', threat: 'SNMP 기본 커뮤니티(public/private) 사용 시 정보 유출', criteriaGood: 'community string 이 public/private 가 아닌 복잡한 값', criteriaBad: 'community "public" 또는 "private"', remediation: '/etc/snmp/snmpd.conf 의 com2sec/community 변경' },
  { code: 'KISA-SVR-029', kisaItemId: 'CUSTOM-L-29', domain: KisaDomain.SERVER_LINUX, title: 'Core Dump 제한', category: '시스템보안', defaultSeverity: 'low', threat: 'core dump 활성화 시 메모리 내 민감정보 평문 저장', criteriaGood: 'ulimit -c 0 또는 systemd 의 LimitCORE=0', criteriaBad: 'ulimit -c unlimited', remediation: '/etc/security/limits.conf 에 * hard core 0' },
  { code: 'KISA-SVR-030', kisaItemId: 'CUSTOM-L-30', domain: KisaDomain.SERVER_LINUX, title: '패스워드 복잡도', category: '계정관리', defaultSeverity: 'medium', threat: '단순 비밀번호 사용 시 추측/사전 공격 취약', criteriaGood: 'dcredit/ucredit/lcredit/ocredit >= 1 (영문 대소문자/숫자/특수문자 중 3종 이상)', criteriaBad: '복잡도 정책 미설정', remediation: 'pwquality.conf 에 minclass=3 또는 d/u/l/ocredit 설정' },
];

// ── Windows Server (30 controls — skeleton, W-01~W-64 전체는 백그라운드 작업 완료 후 확장) ──
const windowsControls: SeedControl[] = Array.from({ length: 30 }, (_, i) => {
  const n = (i + 1).toString().padStart(2, '0');
  return {
    code: `KISA-SVR-W-${n}`,
    kisaItemId: `W-${n}`,
    domain: KisaDomain.SERVER_WINDOWS,
    title: `Windows Server 점검항목 W-${n}`,
    description: '상세 설명은 scripts/kisa-server-windows.ps1 작성 완료 후 보강',
    defaultSeverity: 'medium' as const,
    category: '계정관리',
  };
});

// ── Database (26 controls — D-01~D-26 매핑, 4개 DBMS 공통) ──
const dbControls: SeedControl[] = Array.from({ length: 26 }, (_, i) => {
  const n = (i + 1).toString().padStart(2, '0');
  return {
    code: `KISA-DB-${n}`,
    kisaItemId: `D-${n}`,
    domain: KisaDomain.DATABASE,
    title: `DBMS 점검항목 D-${n}`,
    description: '상세 설명은 scripts/kisa-database.sh 작성 완료 후 보강',
    defaultSeverity: 'medium' as const,
    category: '계정관리',
  };
});

// ── Web Server (26 controls — WEB-01~WEB-26 매핑, 3개 웹서버 공통) ──
const webControls: SeedControl[] = Array.from({ length: 26 }, (_, i) => {
  const n = (i + 1).toString().padStart(2, '0');
  return {
    code: `KISA-WEB-${n}`,
    kisaItemId: `WEB-${n}`,
    domain: KisaDomain.WEB,
    title: `웹서버 점검항목 WEB-${n}`,
    description: '상세 설명은 scripts/kisa-web.sh 작성 완료 후 보강',
    defaultSeverity: 'medium' as const,
    category: '서비스관리',
  };
});

// ── PC (18 controls — P-01~P-18 매핑) ──
const pcControls: SeedControl[] = Array.from({ length: 18 }, (_, i) => {
  const n = (i + 1).toString().padStart(2, '0');
  return {
    code: `KISA-PC-${n}`,
    kisaItemId: `P-${n}`,
    domain: KisaDomain.PC,
    title: `PC 점검항목 P-${n}`,
    description: '상세 설명은 scripts/kisa-pc.sh 작성 완료 후 보강',
    defaultSeverity: 'medium' as const,
    category: '계정관리',
  };
});

// ── Network (15 controls — KISA CIIP 2026 에는 별도 카테고리 없음, 자체 정의) ──
const networkControls: SeedControl[] = Array.from({ length: 15 }, (_, i) => {
  const n = (i + 1).toString().padStart(2, '0');
  return {
    code: `KISA-NET-${n}`,
    kisaItemId: `CUSTOM-NET-${n}`,
    domain: KisaDomain.NETWORK,
    title: `네트워크 점검항목 NET-${n}`,
    description: 'KISA CIIP 2026 에는 별도 네트워크 카테고리가 없으므로 Unix서버 U-49~66 (SNMP/FTP/Telnet/DNS 등) 및 일반 네트워크 보안 권고 기반',
    defaultSeverity: 'medium' as const,
    category: '네트워크보안',
  };
});

// ── Cloud (15 controls — KISA CIIP 2026 에는 별도 카테고리 없음, 자체 정의) ──
const cloudControls: SeedControl[] = Array.from({ length: 15 }, (_, i) => {
  const n = (i + 1).toString().padStart(2, '0');
  return {
    code: `KISA-CLD-${n}`,
    kisaItemId: `CUSTOM-CLD-${n}`,
    domain: KisaDomain.CLOUD,
    title: `클라우드 점검항목 CLD-${n}`,
    description: 'CIS AWS/Azure/GCP Benchmark 기반 — KISA CIIP 2026 에는 별도 클라우드 카테고리가 없음',
    defaultSeverity: 'medium' as const,
    category: '클라우드보안',
  };
});

const allControls: SeedControl[] = [
  ...linuxControls,
  ...windowsControls,
  ...dbControls,
  ...webControls,
  ...pcControls,
  ...networkControls,
  ...cloudControls,
];

async function main() {
  console.log(`[KISA Seed] 시작: ${allControls.length}개 통제항목 upsert`);

  let created = 0;
  let updated = 0;
  for (const c of allControls) {
    const existing = await prisma.kisaControl.findUnique({ where: { code: c.code } });
    if (existing) {
      await prisma.kisaControl.update({ where: { code: c.code }, data: c });
      updated++;
    } else {
      await prisma.kisaControl.create({ data: c });
      created++;
    }
  }

  console.log(`[KISA Seed] 완료: ${created}개 신규 생성, ${updated}개 업데이트, 합계 ${allControls.length}개`);
  console.log(`  - SERVER_LINUX:  ${linuxControls.length}`);
  console.log(`  - SERVER_WINDOWS:${windowsControls.length}`);
  console.log(`  - DATABASE:      ${dbControls.length}`);
  console.log(`  - WEB:           ${webControls.length}`);
  console.log(`  - PC:            ${pcControls.length}`);
  console.log(`  - NETWORK:       ${networkControls.length}`);
  console.log(`  - CLOUD:         ${cloudControls.length}`);
}

main()
  .catch((e) => {
    console.error('[KISA Seed] 실패:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
