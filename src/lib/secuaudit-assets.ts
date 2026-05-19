// ============================================================
// CERT Security Lab — SecuAudit 자산 및 스크립트 데이터
// secuaudit_ux_20260518.jsx 에서 사용하던 데이터를 서버 사이드로 이동
// ============================================================

// ─────────────────────────────────────────────
// 1. 심각도 레이블·색상 매핑
// ─────────────────────────────────────────────
export const SEV = {
  CRITICAL: { label: '치명', color: '#E24B4A', light: '#FCEBEB', dark: '#A32D2D' },
  HIGH: { label: '높음', color: '#EF9F27', light: '#FAEEDA', dark: '#854F0B' },
  MEDIUM: { label: '보통', color: '#378ADD', light: '#E6F1FB', dark: '#185FA5' },
  LOW: { label: '낮음', color: '#639922', light: '#EAF3DE', dark: '#3B6D11' },
} as const;

// ─────────────────────────────────────────────
// 2. 자산 유형별 스크립트 메타 정보
//    — Linux·Windows·Network 각각 별도 스크립트 제공
// ─────────────────────────────────────────────
export const SCRIPTS = {
  linux: { 
    file: 'certlab_linux_audit_v2.3.sh', 
    scp: (ip: string) => `scp certlab_linux_audit_v2.3.sh user@${ip}:/tmp/`, 
    cmd: "cd /tmp && sudo bash certlab_linux_audit_v2.3.sh", 
    items: 647, 
    output: 'certlab_audit_result.json' 
  },
  windows: { 
    file: 'certlab_windows_audit_v2.1.ps1', 
    scp: (ip: string) => `Copy-Item certlab_windows_audit_v2.1.ps1 \\\\${ip}\\C$\\temp\\`, 
    cmd: "cd C:\\temp; Set-ExecutionPolicy Bypass -Scope Process; .\\certlab_windows_audit_v2.1.ps1", 
    items: 421, 
    output: 'certlab_audit_result.json' 
  },
  network: { 
    file: 'certlab_network_audit_v1.5.sh', 
    scp: (ip: string) => `scp certlab_network_audit_v1.5.sh admin@${ip}:/tmp/`, 
    cmd: "cd /tmp && bash certlab_network_audit_v1.5.sh", 
    items: 203, 
    output: 'certlab_audit_result.json' 
  },
} as const;

// ─────────────────────────────────────────────
// 3. 등록 자산 목업 데이터 (Initial Demo Data)
// ─────────────────────────────────────────────
export const ASSETS_DATA = [
  { id: 1, name: 'prod-web-01', type: 'linux' as const, os: 'CentOS 7.9', ip: '192.168.1.100', lastScan: '2026-05-15', score: 58, status: 'done' as const, critical: 3, high: 5, medium: 8, low: 4 },
  { id: 2, name: 'prod-db-01', type: 'linux' as const, os: 'Ubuntu 22.04 LTS', ip: '192.168.1.101', lastScan: '2026-05-14', score: 72, status: 'done' as const, critical: 1, high: 3, medium: 6, low: 7 },
  { id: 3, name: 'win-ad-01', type: 'windows' as const, os: 'Windows Server 2019', ip: '192.168.1.50', lastScan: null, score: null, status: 'pending' as const, critical: 0, high: 0, medium: 0, low: 0 },
];

