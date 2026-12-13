// 보고서 페이지 공용 타입·기본 데이터·총평 템플릿 (page.tsx에서 분리)

// ── Types ──────────────────────────────────────────────────────
export interface TargetServer {
  id?: string;
  name: string;
  hostname: string;
  ip: string;
  os: string;
  note: string;
}

export interface StatRow {
  importance: string;
  total: number;
  ok: number;
  nok: number;
}

export interface DiskUsage {
  mount: string;
  usage: number;
}

export interface ScanFindingData {
  title?: string;
  severity?: string;
  description?: string;
  desc?: string;
  impact?: string;
  evidence?: string;
  evidenceLog?: string;
  recommendation?: string;
  remediation?: string;
}

export interface VulnerableItem {
  id: string;
  category: string;
  title: string;
  importance: string;
  score: number;
  status: string;
  code: string;
  _f: ScanFindingData;
}

export interface SystemMetrics {
  osVersion: string;
  kernelVersion: string;
  uptime: string;
  cpuCores: number;
  cpuLoad: string;
  totalMemory: string;
  usedMemory: string;
  memoryUsagePercent: number;
  totalProcesses: number;
  runningServices: number;
  openServicePorts: number;
}

export interface CheckItem {
  id: string;
  category: string;
  title: string;
  importance: string;
  score: number;
  status: string;
  code?: string;
}

export interface Remediation {
  id: string;
  importance: string;
  category: string;
  title: string;
  desc: string;
  impact: string;
  evidenceLog: string;
  recommendation: string;
}

export interface ReportState {
  title: string;
  startDate: string;
  endDate: string;
  officer: string;
  manager: string;
  director: string;
  stats: StatRow[];
  diskUsage: DiskUsage[];
  targets: TargetServer[];
  // Network traffic
  netInterfaces: { name: string; rx: string; tx: string }[];
  // System analysis metrics
  systemMetrics: SystemMetrics;
  // Checklists
  checkItems: CheckItem[];
  remediations: Remediation[];
  // Section content
  purpose: string;
  methodDescription: string;
  summaryText: string;
  opinion: string;
  opinionAutoSummary: string;
  opinionPriorityAction: string;
  // Global info
  company: string;
  department: string;
  issueDate: string;
  classification: string;
}

// ── Default Data (minimal – real data loaded from APIs) ────────
export const DEFAULT_REMEDIATIONS: Remediation[] = [
  {
    id: '1', importance: '상', category: '계정 관리',
    title: '패스워드 최소 길이 제한 설정',
    desc: '/etc/pam.d/common-password 또는 /etc/security/pwquality.conf에서 패스워드 최소 길이가 8자 미만으로 설정되어 있어 무차별 대입 공격에 취약합니다.',
    impact: '높음 - 무차별 대입 공격을 통한 계정 탈취 위험 증가',
    evidenceLog: 'pam_pwquality.so minlen=4 (현재 4자)\n권장: minlen=8',
    recommendation: '1. /etc/pam.d/common-password 수정\n2. pam_pwquality.so minlen=8 설정\n3. /etc/login.defs PASS_MIN_LEN 8 설정\n4. 기존 사용자 패스워드 변경 유도',
  },
  {
    id: '2', importance: '상', category: '시스템 보안',
    title: 'SSH Root 접속 제한 설정',
    desc: '/etc/ssh/sshd_config에서 PermitRootLogin이 yes로 설정되어 있어 root 계정으로 직접 원격 접속이 가능합니다.',
    impact: '높음 - root 계정 무차별 대입 공격 성공 시 전체 시스템 장악 가능',
    evidenceLog: 'PermitRootLogin yes (현재 설정)\n권장: PermitRootLogin no',
    recommendation: '1. /etc/ssh/sshd_config 편집\n2. PermitRootLogin no 설정\n3. sshd 서비스 재시작\n4. sudo 권한을 가진 일반 계정 사용 유도',
  },
  {
    id: '3', importance: '중', category: '접근 제어',
    title: '일반 사용자의 su 명령 제한',
    desc: '일반 사용자에게 su 명령어 실행이 허용되어 있어 권한 상승 및 비인가 root 접근 가능성이 있습니다.',
    impact: '보통 - 권한 상승을 통한 중요 정보 접근 위험',
    evidenceLog: 'wheel 그룹 미적용\n/etc/pam.d/su: pam_wheel.so 설정 없음',
    recommendation: '1. wheel 그룹 생성\n2. /etc/pam.d/su에 pam_wheel.so 설정 추가\n3. su 권한이 필요한 사용자만 wheel 그룹에 추가',
  },
];

