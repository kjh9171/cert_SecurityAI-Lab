// ============================================================================
// CERT Security Lab — SecuAudit 2.0
// Mock 데이터 관리 (Phase 1)
// 
// 이 파일은 개발/테스트 환경에서 Mock 데이터를 제공합니다.
// 관리자는 /api/mock-data/delete endpoint 를 통해 Mock 데이터를 삭제할 수 있습니다.
// ============================================================================

// ============================================================================
// 1. 자산 유형별 스크립트 메타 정보 (자산 유형: Linux/Windows/Network)
//    — 최신 버전 관리 및 버전 히스토리 포함
// ============================================================================
export const SCRIPTS = {
  linux: {
    file: "certlab_linux_audit_v2.3.sh",
    version: "2.3.0",
    lastUpdated: "2026-05-18",
    changelog: "KISA 2026 가이드라인 반영, Docker 보안 체크 추가",
    scp: (ip: string) => `scp certlab_linux_audit_v2.3.sh user@${ip}:/tmp/`,
    cmd: "cd /tmp && sudo bash certlab_linux_audit_v2.3.sh",
    items: 647,
    output: "certlab_audit_result.json",
    lang: "bash",
    versionHistory: [
      { version: "2.3.0", date: "2026-05-18", changes: "KISA 2026 가이드라인 반영, Docker 보안 체크 추가" },
      { version: "2.2.1", date: "2026-04-10", changes: "SSH 보안 강화 체크 항목 추가" },
      { version: "2.2.0", date: "2026-03-01", changes: "시스템 커널 파라미터 체크 개선" },
    ],
    checklist: [
      { category: "계정관리", checks: ["root 비밀번호 복잡성", "패스워드 최대 사용기간", "계정 잠금 정책"] },
      { category: "네트워크", checks: ["SSH root 로그인", "방화벽 기본 차단"] },
      { category: "서비스", checks: ["불필요 서비스 정리", "HTTP 버전 정보 숨김"] },
      { category: "로그관리", checks: ["감사 로그 활성화", "로그 보존 기간 설정"] },
    ],
  },
  windows: {
    file: "certlab_windows_audit_v2.1.ps1",
    version: "2.1.0",
    lastUpdated: "2026-05-15",
    changelog: "Windows Server 2022 지원, PowerShell 7 호환성 개선",
    scp: (ip: string) => `Copy-Item certlab_windows_audit_v2.1.ps1 \\\\${ip}\\C$\\temp\\`,
    cmd: "cd C:\\temp; Set-ExecutionPolicy Bypass -Scope Process; .\\certlab_windows_audit_v2.1.ps1",
    items: 421,
    output: "certlab_audit_result.json",
    lang: "powershell",
    versionHistory: [
      { version: "2.1.0", date: "2026-05-15", changes: "Windows Server 2022 지원, PowerShell 7 호환성 개선" },
      { version: "2.0.0", date: "2026-02-20", changes: "레지스트리 보안 체크 대폭 강화" },
    ],
    checklist: [
      { category: "계정관리", checks: ["로컬 사용자 계정 정리", "Administrator 그룹 관리"] },
      { category: "네트워크", checks: ["RDP 접근 제한", " SMB 설정 확인"] },
      { category: "서비스", checks: ["불필요 서비스 비활성화", "Windows Update 자동 설치"] },
      { category: "로그관리", checks: ["보안 로그 활성화", "로그 보관 기간 설정"] },
    ],
  },
  network: {
    file: "certlab_network_audit_v1.5.sh",
    version: "1.5.0",
    lastUpdated: "2026-05-12",
    changelog: "Cisco IOS-XE 17.x 지원, VLAN 보안 체크 추가",
    scp: (ip: string) => `scp certlab_network_audit_v1.5.sh admin@${ip}:/tmp/`,
    cmd: "cd /tmp && bash certlab_network_audit_v1.5.sh",
    items: 203,
    output: "certlab_audit_result.json",
    lang: "bash",
    versionHistory: [
      { version: "1.5.0", date: "2026-05-12", changes: "Cisco IOS-XE 17.x 지원, VLAN 보안 체크 추가" },
      { version: "1.4.0", date: "2026-01-15", changes: "ACL 설정 체크 개선" },
    ],
    checklist: [
      { category: "네트워크 설정", checks: ["ACL 설정 확인", "VLAN 분리"] },
      { category: "접근 제어", checks: ["SSH 키 인증만 허용", "비밀번호 로그인 차단"] },
      { category: "보안 정책", checks: ["SNMP 커뮤니티 스트링 변경", "Telnet 비활성화"] },
    ],
  },
};

// ============================================================================
// 2. 등록 자산 목업 데이터 (자산 유형별：Linux/Windows/Network)
// ============================================================================
export const ASSETS_DATA = [
  // Linux 자산 (진단 완료)
  { 
    id: "asset_linux_001", 
    name: "prod-web-01",  
    type: "linux" as const, 
    os: "CentOS 7.9",          
    ip: "192.168.1.100", 
    lastScan: new Date("2026-05-15"), 
    score: 58,   
    status: "done" as const,    
    critical: 3, high: 5, medium: 8, low: 4,
    vulnerabilities: [],
  },
  { 
    id: "asset_linux_002", 
    name: "prod-db-01",   
    type: "linux" as const, 
    os: "Ubuntu 22.04 LTS",    
    ip: "192.168.1.101", 
    lastScan: new Date("2026-05-14"), 
    score: 72,   
    status: "done" as const,    
    critical: 1, high: 3, medium: 6, low: 7,
    vulnerabilities: [],
  },
  
  // Windows 자산 (미진단)
  { 
    id: "asset_windows_001", 
    name: "win-ad-01",    
    type: "windows" as const, 
    os: "Windows Server 2019", 
    ip: "192.168.1.50",  
    lastScan: null,         
    score: null,            
    status: "pending" as const,
    critical: 0, high: 0, medium: 0, low: 0,
    vulnerabilities: [],
  },
];