// ─────────────────────────────────────────────
// 4. 취약점 상세 목업 (prod-web-01 기준)
// ─────────────────────────────────────────────
export const VULNS = [
  { id: 'LNX-ACCT-001', category: '계정관리', severity: 'CRITICAL', item: 'root 계정 비밀번호 복잡성 미흡', isms: '2.2.1', status: '미조치' as const, fix: 'minlen=8, ucredit=-1 설정' },
  { id: 'LNX-NET-003', category: '네트워크', severity: 'CRITICAL', item: 'SSH root 로그인 허용', isms: '2.4.2', status: '미조치' as const, fix: 'PermitRootLogin no 설정' },
  { id: 'LNX-ACCT-004', category: '계정관리', severity: 'CRITICAL', item: '패스워드 최대 사용기간 미설정', isms: '2.2.1', status: '미조치' as const, fix: 'PASS_MAX_DAYS 90 설정' },
  { id: 'LNX-SERV-001', category: '서비스', severity: 'HIGH', item: '불필요 서비스 실행 (telnet·ftp)', isms: '4.1.1', status: '미조치' as const, fix: 'systemctl disable telnet vsftpd' },
  { id: 'LNX-ACCT-003', category: '계정관리', severity: 'HIGH', item: '계정 잠금 정책 미설정', isms: '2.1.1', status: '미조치' as const, fix: 'pam_faillock 모듈 설정' },
  { id: 'LNX-LOG-002', category: '로그관리', severity: 'MEDIUM', item: '감사 로그 (auditd) 미설정', isms: '2.9.1', status: '미조치' as const, fix: 'auditd 서비스 활성화 및 규칙 설정' },
  { id: 'LNX-FILE-001', category: '파일권한', severity: 'MEDIUM', item: '/etc/shadow 권한 과다 (644)', isms: '3.1.1', status: '조치완료' as const, fix: 'chmod 000 /etc/shadow' },
  { id: 'LNX-NET-001', category: '네트워크', severity: 'MEDIUM', item: '방화벽 기본 차단 정책 미설정', isms: '2.4.1', status: '미조치' as const, fix: 'iptables -P INPUT DROP' },
  { id: 'LNX-SERV-003', category: '서비스', severity: 'LOW', item: 'HTTP 서버 버전 정보 노출', isms: '4.1.2', status: '조치완료' as const, fix: 'ServerTokens Prod 설정' },
  { id: 'LNX-LOG-001', category: '로그관리', severity: 'LOW', item: '로그 보존 기간 미흡 (7 일)', isms: '2.9.1', status: '미조치' as const, fix: 'logrotate 보존기간 90 일로 변경' },
];

// ─────────────────────────────────────────────
// 5. 카테고리별 취약점 분포 (차트용)
// ─────────────────────────────────────────────
export const CAT_DATA = [
  { name: '계정관리', CRITICAL: 2, HIGH: 1, MEDIUM: 0, LOW: 0 },
  { name: '네트워크', CRITICAL: 1, HIGH: 0, MEDIUM: 1, LOW: 0 },
  { name: '서비스', CRITICAL: 0, HIGH: 1, MEDIUM: 0, LOW: 1 },
  { name: '로그관리', CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 1 },
  { name: '파일권한', CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 0 },
];

// ─────────────────────────────────────────────
// 6. 심각도 분포 (도넛 차트용)
// ─────────────────────────────────────────────
export const SEV_DATA = [
  { name: '치명', value: 3, color: '#E24B4A' },
  { name: '높음', value: 5, color: '#EF9F27' },
  { name: '보통', value: 8, color: '#378ADD' },
  { name: '낮음', value: 4, color: '#639922' },
];

// ─────────────────────────────────────────────
// 7. ISMS-P 통제항목 — 보고서 탭용 집계 데이터
// ─────────────────────────────────────────────
export const ISMS_SUMMARY = [
  { control: '2.1.1', title: '정책의 유지관리', total: 3, pass: 1 },
  { control: '2.2.1', title: '주요 직무자 지정', total: 4, pass: 0 },
  { control: '2.4.1', title: '네트워크 접근', total: 4, pass: 2 },
  { control: '2.4.2', title: '원격접근 통제', total: 3, pass: 0 },
  { control: '2.9.1', title: '로그 및 접속기록 관리', total: 5, pass: 2 },
  { control: '3.1.1', title: '개인정보 수집 제한', total: 2, pass: 2 },
  { control: '4.1.1', title: '공개서버 보안', total: 3, pass: 1 },
  { control: '4.1.2', title: '전자거래 보안', total: 2, pass: 1 },
];