export const DEFAULT_STATE: ReportState = {
  title: '서버 보안점검 결과 보고서',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date().toISOString().slice(0, 10),
  officer: '',
  manager: '',
  director: '',
  stats: [
    { importance: '상', total: 0, ok: 0, nok: 0 },
    { importance: '중', total: 0, ok: 0, nok: 0 },
    { importance: '하', total: 0, ok: 0, nok: 0 },
  ],
  diskUsage: [],
  targets: [],
  netInterfaces: [],
  systemMetrics: {
    osVersion: '',
    kernelVersion: '',
    uptime: '',
    cpuCores: 0,
    cpuLoad: '',
    totalMemory: '',
    usedMemory: '',
    memoryUsagePercent: 0,
    totalProcesses: 0,
    runningServices: 0,
    openServicePorts: 0,
  },
  checkItems: [],
  remediations: [],
  purpose: '본 보고서는 운영 중인 주요 시스템 서버들을 대상으로 내부 보안 가이드라인 및 주요 정보통신 기반시설 취약점 분석·평가 가이드를 적용하여 보안점검을 수행하였습니다. 이를 통해 발견된 취약점들의 기술적인 원인을 규명하고, 대책 수립을 유도함으로써 서비스의 연속성 및 신뢰성을 향상시키는 것을 목표로 합니다.',
  methodDescription: '보안 취약점 진단 도구 및 자체 개발 기술 진단 스크립트를 원격 또는 대상 서버 내 로컬로 실행하여 출력된 설정 파일, 서비스 포트, 파일 권한 등의 상태 정보 로그를 기초 원본 데이터로 수집하였습니다.',
  summaryText: '서버 주요 시스템에 대한 보안점검 결과, 전체 점검항목 중 위험도에 따른 취약점이 발견되었습니다.',
  opinion: '',
  opinionAutoSummary: '',
  opinionPriorityAction: '',
  company: '',
  department: '',
  issueDate: new Date().toISOString().slice(0, 10),
  classification: '대외비 (Confidential)',
};

export const LS_KEY = 'certsec_diagnosis_report';

// ── 총평 자동 생성 템플릿 ─────────────────────────────────────
export function generateOpinionTemplate(
  totalItems: number,
  passCount: number,
  failCount: number,
  passRate: number,
  highFail: number,
  mediumFail: number,
  lowFail: number,
) {
  const level = passRate >= 80 ? '안정적인' : passRate >= 60 ? '개선이 필요한' : '위험한';
  const summary = `본 서버 보안점검 결과, 전체 ${totalItems}개 점검 항목 중 ${passCount}개 항목이 양호, ${failCount}개 항목이 취약으로 나타났습니다. 종합 양호율은 ${passRate}%로 ${level} 상태입니다.`;
  const priorityAction = failCount > 0
    ? `상위 위험도(상 ${highFail}건, 중 ${mediumFail}건, 하 ${lowFail}건) 항목에 대해 1차적인 긴급 조치를 진행하고, 중위험 항목은 단계별 개선 계획을 수립하여 이행하시기 바랍니다. 조치 완료 후 재진단을 통해 개선 여부를 확인해야 합니다.`
    : '모든 항목이 양호 상태입니다. 현재 보안 수준을 유지하기 위해 지속적인 모니터링과 정기 점검을 권장합니다.';
  const full = `${summary}

${priorityAction}

[세부 권고사항]
${failCount > 0 ? `${highFail > 0 ? `• 상(High) 위험 ${highFail}건: 즉시 조치 필요 - 시스템 장악 및 중요 데이터 유출 위험이 있으므로 24시간 이내 패치 및 설정 변경을 권장합니다.` : ''}
${mediumFail > 0 ? `• 중(Medium) 위험 ${mediumFail}건: 단기 계획 수립 필요 - 제한적인 보안 영향을 미치므로 1주일 이내 개선 계획을 수립하여 이행하세요.` : ''}
${lowFail > 0 ? `• 하(Low) 위험 ${lowFail}건: 중장기 개선 필요 - 보안 수준 저하를 방지하기 위해 정기 점검 시 개선을 권장합니다.` : ''}` : '• 현재 보안 상태를 유지하기 위해 지속적인 모니터링과 정기 진단을 권장합니다.'}

향후 정기적인 보안 점검(분기 1회 권장)을 통해 취약점을 지속적으로 관리하고, 발견된 취약점에 대한 신속한 조치 이행이 필요합니다.`;

  return { summary, priorityAction, full };
}


export const COMPANY_FALLBACK = '정보보안 점검 기관';

export const TEXT_ONLY_KEYS: (keyof ReportState)[] = [
  'title', 'startDate', 'endDate',
  'officer', 'manager', 'director',
  'purpose', 'methodDescription', 'summaryText', 'opinion',
  'company', 'department', 'issueDate', 'classification',
];