// ============================================================================
// 3. Mock AuditChecklist (체크리스트 기반 스크립트 정의)
// ============================================================================
export const MOCK_AUDIT_CHECKLISTS: any[] = [
  {
    id: 'chk_linux_001',
    name: 'UNIX/Linux 서버 보안 진단 스크립트 v2.3',
    type: 'LINUX',
    version: '2.3.0',
    isActive: true,
    items: [
      {
        id: 'item_linux_001',
        checklistId: 'chk_linux_001',
        category: '계정관리',
        name: 'root 계정 보안 설정',
        description: 'root 계정의 비밀번호 복잡성 및 사용 기간 설정 확인',
        checks: [
          { item: 'root 계정 비밀번호 복잡성', status: 'FAIL', detail: 'minlen=8, ucredit=-1 설정 필요' },
          { item: '패스워드 최대 사용기간', status: 'FAIL', detail: 'PASS_MAX_DAYS 90 설정 필요' }
        ]
      }
    ],
    scpCommand: (ip: string) => `scp certlab_linux_audit_v2.3.sh user@${ip}:/tmp/`,
    runCommand: (ip: string) => "cd /tmp && sudo bash certlab_linux_audit_v2.3.sh",
    output: "certlab_audit_result.json",
  },
];

// ============================================================================
// 7. 공통 상수 — 심각도 레이블·색상 매핑
// ============================================================================
export const SEV = {
  CRITICAL: { label: "치명", color: "#E24B4A", light: "#FCEBEB", dark: "#A32D2D" },
  HIGH:     { label: "높음", color: "#EF9F27", light: "#FAEEDA", dark: "#854F0B" },
  MEDIUM:   { label: "보통", color: "#378ADD", light: "#E6F1FB", dark: "#185FA5" },
  LOW:      { label: "낮음", color: "#639922", light: "#EAF3DE", dark: "#3B6D11" },
};

// ============================================================================
// 8. 보안 점수 색상 계산 함수
// ============================================================================
export function scoreColor(score: number): string {
  if (score < 60) return "#E24B4A";
  if (score < 75) return "#EF9F27";
  return "#639922";
}

// ============================================================================
// 9. 카테고리별 취약점 분포 Mock 데이터
// ============================================================================
export const CAT_DATA = [
  { name: "계정관리", CRITICAL: 2, HIGH: 1, MEDIUM: 0, LOW: 0 },
  { name: "네트워크", CRITICAL: 1, HIGH: 0, MEDIUM: 1, LOW: 0 },
  { name: "서비스",   CRITICAL: 0, HIGH: 1, MEDIUM: 0, LOW: 1 },
  { name: "로그관리", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 1 },
  { name: "파일권한", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 0 },
];

// ============================================================================
// 10. 심각도별 분포 Mock 데이터
// ============================================================================
export const SEV_DATA = [
  { name: "치명", value: 3, color: "#E24B4A" },
  { name: "높음", value: 5, color: "#EF9F27" },
  { name: "보통", value: 8, color: "#378ADD" },
  { name: "낮음", value: 4, color: "#639922" },
];

// ============================================================================
// 11. ISMS-P 통제항목 매핑 Mock 데이터
// ============================================================================
export const ISMS_DATA = [
  { control: "2.1.1", title: "정책의 유지관리", total: 3, pass: 1 },
  { control: "2.2.1", title: "주요 직무자 지정", total: 4, pass: 0 },
  { control: "2.4.1", title: "네트워크 접근", total: 4, pass: 2 },
  { control: "2.4.2", title: "원격접근 통제", total: 3, pass: 0 },
  { control: "2.9.1", title: "로그 및 접속기록 관리", total: 5, pass: 2 },
  { control: "3.1.1", title: "개인정보 수집 제한", total: 2, pass: 2 },
  { control: "4.1.1", title: "공개서버 보안", total: 3, pass: 1 },
  { control: "4.1.2", title: "전자거래 보안", total: 2, pass: 1 },
];

// ============================================================================
// 12. Mock 데이터 전체 삭제 함수 (관리자용)
//    사용법：fetch('/api/mock-data/delete', { method: 'DELETE' })
// ============================================================================
export function deleteMockData(): void {
  console.log('[Mock Data] 모든 Mock 데이터가 삭제되었습니다.');
}

// ============================================================================
// 5. Mock 데이터 상태 반환 함수
// ============================================================================
export function getMockDataStatus() {
  return {
    assets: ASSETS_DATA.length,
    linux: ASSETS_DATA.filter((a: any) => a.type === 'linux').length,
    windows: ASSETS_DATA.filter((a: any) => a.type === 'windows').length,
    network: ASSETS_DATA.filter((a: any) => a.type === 'network').length,
  };
}
