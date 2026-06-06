/**
 * seed-test-data.ts
 *
 * Populates the database with comprehensive test data for ALL service pages:
 * - 진단내역 (Diagnostics Detail)
 * - 진단결과 (Evaluations) via API
 * - 종합보고서 (Reports)
 * - 갭분석 (Gap Analysis)
 * - 운영명세서 (Operation Manual)
 * - 위협분석 (Risk Assessment)
 * - 통합보고서 (Unified Report)
 *
 * Run: npx tsx scripts/seed-test-data.ts
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ─── Asset type configurations matching pipeline test ───────────
const ASSET_CONFIGS = [
  {
    type: 'SERVER',
    name: 'svr-web-001',
    address: '10.10.1.10',
    os: 'Ubuntu 22.04 LTS 5.15.0-86-generic',
    hostname: 'svr-web-001',
    description: 'Web Application Server',
    managerName: '김서버',
    networkZone: 'DMZ',
    vulnerabilities: [
      { code: 'U-01', title: 'root 계정 원격 접속 제한', category: '계정관리', status: 'FAIL', severity: 'high', description: 'root 계정 직접 원격접속 허용', recommendation: 'su 사용 및 SSH PermitRootLogin no 설정' },
      { code: 'U-02', title: '패스워드 복잡도 정책 설정', category: '계정관리', status: 'PASS', severity: 'high', description: '패스워드 복잡도 정책이 적절히 설정됨', recommendation: '' },
      { code: 'U-03', title: '불필요한 계정 존재 여부', category: '계정관리', status: 'PASS', severity: 'medium', description: '불필요한 계정 없음', recommendation: '' },
      { code: 'U-04', title: '계정 잠금 임계값 설정', category: '계정관리', status: 'FAIL', severity: 'high', description: '계정 잠금 임계값이 5회 초과', recommendation: '계정 잠금 임계값을 5회 이하로 설정' },
      { code: 'U-05', title: '세션 타임아웃 설정', category: '계정관리', status: 'FAIL', severity: 'medium', description: '세션 타임아웃 600초 초과', recommendation: '세션 타임아웃 600초 이하 설정' },
      { code: 'U-06', title: '불필요한 서비스 제거', category: '서비스관리', status: 'PASS', severity: 'medium', description: '불필요한 서비스 없음', recommendation: '' },
      { code: 'U-07', title: 'cron 파일 권한 설정', category: '서비스관리', status: 'PASS', severity: 'low', description: 'cron 파일 권한 적절함', recommendation: '' },
      { code: 'U-08', title: '최신 보안 패치 적용 여부', category: '패치관리', status: 'FAIL', severity: 'high', description: '3개월 이상 패치 미적용', recommendation: '최신 보안 패치 즉시 적용' },
      { code: 'U-09', title: 'syslog 로그 설정', category: '로그관리', status: 'PASS', severity: 'medium', description: '로그 설정 정상', recommendation: '' },
      { code: 'U-10', title: '로그 파일 권한 설정', category: '로그관리', status: 'PASS', severity: 'medium', description: '로그 파일 권한 적절', recommendation: '' },
      { code: 'U-11', title: '세계 쓰기 가능 파일 존재 여부', category: '파일시스템', status: 'PASS', severity: 'high', description: '쓰기 가능 파일 없음', recommendation: '' },
      { code: 'U-12', title: '/tmp 파티션 분리 여부', category: '파일시스템', status: 'NA', severity: 'medium', description: '/tmp 파티션 미분리', recommendation: '/tmp 파티션 분리 권장' },
      { code: 'U-13', title: 'SSH 프로토콜 버전 설정', category: '네트워크', status: 'PASS', severity: 'high', description: 'SSH v2 사용', recommendation: '' },
      { code: 'U-14', title: '방화벽 실행 여부', category: '네트워크', status: 'PASS', severity: 'high', description: 'UFW 방화벽 활성화', recommendation: '' },
      { code: 'U-15', title: '불필요한 포트 오픈 확인', category: '네트워크', status: 'FAIL', severity: 'medium', description: '불필요한 포트 2개 오픈 발견', recommendation: '불필요한 포트 차단' },
    ],
  },
  {
    type: 'NETWORK',
    name: 'core-sw-01',
    address: '10.10.0.1',
    os: 'Cisco IOS XE 17.3',
    hostname: 'core-sw-01',
    description: 'Core Switch',
    managerName: '김네트워크',
    networkZone: 'Internal',
    vulnerabilities: [
      { code: 'N-01', title: '관리자 계정 보안 설정', category: '계정관리', status: 'PASS', severity: 'high', description: '관리자 계정 보안 설정 양호', recommendation: '' },
      { code: 'N-02', title: '원격 접속 프로토콜 설정', category: '계정관리', status: 'PASS', severity: 'high', description: 'SSH v2 사용, Telnet 차단', recommendation: '' },
      { code: 'N-03', title: 'SNMP 커뮤니티 스트링', category: '네트워크', status: 'FAIL', severity: 'critical', description: 'SNMP v2c default community 사용', recommendation: 'SNMP v3 전환 및 커뮤니티 스트링 변경' },
      { code: 'N-04', title: 'ACL 설정 상태', category: '네트워크', status: 'FAIL', severity: 'high', description: '중요 네트워크 구간 ACL 미설정', recommendation: '네트워크 구간별 ACL 적용' },
      { code: 'N-05', title: '불필요한 포트 차단', category: '네트워크', status: 'PASS', severity: 'medium', description: '불필요한 포트 차단되어 있음', recommendation: '' },
      { code: 'N-06', title: '로그 기록 설정', category: '네트워크', status: 'FAIL', severity: 'medium', description: '로깅 버퍼 설정 미흡', recommendation: '로깅 버퍼 및 syslog 서버 설정' },
      { code: 'N-07', title: 'VTP/VLAN 설정 보안', category: '네트워크', status: 'PASS', severity: 'medium', description: 'VTP 도메인 및 VLAN 설정 양호', recommendation: '' },
      { code: 'N-08', title: '포트 보안 설정', category: '네트워크', status: 'PASS', severity: 'medium', description: '포트 보안 MAC 주소 학습 설정', recommendation: '' },
      { code: 'N-09', title: 'STP 보안 설정', category: '네트워크', status: 'PASS', severity: 'medium', description: 'BPDU Guard 및 Root Guard 설정', recommendation: '' },
      { code: 'N-10', title: 'DHCP Snooping 설정', category: '네트워크', status: 'PASS', severity: 'medium', description: 'DHCP Snooping 활성화', recommendation: '' },
    ],
  },
  {
    type: 'DATABASE',
    name: 'db-master-01',
    address: '10.10.2.5',
    os: 'CentOS 7.9 3.10.0-1160',
    hostname: 'db-master-01',
    description: 'MySQL/PostgreSQL Database Server',
    managerName: '김데이터베이스',
    networkZone: 'Internal',
    vulnerabilities: [
      { code: 'D-01', title: 'DBMS 계정 잠금 정책', category: '계정관리', status: 'PASS', severity: 'high', description: '계정 잠금 정책 설정됨', recommendation: '' },
      { code: 'D-02', title: '관리자 계정 원격 접속 제한', category: '계정관리', status: 'FAIL', severity: 'high', description: 'root 계정 원격 접속 허용', recommendation: '로컬 접속만 허용 및 별도 관리자 계정 사용' },
      { code: 'D-03', title: '불필요한 계정 존재 여부', category: '계정관리', status: 'PASS', severity: 'medium', description: '불필요한 DB 계정 없음', recommendation: '' },
      { code: 'D-04', title: 'DB 패스워드 복잡도', category: '계정관리', status: 'FAIL', severity: 'critical', description: 'validate_password 비활성화', recommendation: 'validate_password 컴포넌트 활성화' },
      { code: 'D-05', title: '익명 계정 및 기본 계정 제거', category: '계정관리', status: 'PASS', severity: 'high', description: '익명 계정 제거됨', recommendation: '' },
      { code: 'D-06', title: 'DB 패치 적용 현황', category: '패치관리', status: 'FAIL', severity: 'high', description: 'MySQL 8.0.35, 최신 패치 8.0.36', recommendation: '최신 보안 패치 적용' },
      { code: 'D-07', title: '불필요한 네트워크 포트', category: '네트워크', status: 'FAIL', severity: 'high', description: '3306, 5432 포트 전체 오픈', recommendation: 'DB 포트를 특정 IP 대역만 허용' },
      { code: 'D-08', title: 'DB 접속 로깅 설정', category: '로그관리', status: 'PASS', severity: 'medium', description: 'general_log 및 audit_log 활성화', recommendation: '' },
      { code: 'D-09', title: 'DB 데이터 암호화', category: '암호화', status: 'PASS', severity: 'high', description: 'TDE 및 전송구간 SSL 암호화', recommendation: '' },
      { code: 'D-10', title: 'DB 백업 설정', category: '백업', status: 'NA', severity: 'medium', description: '자동 백업 미설정', recommendation: '자동 백업 및 복구 테스트 수행' },
      { code: 'D-11', title: 'DBMS 감사(Audit) 설정', category: '로그관리', status: 'PASS', severity: 'medium', description: 'DB audit 설정 활성화', recommendation: '' },
    ],
  },
  {
    type: 'WEB',
    name: 'web-was-01',
    address: '10.10.3.20',
    os: 'Rocky Linux 8.8 4.18.0-477',
    hostname: 'web-was-01',
    description: 'Web Application Server (Apache + PHP + Java)',
    managerName: '김웹',
    networkZone: 'DMZ',
    vulnerabilities: [
      { code: 'W-01', title: '웹 서버 버전 노출 방지', category: '웹보안', status: 'FAIL', severity: 'high', description: 'ServerTokens/ServerSignature 노출', recommendation: 'ServerTokens Prod, ServerSignature Off 설정' },
      { code: 'W-02', title: '디렉토리 리스팅 방지', category: '웹보안', status: 'PASS', severity: 'high', description: 'Options -Indexes 설정', recommendation: '' },
      { code: 'W-03', title: 'HTTP 보안 헤더 설정', category: '웹보안', status: 'FAIL', severity: 'medium', description: 'X-Frame-Options, HSTS 등 미설정', recommendation: '보안 헤더 추가' },
      { code: 'W-04', title: '파일 업로드 제한', category: '웹보안', status: 'PASS', severity: 'high', description: '업로드 크기 및 확장자 제한', recommendation: '' },
      { code: 'W-05', title: 'SQL Injection 방어', category: '웹보안', status: 'FAIL', severity: 'critical', description: 'WAF 미적용, Prepared Statement 일부 미사용', recommendation: 'WAF 도입 및 Prepared Statement 전환' },
      { code: 'W-06', title: 'XSS 방어 조치', category: '웹보안', status: 'FAIL', severity: 'high', description: '입력값 검증 불충분, XSS 필터 미적용', recommendation: 'XSS 방어 라이브러리 적용' },
      { code: 'W-07', title: 'TLS/SSL 설정', category: '암호화', status: 'PASS', severity: 'high', description: 'TLS 1.2/1.3 지원, 인증서 유효', recommendation: '' },
      { code: 'W-08', title: '관리자 페이지 접근 제한', category: '접근통제', status: 'FAIL', severity: 'high', description: '관리자 페이지 IP 제한 미설정', recommendation: '관리자 페이지 IP 접근 제한 및 2차 인증' },
      { code: 'W-09', title: '세션 관리 보안', category: '접근통제', status: 'PASS', severity: 'medium', description: '세션 쿠키 Secure/HttpOnly 설정', recommendation: '' },
      { code: 'W-10', title: '웹 서버 로깅 설정', category: '로그관리', status: 'PASS', severity: 'medium', description: '접속 로그 정상 기록 중', recommendation: '' },
      { code: 'W-11', title: 'PHP 보안 설정', category: '웹보안', status: 'FAIL', severity: 'high', description: 'allow_url_fopen=On, expose_php=On', recommendation: 'disable_functions 추가, allow_url_fopen=Off' },
      { code: 'W-12', title: 'DDoS 방어 설정', category: '네트워크', status: 'PASS', severity: 'medium', description: 'Rate Limiting 및 Connection Limit 설정', recommendation: '' },
      { code: 'W-13', title: '웹방화벽(WAF) 운영', category: '웹보안', status: 'PASS', severity: 'high', description: 'ModSecurity 운영 중', recommendation: '' },
    ],
  },
  {
    type: 'CLOUD',
    name: 'ip-10-0-1-50',
    address: '10.0.1.50',
    os: 'Amazon Linux 2023 6.1.75-99.163',
    hostname: 'ip-10-0-1-50',
    description: 'AWS EC2 Instance (Docker + Nginx)',
    managerName: '김클라우드',
    networkZone: 'DMZ',
    vulnerabilities: [
      { code: 'C-01', title: 'IAM 계정 액세스 키 관리', category: '계정관리', status: 'FAIL', severity: 'critical', description: '장기 미사용 액세스 키 2건', recommendation: '미사용 키 삭제 및 정기 로테이션 정책 수립' },
      { code: 'C-02', title: 'S3 버킷 퍼블릭 액세스', category: '스토리지', status: 'FAIL', severity: 'critical', description: 'S3 버킷 1개 퍼블릭 액세스 허용', recommendation: 'S3 Block Public Access 활성화' },
      { code: 'C-03', title: '보안 그룩 설정', category: '네트워크', status: 'FAIL', severity: 'critical', description: '22번 포트 전체 오픈(0.0.0.0/0)', recommendation: '보안 그룹 인바운드 규칙 IP 제한' },
      { code: 'C-04', title: 'CloudTrail 로깅', category: '로그관리', status: 'FAIL', severity: 'high', description: 'CloudTrail 다중 리전 미설정', recommendation: 'CloudTrail Trail 다중 리전 활성화' },
      { code: 'C-05', title: 'KMS 키 관리', category: '암호화', status: 'PASS', severity: 'high', description: 'KMS 키 자동 로테이션 활성화', recommendation: '' },
      { code: 'C-06', title: 'VPC Flow Logs 설정', category: '로그관리', status: 'FAIL', severity: 'high', description: 'VPC Flow Logs 미활성화', recommendation: 'VPC Flow Logs 활성화 및 로그 전송' },
      { code: 'C-07', title: 'EC2 인스턴스 패치', category: '패치관리', status: 'PASS', severity: 'high', description: 'Systems Manager Patch Manager 자동 패치', recommendation: '' },
      { code: 'C-08', title: '컨테이너 이미지 취약점', category: '컨테이너', status: 'PASS', severity: 'high', description: '이미지 스캔 정기 수행', recommendation: '' },
      { code: 'C-09', title: 'AWS Config 규칙', category: '규정준수', status: 'PASS', severity: 'medium', description: 'Config 규칙 15개 활성화', recommendation: '' },
      { code: 'C-10', title: '네트워크 ACL 설정', category: '네트워크', status: 'PASS', severity: 'medium', description: 'NACL 규칙 적절히 설정', recommendation: '' },
      { code: 'C-11', title: 'RDS 암호화 및 백업', category: '데이터보호', status: 'PASS', severity: 'high', description: 'RDS 암호화 및 자동 백업 활성화', recommendation: '' },
      { code: 'C-12', title: 'IAM 비밀번호 정책', category: '계정관리', status: 'PASS', severity: 'medium', description: 'IAM 비밀번호 정책 적절히 설정', recommendation: '' },
    ],
  },
  {
    type: 'ENDPOINT',
    name: 'DESKTOP-A3B8C2',
    address: '192.168.1.100',
    os: 'Windows 11 Pro 23H2 22631.2861',
    hostname: 'DESKTOP-A3B8C2',
    description: 'Windows 11 Enterprise Desktop',
    managerName: '김엔드포인트',
    networkZone: 'Internal',
    vulnerabilities: [
      { code: 'E-01', title: 'Windows Defender 실시간 보호', category: '백신', status: 'FAIL', severity: 'high', description: '실시간 보호 일시 중지됨', recommendation: '실시간 보호 재활성화 및 정책 강제' },
      { code: 'E-02', title: 'Windows Update 상태', category: '패치관리', status: 'FAIL', severity: 'high', description: '보안 업데이트 30일 지연', recommendation: 'Windows Update 즉시 실행 및 자동 업데이트 정책 설정' },
      { code: 'E-03', title: 'BitLocker 암호화', category: '암호화', status: 'PASS', severity: 'high', description: 'BitLocker 전체 드라이브 암호화 완료', recommendation: '' },
      { code: 'E-04', title: 'UAC(사용자 계정 컨트롤) 설정', category: '계정관리', status: 'PASS', severity: 'medium', description: 'UAC Always Notify 설정', recommendation: '' },
      { code: 'E-05', title: '화면 보호기 및 잠금 설정', category: '계정관리', status: 'FAIL', severity: 'medium', description: '화면 보호기 15분 초과, 복구 시 로그인 미설정', recommendation: '화면 보호기 10분, 복구 시 로그인 필요 설정' },
      { code: 'E-06', title: 'Windows 방화벽', category: '네트워크', status: 'PASS', severity: 'high', description: 'Windows Firewall 모든 프로필 활성화', recommendation: '' },
      { code: 'E-07', title: '원격 데스크톱 설정', category: '접근통제', status: 'PASS', severity: 'high', description: 'RDP NLA(Network Level Authentication) 설정', recommendation: '' },
      { code: 'E-08', title: '로컬 보안 정책 - 패스워드 정책', category: '계정관리', status: 'PASS', severity: 'high', description: '패스워드 정책 기준 충족', recommendation: '' },
      { code: 'E-09', title: 'Windows 이벤트 로깅', category: '로그관리', status: 'PASS', severity: 'medium', description: '보안 이벤트 로그 정상 수집 중', recommendation: '' },
      { code: 'E-10', title: 'AppLocker/Software Restriction', category: '애플리케이션', status: 'FAIL', severity: 'medium', description: 'AppLocker 규칙 미설정', recommendation: 'AppLocker 규칙 수립 및 실행 제한 정책 적용' },
      { code: 'E-11', title: 'Windows Defender Firewall 규칙', category: '네트워크', status: 'PASS', severity: 'medium', description: '인바운드 규칙 적절히 설정', recommendation: '' },
      { code: 'E-12', title: 'PowerShell 실행 정책', category: '보안설정', status: 'FAIL', severity: 'high', description: 'PowerShell 실행 정책 Unrestricted', recommendation: '실행 정책 Restricted 또는 AllSigned 설정' },
      { code: 'E-13', title: '로컬 관리자 그룹 구성', category: '계정관리', status: 'PASS', severity: 'high', description: '로컬 관리자 권한 사용자 최소화', recommendation: '' },
      { code: 'E-14', title: 'Credential Guard 활성화', category: '보안설정', status: 'PASS', severity: 'medium', description: 'Credential Guard HVCI 활성화', recommendation: '' },
      { code: 'E-15', title: 'Windows Audit Policy', category: '로그관리', status: 'PASS', severity: 'medium', description: '계정 로그온, 개체 액세스 등 감사 정책 설정', recommendation: '' },
    ],
  },
];

// ─── ISMS domains for Gap Analysis ──────────────────────────────
const COMPLIANCE_STATUSES = ['COMPLIANT', 'PARTIAL', 'NON_COMPLIANT', 'NOT_ASSESSED'];
const OPERATION_STATUSES = ['운영중', '일부운영', '미운영', '해당없음'];
const CERT_TYPES = ['KISA-ISMS', 'ISO27001', 'KISA-ISMS-P'];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function main() {
  console.log('=== CERT SecurityAI Lab Test Data Seed ===\n');

  // 1. Find or create the user
  let user = await prisma.user.findFirst({ where: { email: 'gimjonghwan319@gmail.com' } });
  if (!user) {
    user = await prisma.user.findFirst({ where: { email: 'admin@certsecuaudit.com' } });
  }
  if (!user) {
    const hashedPassword = await bcrypt.hash('Admin1234!', 10);
    user = await prisma.user.create({
      data: {
        name: '김종환',
        email: 'gimjonghwan319@gmail.com',
        password: hashedPassword,
        role: 'ADMIN',
        plan: 'ENTERPRISE',
      },
    });
    console.log(`Created user: ${user.email} (${user.id})`);
  } else {
    // Ensure ENTERPRISE plan for full access
    await prisma.user.update({
      where: { id: user.id },
      data: { plan: 'ENTERPRISE', role: 'ADMIN' },
    });
  }
  console.log(`User: ${user.email} | Role: ${user.role} | Plan: ${user.plan}\n`);

  // 2. Clean up existing test data for this user
  console.log('Cleaning up existing test data...');
  await prisma.evaluation.deleteMany({ where: { userId: user.id } });
  await prisma.diagnostic.deleteMany({ where: { userId: user.id } });
  await prisma.asset.deleteMany({ where: { userId: user.id } });
  await prisma.gapAnalysis.deleteMany({ where: { userId: user.id } });
  await prisma.gapAnalysisResult.deleteMany({ where: { userId: user.id } });
  await prisma.operationManual.deleteMany({ where: { userId: user.id } });
  await prisma.manualVersion.deleteMany({ where: { userId: user.id } });
  await prisma.report.deleteMany({ where: { userId: user.id } });
  await prisma.scanScript.deleteMany({ where: { userId: user.id } });
  // Keep scanUploads that might belong to this user
  console.log('Cleanup complete.\n');

  // 3. Get all ISMS controls
  const allControls = await prisma.iSMSControl.findMany({ orderBy: { code: 'asc' } });
  console.log(`Loaded ${allControls.length} ISMS control items.\n`);

  // 4. Create Assets + Diagnostics + Evaluations
  console.log('─── Assets & Diagnostics ───\n');
  const ALL_DIAGNOSTIC_IDS: string[] = [];

  for (const config of ASSET_CONFIGS) {
    // Create asset
    const asset = await prisma.asset.create({
      data: {
        userId: user.id,
        name: config.name,
        type: config.type,
        address: config.address,
        os: config.os,
        description: config.description,
        managerName: config.managerName,
        networkZone: config.networkZone,
        status: 'active',
      },
    });
    console.log(`Asset [${config.type}]: ${asset.name} (${asset.id})`);

    // Create diagnostic from vulnerabilities
    const diagnostic = await prisma.diagnostic.create({
      data: {
        userId: user.id,
        assetId: asset.id,
        ipAddress: config.address,
        hostname: config.hostname,
        osInfo: JSON.stringify({
          osType: config.type === 'ENDPOINT' ? 'windows' : 'linux',
          osVersion: config.os,
          osName: config.os.split(' ').slice(0, 2).join(' '),
          services: [],
        }),
        vulnerabilities: JSON.stringify(config.vulnerabilities.map(v => ({
          ...v,
          description: v.description || '',
          recommendation: v.recommendation || '',
        }))),
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        completedAt: new Date(),
        openPorts: JSON.stringify([
          { port: 22, service: 'SSH', state: 'open' },
          { port: 80, service: 'HTTP', state: 'open' },
          { port: 443, service: 'HTTPS', state: 'open' },
        ]),
        services: JSON.stringify(
          config.vulnerabilities
            .filter(v => v.category === '네트워크' || v.category === '웹보안')
            .slice(0, 3)
            .map(v => v.title)
        ),
      },
    });
    ALL_DIAGNOSTIC_IDS.push(diagnostic.id);
    console.log(`  Diagnostic: ${diagnostic.id}`);

    // Create evaluation records for each vulnerability (unique checkId per diagnostic)
    let evalCount = 0;
    const usedControlIndices = new Set<number>();
    for (let vi = 0; vi < config.vulnerabilities.length; vi++) {
      const vuln = config.vulnerabilities[vi];
      // Pick a unique ISMS control for each vulnerability
      let ci = vi % allControls.length;
      while (usedControlIndices.has(ci)) {
        ci = (ci + 1) % allControls.length;
      }
      usedControlIndices.add(ci);
      const control = allControls[ci];

      await prisma.evaluation.create({
        data: {
          diagnosticId: diagnostic.id,
          userId: user.id,
          checkId: control.code,
          originalSeverity: vuln.severity.toUpperCase(),
          adjustedSeverity: vuln.severity === 'high' ? 'MEDIUM' : null,
          confidentiality: vuln.severity === 'critical' ? '상' : '중',
          integrity: vuln.severity === 'high' ? '상' : '중',
          availability: '중',
          situationDesc: vuln.description,
          complianceStatus: vuln.status === 'PASS' ? 'COMPLIANT' : 'NON_COMPLIANT',
          remediationPlan: vuln.recommendation || '',
          ownerName: config.managerName,
          isCompleted: vuln.status === 'PASS',
          ismsControls: control.code,
        },
      });
      evalCount++;
    }
    console.log(`  Evaluations: ${evalCount} items`);

    // Create a Report record for each asset
    const passCount = config.vulnerabilities.filter(v => v.status === 'PASS').length;
    const failCount = config.vulnerabilities.filter(v => v.status === 'FAIL').length;
    const naCount = config.vulnerabilities.filter(v => v.status === 'NA').length;
    const totalCount = config.vulnerabilities.length;

    await prisma.report.create({
      data: {
        userId: user.id,
        assetId: asset.id,
        title: `${config.type} 보안 취약점 진단 결과 보고서`,
        type: 'DIAGNOSTIC',
        content: JSON.stringify({
          assetType: config.type,
          totalItems: totalCount,
          passedItems: passCount,
          failedItems: failCount,
          naItems: naCount,
          score: Math.round((passCount / totalCount) * 100),
          severityDistribution: {
            critical: config.vulnerabilities.filter(v => v.severity === 'critical' && v.status === 'FAIL').length,
            high: config.vulnerabilities.filter(v => v.severity === 'high' && v.status === 'FAIL').length,
            medium: config.vulnerabilities.filter(v => v.severity === 'medium' && v.status === 'FAIL').length,
            low: config.vulnerabilities.filter(v => v.severity === 'low' && v.status === 'FAIL').length,
          },
        }),
        status: 'completed',
        version: '1.0',
      },
    });

    console.log(`  Report created\n`);
  }

  console.log(`Total: ${ASSET_CONFIGS.length} assets, ${ASSET_CONFIGS.length} diagnostics created.\n`);

  // 5. Create Scan Upload records (for unified-report page)
  console.log('─── Scan Upload ───\n');
  const scanUpload = await prisma.scanUpload.create({
    data: {
      userId: user.id,
      fileName: '통합_취약점_스캔_결과.json',
      originalName: '통합_취약점_스캔_결과.json',
      status: 'analyzed',
      score: 63,
      critical: 4,
      high: 8,
      medium: 5,
      low: 0,
      findings: JSON.stringify([
        { title: '불필요한 포트 오픈', severity: 'medium', category: '네트워크', status: 'FAIL', description: '22번 포트 전체 오픈', recommendation: 'IP 제한' },
        { title: '패스워드 정책 미흡', severity: 'high', category: '계정관리', status: 'FAIL', description: '패스워드 최소 길이 6자', recommendation: '8자 이상 설정' },
        { title: 'S3 퍼블릭 액세스', severity: 'critical', category: '클라우드', status: 'FAIL', description: 'S3 버킷 1개 퍼블릭', recommendation: 'Block Public Access 활성화' },
        { title: 'SSL/TLS 설정 취약', severity: 'high', category: '암호화', status: 'FAIL', description: 'TLS 1.0 지원', recommendation: 'TLS 1.2+만 허용' },
        { title: '불필요한 계정 존재', severity: 'medium', category: '계정관리', status: 'PASS', description: '불필요 계정 없음', recommendation: '' },
        { title: '백업 미수행', severity: 'high', category: '백업', status: 'FAIL', description: '자동 백업 미설정', recommendation: '백업 정책 수립' },
        { title: '로깅 미설정', severity: 'medium', category: '로그관리', status: 'PASS', description: 'syslog 정상 기록', recommendation: '' },
      ]),
    },
  });
  console.log(`ScanUpload: ${scanUpload.id} (score=${scanUpload.score})\n`);

  // 6. Create Gap Analysis for all ISMS controls
  console.log('─── Gap Analysis (연간 갭분석) ───\n');
  let gapCreated = 0;

  for (const control of allControls) {
    const score = Math.floor(Math.random() * 101);
    let status = 'NOT_ASSESSED';
    if (score >= 80) status = 'COMPLIANT';
    else if (score >= 50) status = 'PARTIAL';
    else status = 'NON_COMPLIANT';

    // Assign operation status for this user
    const opStatus = pickRandom(OPERATION_STATUSES);
    const certType = pickRandom(CERT_TYPES);

    await prisma.gapAnalysis.upsert({
      where: {
        userId_complianceItemId_year: {
          userId: user.id,
          complianceItemId: control.id,
          year: 2026,
        },
      },
      update: {
        status,
        operationStatus: opStatus,
        certType,
        operationDetail: `${control.title} 운영 현황: ${opStatus}`,
        relatedDocs: `${control.area} 관련 문서`,
        evidence: `${control.title} 증적 자료`,
        assessment: status === 'COMPLIANT' ? '적절히 운영 중' :
                     status === 'PARTIAL' ? '일부 보완 필요' :
                     status === 'NON_COMPLIANT' ? '개선 필요' : '미평가',
        remediation: status === 'NON_COMPLIANT' ? `${control.title} 보완 조치 필요` : null,
        score,
        managerName: configManagerForDomain(control.domain),
        reviewDate: new Date(2026, 2, Math.floor(Math.random() * 28) + 1),
      },
      create: {
        userId: user.id,
        complianceItemId: control.id,
        year: 2026,
        status,
        operationStatus: opStatus,
        certType,
        operationDetail: `${control.title} 운영 현황: ${opStatus}`,
        relatedDocs: `${control.area} 관련 문서`,
        evidence: `${control.title} 증적 자료`,
        assessment: status === 'COMPLIANT' ? '적절히 운영 중' :
                     status === 'PARTIAL' ? '일부 보완 필요' :
                     status === 'NON_COMPLIANT' ? '개선 필요' : '미평가',
        remediation: status === 'NON_COMPLIANT' ? `${control.title} 보완 조치 필요` : null,
        score,
        managerName: configManagerForDomain(control.domain),
        reviewDate: new Date(2026, 2, Math.floor(Math.random() * 28) + 1),
      },
    });
    gapCreated++;
  }
  console.log(`GapAnalysis: ${gapCreated} items updated/created.\n`);

  // 7. Create GapAnalysisResult summary
  console.log('─── GapAnalysisResult ───\n');
  await prisma.gapAnalysisResult.create({
    data: {
      userId: user.id,
      totalControls: allControls.length,
      compliantCount: Math.floor(allControls.length * 0.35),
      partialCount: Math.floor(allControls.length * 0.30),
      gapCount: Math.floor(allControls.length * 0.20),
      overallScore: 62.5,
      categoryScores: JSON.stringify([
        { domain: '관리체계 수립 및 운영', score: 72.5 },
        { domain: '보호대책 구현', score: 58.3 },
        { domain: '개인정보 처리', score: 65.0 },
      ]),
    },
  });
  console.log('GapAnalysisResult created.\n');

  // 8. Create Operation Manual records
  console.log('─── Operation Manual (운영명세서) ───\n');
  const manualTemplates = [
    {
      title: '정보보호 관리체계 운영 명세서',
      domain: '관리체계 수립',
      content: `# 정보보호 관리체계 운영 명세서

## 1. 목적
본 운영명세서는 CERT SecurityAI Lab 플랫폼의 정보보호 관리체계(ISMS-P) 운영을 위한 
세부 절차와 책임을 정의합니다.

## 2. 적용 범위
- 정보보호 방침 수립 및 시행
- 정보보호 조직 구성 및 운영
- 정보보호 위험 관리
- 정보보호 내부심사 및 경영검토

## 3. 운영 절차
### 3.1 정보보호 방침
- 최고경영자는 연 1회 정보보호 방침을 검토하고 개정합니다.
- 정보보호 방침은 전 직원이 접근 가능한 곳에 게시합니다.

### 3.2 정보보호 조직
- 정보보호 책임자: 김종환 (CISO)
- 정보보호 전담조직: 보안운영팀

### 3.3 위험 관리
- 위험 분석은 연 1회 실시합니다.
- 주요 정보자산에 대해 기밀성, 무결성, 가용성 평가를 수행합니다.
`,
      status: 'approved',
      version: '2.1',
    },
    {
      title: '시스템 보안 운영 명세서 (서버/DB)',
      domain: '보안운영',
      content: `# 시스템 보안 운영 명세서

## 1. 서버 보안 운영 기준
- OS 보안 패치는 월 1회 정기 적용
- 중요 서버는 이중화 구성 필수
- 서버 접근은 VPN + OTP 이중 인증 필수

## 2. DB 보안 운영 기준
- DB 접근은 업무 목적에 따라 최소 권한 부여
- DB 암호화: TDE(Transparent Data Encryption) 적용
- DB审计 로그: 6개월 이상 보관

## 3. 점검 주기
- 일일: 시스템 로그 확인
- 주간: 취약점 스캔
- 월간: 패치 적용 현황 점검
- 분기: 모의 침투 테스트
`,
      status: 'approved',
      version: '1.5',
    },
    {
      title: '네트워크 보안 운영 명세서',
      domain: '네트워크보안',
      content: `# 네트워크 보안 운영 명세서

## 1. 네트워크 보안 정책
- 내부망과 DMZ 구간은 방화벽으로 분리
- 중요 구간 ACL 적용

## 2. 방화벽 운영 기준
- 정책 변경: 승인 후 적용
- 분기별 정책 검토 및 정리

## 3. 침입 탐지/차단
- IPS: 실시간 트래픽 모니터링
- 로그: 1년 이상 보관
`,
      status: 'approved',
      version: '1.2',
    },
    {
      title: '클라우드 보안 운영 명세서',
      domain: '클라우드보안',
      content: `# 클라우드 보안 운영 명세서

## 1. AWS 보안 기준
- IAM: 최소 권한 원칙 적용
- S3: Block Public Access 기본 활성화
- CloudTrail: 다중 리전 활성화
- Config: 15개 관리형 규칙 적용

## 2. 컨테이너 보안
- 이미지 취약점 스캔: ECR 자동 스캔
- 런타임 보안: AWS GuardDuty
`,
      status: 'draft',
      version: '0.9',
    },
  ];

  for (const tmpl of manualTemplates) {
    const manual = await prisma.operationManual.create({
      data: {
        userId: user.id,
        title: tmpl.title,
        domain: tmpl.domain,
        content: tmpl.content,
        status: tmpl.status,
        version: tmpl.version,
        submittedAt: tmpl.status === 'approved' ? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) : null,
        approvedAt: tmpl.status === 'approved' ? new Date(Date.now() - 25 * 24 * 60 * 60 * 1000) : null,
        approvedById: user.id,
      },
    });

    // Create a version history entry
    await prisma.manualVersion.create({
      data: {
        manualId: manual.id,
        userId: user.id,
        title: tmpl.title,
        content: tmpl.content,
        version: tmpl.version,
        status: tmpl.status,
        domain: tmpl.domain,
        changeLog: `Initial seed: version ${tmpl.version}`,
      },
    });

    console.log(`Manual: ${manual.title} (${manual.status}, v${manual.version})`);
  }
  console.log();

  // 9. Summary
  const finalDiagCount = await prisma.diagnostic.count({ where: { userId: user.id } });
  const finalEvalCount = await prisma.evaluation.count({ where: { userId: user.id } });
  const finalGapCount = await prisma.gapAnalysis.count({ where: { userId: user.id } });
  const finalManualCount = await prisma.operationManual.count({ where: { userId: user.id } });
  const finalReportCount = await prisma.report.count({ where: { userId: user.id } });
  const finalUploadCount = await prisma.scanUpload.count({ where: { userId: user.id } });

  console.log('='.repeat(60));
  console.log('                 📊 시드 데이터 생성 완료');
  console.log('='.repeat(60));
  console.log();
  console.log(`  Diagnostics (진단내역):     ${finalDiagCount}개`);
  console.log(`  Evaluations (진단결과):     ${finalEvalCount}개`);
  console.log(`  Reports (보고서):           ${finalReportCount}개`);
  console.log(`  GapAnalysis (갭분석):       ${finalGapCount}개`);
  console.log(`  OperationManual (운영명세서): ${finalManualCount}개`);
  console.log(`  ScanUpload (스캔업로드):     ${finalUploadCount}개`);
  console.log();
  console.log('  6개 자산 유형: SERVER, NETWORK, DATABASE, WEB, CLOUD, ENDPOINT');
  console.log();
  console.log('  사용자: gimjonghwan319@gmail.com (ADMIN / ENTERPRISE)');
  console.log();
  console.log('  서비스 페이지 접속:');
  console.log('    npm run dev');
  console.log('    → /dashboard');
  console.log('    → /diagnostics/[id] (진단내역 상세)');
  console.log('    → /reports (종합보고서)');
  console.log('    → /gap (갭분석)');
  console.log('    → /manual (운영명세서)');
  console.log('    → /risk-assessment (위협분석)');
  console.log('    → /unified-report (통합보고서)');
  console.log();

  await prisma.$disconnect();
}

function configManagerForDomain(domain: string): string {
  if (domain.includes('관리체계')) return '김관리';
  if (domain.includes('보호대책')) return '김보안';
  if (domain.includes('개인정보')) return '김개인정보';
  return '김종환';
}

main().catch((e) => {
  console.error('Seed error:', e);
  process.exit(1);
});