// ─────────────────────────────────────────────
// 8. ISMS-P 운영명세서 — 통제항목 마스터 데이터
//    Excel 시트의 분야→그룹→항목 3 계층 구조를 그대로 반영
// ─────────────────────────────────────────────
export const ISMS_CONTROLS = [
  {
    domain: '1. 관리체계 수립 및 운영',
    groups: [
      {
        group: '1.1. 관리체계 기반 마련',
        items: [
          { id: '1.1.1', title: '경영진의 참여', detail: '최고경영자는 정보보호 및 개인정보보호 관리체계의 수립과 운영활동 전반에 경영진의 참여와 의사결정을 통하여 그 활동을 이행하고, 독려할 수 있도록 적극적으로 참여하여야 한다.' },
          { id: '1.1.2', title: '최고책임자의 지정', detail: '최고경영자는 정보보호 업무를 총괄하는 정보보호 최고책임자와 개인정보보호 업무를 총괄하는 개인정보보호 최고책임자를 예산·인력 등 자원을 할당할 수 있는 임원급으로 지정하여야 한다.' },
          { id: '1.1.3', title: '조직 구성', detail: '최고경영자는 정보보호와 개인정보보호의 효과적 구현을 위한 실무조직, 조직 전반에 걸친 정보보호와 개인정보보호 관련 의사소통 및 효율적 추진을 위한 협의체 등을 구성하고 운영하여야 한다.' },
          { id: '1.1.4', title: '범위 설정', detail: '조직의 핵심 서비스와 개인정보 처리 현황 등을 고려하여 관리체계 범위를 설정하고, 관련된 서비스를 비롯하여 개인정보 처리 업무와 조직, 자산, 물리적 위치 등을 문서화하여야 한다.' },
          { id: '1.1.5', title: '정책 수립', detail: '정보보호와 개인정보보호 정책 및 시행문서를 수립·정비하고, 이때 조직의 정보보호와 개인정보보호 활동 전반을 위한 방향과 목적을 제시하여야 한다.' },
          { id: '1.1.6', title: '자원 할당', detail: '최고경영자는 정보보호와 개인정보보호 분야별 전문성을 갖춘 인력을 확보하고, 관련 예산 확보 및 효과적 집행을 위하여 최소 필요한 자원을 할당하여야 한다.' },
        ],
      },
      {
        group: '1.2. 위험 관리',
        items: [
          { id: '1.2.1', title: '정보자산 식별', detail: '조직의 업무특성에 따라 정보자산 분류기준을 수립하여 관리체계 범위 내 모든 정보자산을 식별·분류하고, 중요도를 산정한 후 그 목록을 최신으로 관리하여야 한다.' },
          { id: '1.2.2', title: '현황 및 흐름분석', detail: '관리체계 전 영역에 대한 정보서비스 및 개인정보 처리 현황을 분석하고 업무 절차와 흐름을 파악하여 문서화하여야 한다.' },
          { id: '1.2.3', title: '위험 평가', detail: '조직의 대내외 환경분석을 통해 유형별 위험분석을 수집하고 조직에 적합한 위험 평가 방법을 선정하여 관리체계 전 영역에 대한 위험을 주기적으로 평가하여야 한다.' },
          { id: '1.2.4', title: '보호대책 선정', detail: '위험 평가 결과에 따라 식별된 위험을 처리하기 위하여 조직에 적합한 보호대책을 선정하고, 보호대책의 우선순위와 일정·담당자 등을 포함한 이행계획을 수립하여야 한다.' },
        ],
      },
      {
        group: '1.3. 관리체계 운영',
        items: [
          { id: '1.3.1', title: '보호대책 구현', detail: '선정한 보호대책은 이행계획에 따라 효과적으로 구현하고, 경영진은 이행결과의 정확성과 효과성 여부를 확인하여야 한다.' },
          { id: '1.3.2', title: '보호대책 공유', detail: '보호대책의 실제 운영 또는 시행할 부서 및 담당자를 파악하여 관련 내용을 공유하고 교육하여야 한다.' },
          { id: '1.3.3', title: '운영현황 관리', detail: '조직이 수립한 관리체계에 따라 상시적 또는 정기적으로 수행하여야 하는 운영활동 및 수행 주기·담당자 등을 파악하여 일정별로 관리하여야 한다.' },
        ],
      },
      {
        group: '1.4. 관리체계 점검 및 개선',
        items: [
          { id: '1.4.1', title: '법적 요구사항 준수 검토', detail: '조직이 준수하여야 할 정보보호 및 개인정보보호 관련 법적 요구사항을 주기적으로 파악하여 규정에 반영하고, 준수 여부를 지속적으로 검토하여야 한다.' },
          { id: '1.4.2', title: '관리체계 점검', detail: '관리체계가 내부 정책 및 법적 요구사항에 따라 효과적으로 운영되고 있는지 독립된 부서 또는 외부 전문가에 의한 정기적 점검을 수행하여야 한다.' },
          { id: '1.4.3', title: '관리체계 개선', detail: '법적 요구사항 준수도 및 관리체계 점검을 통해 식별된 관리체계상의 문제점에 대한 근본적인 원인을 분석하고 재발 방지 대책을 수립·이행하여야 한다.' },
        ],
      },
    ],
  },
  {
    domain: '2. 보호대책 요구사항',
    groups: [
      {
        group: '2.1. 정책, 조직, 자산 관리',
        items: [
          { id: '2.1.1', title: '정책의 유지관리', detail: '정보보호 및 개인정보보호 관련 정책과 시행문서는 법령 및 규제, 상위 조직 및 관련 기관 정책과의 연계성을 고려하여 주기적으로 검토하고 필요시 개정하여야 한다.' },
          { id: '2.1.2', title: '조직의 유지관리', detail: '조직의 각 구성원에게 정보보호 및 개인정보보호 관련 역할 및 책임을 할당하고, 그 활동을 평가할 수 있는 체계를 마련하여야 한다.' },
          { id: '2.1.3', title: '정보자산 관리', detail: '정보자산의 용도와 중요도에 따른 취급 절차 및 보호대책을 수립·이행하고, 자산별 책임소재를 명확히 정의하여야 한다.' },
        ],
      },
      {
        group: '2.2. 인적 보안',
        items: [
          { id: '2.2.1', title: '주요 직무자 지정 및 관리', detail: '개인정보 및 중요정보의 취급이나 주요 시스템 접근 등 주요 직무의 기준과 관련 직무자를 지정하여 최소한의 접근 권한만을 부여하고 별도로 관리하여야 한다.' },
          { id: '2.2.2', title: '직무 분리', detail: '권한 오남용 등으로 인한 잠재적인 피해 예방을 위하여 직무 분리 기준을 수립하고 적용하여야 한다.' },
          { id: '2.2.3', title: '보안 서약', detail: '정보자산을 취급하거나 접근권한이 부여된 임직원·임시직원·외부자 등이 내부 보안정책 준수 및 적절한 정보자산 보호를 위한 서약을 이행하여야 한다.' },
          { id: '2.2.4', title: '인식제고 및 교육훈련', detail: '임직원 및 외부자가 조직의 관리체계 정책을 이해하고 준수할 수 있도록 연간 인식 제고 및 교육훈련 계획을 수립하고 교육을 실시하여야 한다.' },
          { id: '2.2.5', title: '퇴직 및 직무변경 관리', detail: '퇴직 및 직무변경 시 이사·정보보호·개인정보보호·IT 등 관련 부서별 이해관계자가 참여하는 절차를 수립하여 접근권한 회수, 계정 삭제, 보안 서약서 징구 등을 이행하여야 한다.' },
        ],
      },
      {
        group: '2.3. 외부자 보안',
        items: [
          { id: '2.3.1', title: '외부자 현황 관리', detail: '업무의 일부 또는 전부를 외부에 위탁하거나 외부 시설 및 서비스를 이용하는 경우 그 현황을 파악하고 위탁 업무의 성격에 따른 보안 위험을 평가하여야 한다.' },
          { id: '2.3.2', title: '외부자 계약 시 보안', detail: '외部 서비스를 이용하거나 외부자에게 업무를 위탁하는 경우 정보보호 및 개인정보보호 요구사항을 계약서에 반영하고 이행 여부를 확인하여야 한다.' },
          { id: '2.3.3', title: '외부자 보안 이행 관리', detail: '외부자가 계약서에서 요구한 보안 요구사항에 따라 업무를 수행하는지 여부를 주기적으로 점검하고 미흡한 사항은 개선을 요구하여야 한다.' },
          { id: '2.3.4', title: '외부자 계약 변경 및 만료', detail: '외부자 업무 범위의 변경, 계약 만료 및 그에 따른 담당자 변경 시 정보 유출 또는 침해 사고를 예방할 수 있도록 관련 자산 및 계정 정보 등을 회수·삭제하여야 한다.' },
        ],
      },
      {
        group: '2.4. 물리 보안',
        items: [
          { id: '2.4.1', title: '보호구역 지정', detail: '물리적 보호가 필요한 전산실, 통신실, 보안구역 등을 보호구역으로 지정하고 중요도와 특성을 고려하여 보호구역의 범위와 보안 수준을 설정하여야 한다.' },
          { id: '2.4.2', title: '출입통제', detail: '보호구역은 인가된 사람만이 출입할 수 있도록 출입통제 절차를 수립하고 출입 이력을 주기적으로 검토하여야 한다.' },
          { id: '2.4.3', title: '정보시스템 보호', detail: '정보시스템은 환경적 위협과 유해요소, 비인가 접근 등으로부터 보호하기 위하여 물리적 보호대책을 마련하여야 한다.' },
        ],
      },
    ],
  },
];

// ─────────────────────────────────────────────
// 9. 운영명세서 초기 데이터 생성 함수
// ─────────────────────────────────────────────
export function buildInitialOpState() {
  const state: Record<string, { status?: string; opDetail?: string; relDoc?: string; evidence?: string }> = {};
  
  // 모든 통제항목을 순회하며 빈 상태 객체 생성
  ISMS_CONTROLS.forEach((domain) => {
    domain.groups.forEach((group) => {
      group.items.forEach((item) => {
        state[item.id] = {
          status: '',
          opDetail: '',
          relDoc: '',
          evidence: '',
        };
      });
    });
  });
  
  // 데모용 샘플 데이터 일부 채워넣기
  Object.assign(state, {
    '1.1.1': { status: 'Y', opDetail: '정보보호 위원회를 분기 1 회 개최하여 경영진이 의사결정에 직접 참여하고 있음. 회의록 및 결재문서 보관.', relDoc: '정보보호 관리체계 운영 지침 3.1 절', evidence: '정보보호위원회 회의록 2026-Q1' },
    '1.1.2': { status: 'Y', opDetail: 'CTO 를 정보보호 최고책임자 (CISO) 로, 법무팀장을 CPO 로 지정하여 임원급 책임체계 구성.', relDoc: '정보보호 정책서 2.1 절', evidence: 'CISO 지정 공문 2026-01-03' },
    '1.1.3': { status: 'N', opDetail: '전담 정보보호 조직 미구성. 위험관리 평가 결과 연내 보안팀 신설 예정.', relDoc: '-', evidence: '-' },
    '1.1.5': { status: 'Y', opDetail: '정보보호 정책서 및 개인정보처리방침 수립, 2026 년 1 월 전 직원 공지.', relDoc: '정보보호 정책서 v2.1, 시행세칙 v1.3', evidence: '정책 배포 메일 2026-01-10' },
    '1.2.1': { status: 'Y', opDetail: '정보자산 분류기준 수립 및 전체 정보자산 목록 유지·관리. 연 2 회 갱신 수행.', relDoc: '정보자산 관리 절차서', evidence: '정보자산 목록 v2026.1' },
    '1.2.3': { status: 'Y', opDetail: '연 1 회 위험 평가 수행 (ISRAM 방법론). 2026 년 3 월 수행 완료.', relDoc: '위험평가 절차서', evidence: '2026 년 위험평가 결과보고서' },
    '2.1.1': { status: 'Y', opDetail: '정보보호 정책 및 지침을 연 1 회 이상 검토하고, 법령 개정 시 즉시 반영.', relDoc: '정책 검토 절차서 1.2 절', evidence: '정책 검토 회의록 2026-01' },
    '2.2.1': { status: 'Y', opDetail: '시스템 관리자, 개인정보취급자 등 주요 직무자 지정 및 접근권한 최소화 적용.', relDoc: '접근통제 정책 2.3 절', evidence: '주요직무자 현황표 2026-05' },
    '2.2.3': { status: 'Y', opDetail: '임직원 및 외부 협력사 직원 전원에게 입사 시 보안 서약서 징구.', relDoc: '보안서약서 양식 v1.1', evidence: '보안서약서 수령 목록 2026' },
    '2.4.1': { status: 'Y', opDetail: '전산실 (IDC 코로케이션) 을 보호구역으로 지정하고 출입 제한 운영 중.', relDoc: '물리보안 정책 3.1 절', evidence: '보호구역 지정 현황도 2026' },
  });
  
  return state;
}

// ─────────────────────────────────────────────
// 10. 보안 점수 색상 계산 유틸
// ─────────────────────────────────────────────
export function scoreColor(score?: number): string {
  if (!score) return '#888';
  if (score < 60) return '#E24B4A';
  if (score < 75) return '#EF9F27';
  return '#639922';
}
