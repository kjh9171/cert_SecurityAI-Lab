/**
 * 데모 전용 모의 데이터 팩토리
 * 실제 DB 없이도 모든 기능이 작동하는 것처럼 보이게 함
 */

export interface MockStatementInput {
  field: string;
  item: string;
  detail: string;
  description: string;
  operationStatus: 'Y' | 'N' | 'NA';
  certType: string;
  operationDetail?: string;
  nonSelectReason?: string;
  relatedDocs?: string;
  evidenceRecord?: string;
}

export interface MockGapItem {
  itemId: string;
  controlArea: string;
  controlItem: string;
  controlPurpose: string;
  mainCheckItems: string;
  assessment: 'Compliant' | 'Partial' | 'Non-Compliant' | 'N/A';
  score: number;
  currentStatus?: string;
  improvementPlan?: string;
  relatedEvidence?: string;
}

export interface MockRiskAssessment {
  gapId: string;
  controlItem: string;
  requirement: string;
  likelihood: '상' | '중' | '하';
  impact: '큰 영향' | '중간 영향' | '작은 영향';
  riskScore: number;
  category: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  notes?: string;
}

export interface MockActionItem {
  id: string;
  controlItem: string;
  category: string;
  type: string;
  title: string;
  description: string;
  assignedTo: string;
  dueDate: string;
  priority: number;
  riskCategory: string;
  evidenceRequired: string[];
}

// 운영명세서 모의 데이터 (114개 통제항목 중 샘플 20개)
export const MOCK_OPERATION_STATEMENTS: MockStatementInput[] = [
  {
    field: '1.관리체계 수립 및 운영',
    item: '1.1 관리체계 기반 마련',
    detail: '1.1.1 경영진의 참여',
    description: '최고경영진은 정보보호 관리체계 수립 및 운영에 대한 의지를 명시하고 참여해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: '정보보호 방침 수립, 경영진 회의 분기 1회 실시',
    relatedDocs: '정보보호방침서, 경영진회의록',
    evidenceRecord: '2024년 경영진 회의록 4부 보관 중',
  },
  {
    field: '1.관리체계 수립 및 운영',
    item: '1.1 관리체계 기반 마련',
    detail: '1.1.2 정보보호 관리체계 운영',
    description: '조직은 정보보호 관리체계를 수립, 운영, 유지, 개선해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: 'ISMS-P 관리체계 문서화, 내부심사 연 2회 실시',
    relatedDocs: 'ISMS-P 수동, 내부심사계획서',
    evidenceRecord: '내부심사 보고서 2건 보관',
  },
  {
    field: '1.관리체계 수립 및 운영',
    item: '1.2 위험 관리',
    detail: '1.2.1 정보보호 위험관리',
    description: '조직은 정보보호 위험관리 절차를 수립하고 운영해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: '위험평가 연 1회, 위험처리 계획 수립',
    relatedDocs: '위험평가서, 위험처리계획서',
    evidenceRecord: '2024년 위험평가 보고서',
  },
  {
    field: '1.관리체계 수립 및 운영',
    item: '1.3 내부심사',
    detail: '1.3.1 내부심사 운영',
    description: '조직은 계획된 내부심사를 실시해야 한다.',
    operationStatus: 'N',
    certType: 'ISMS-P',
    nonSelectReason: '내부심사 인력 부족으로 미실시',
    relatedDocs: '내부심사계획서 (미작성)',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.1 접근 통제',
    detail: '2.1.1 접근 제어 정책',
    description: '정보시스템 및 정보자산에 대한 접근을 통제해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: 'RBAC 기반 접근통제 정책 운영, 계정 생성/변경/삭제 절차 문서화',
    relatedDocs: '접근통제정책서, 계정관리절차서',
    evidenceRecord: 'AD 그룹 정책 설정 스크린샷',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.1 접근 통제',
    detail: '2.1.2 사용자 접근 관리',
    description: '사용자의 정보시스템 접근 권한을 관리해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: '분기별 접근권한 검토, 불필요한 권한 반납',
    relatedDocs: '접근권한검토서',
    evidenceRecord: '2024년 Q3 접근권한 검토 결과',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.2 암호 관리',
    detail: '2.2.1 암호 정책',
    description: '정보자산의 암호화를 위한 정책을 수립해야 한다.',
    operationStatus: 'N',
    certType: 'ISMS-P',
    nonSelectReason: '암호화 정책 미수립, 일부 시스템만 적용',
    relatedDocs: '암호화정책서 (미작성)',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.3 물리적 보안',
    detail: '2.3.1 보안區域 관리',
    description: '정보처리시설이 위치한 區域을 보호해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: '출입통제 시스템 운영, CCTV 24시간 모니터링',
    relatedDocs: '물리적보안정책서, 출입대장',
    evidenceRecord: 'CCTV 모니터링 로그',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.4 시스템 개발 및 유지보수',
    detail: '2.4.1 보안 요구사항',
    description: '시스템 개발 시 보안 요구사항을 반영해야 한다.',
    operationStatus: 'N',
    certType: 'ISMS-P',
    nonSelectReason: '보안 요구사항 체크리스트 미활용',
    relatedDocs: '보안요구사항체크리스트 (미사용)',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.5 운영 보안',
    detail: '2.5.1 백업 및 복구',
    description: '정보자산의 백업 및 복구 절차를 수립해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: '일일 증분 백업, 주간 전체 백업, 분기별 복구 테스트',
    relatedDocs: '백업정책서, 복구테스트결과서',
    evidenceRecord: '2024년 Q2 복구테스트 성공 보고서',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.6 네트워크 보안',
    detail: '2.6.1 네트워크 분리',
    description: '네트워크를 논리적/물리적으로 분리해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: 'DMZ, WAS, DB 영역 분리, 방화벽 정책 적용',
    relatedDocs: '네트워크분리정책서, 방화벽설정서',
    evidenceRecord: '네트워크 다이어그램, 방화벽 룰셋',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.7 악성코드 방어',
    detail: '2.7.1 악성코드 방지',
    description: '악성코드로부터 정보시스템을 보호해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: '통합 백신 솔루션 운영, 실시간 감시, 주 1회 전체 검사',
    relatedDocs: '악성코드방지정책서',
    evidenceRecord: '백신 콘솔 대시보드 스크린샷',
  },
  {
    field: '3.개인정보 처리단계별 요구사항',
    item: '3.1 개인정보 수집',
    detail: '3.1.1 수집 목적 고지',
    description: '개인정보 수집 시 목적을 명확히 고지해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: '개인정보 수집·이용 동의서 운영, 필수/선택 항목 구분',
    relatedDocs: '개인정보수집동의서',
    evidenceRecord: '웹사이트 동의 화면 캡처',
  },
  {
    field: '3.개인정보 처리단계별 요구사항',
    item: '3.2 개인정보 이용·제공',
    detail: '3.2.1 목적 외 이용 금지',
    description: '수집 목적 외로 개인정보를 이용·제공해서는 안 된다.',
    operationStatus: 'N',
    certType: 'ISMS-P',
    nonSelectReason: '마케팅 목적 제공 시 별도 동의 절차 미비',
    relatedDocs: '개인정보제공대장 (미비)',
  },
  {
    field: '3.개인정보 처리단계별 요구사항',
    item: '3.3 개인정보 파기',
    detail: '3.3.1 파기 절차',
    description: '보유기간 경과 시 개인정보를 지체 없이 파기해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: '자동 파기 시스템 운영, 분기별 파기 현황 보고',
    relatedDocs: '개인정보파기정책서, 파기기록대장',
    evidenceRecord: '2024년 Q3 파기 현황 보고서',
  },
  {
    field: '3.개인정보 처리단계별 요구사항',
    item: '3.4 개인정보 기술적 보호',
    detail: '3.4.1 접근통제 기술',
    description: '개인정보처리시스템에 대한 접근을 통제해야 한다.',
    operationStatus: 'N',
    certType: 'ISMS-P',
    nonSelectReason: '개인정보 DB 접근 로그 미저장',
    relatedDocs: '개인정보접근통제설정서',
  },
  {
    field: '1.관리체계 수립 및 운영',
    item: '1.4 관리측정',
    detail: '1.4.1 정보보호 성과 측정',
    description: '정보보호 관리체계의 효과성을 측정해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: 'KPI 10개 항목 설정, 월별 측정 및 보고',
    relatedDocs: '정보보호KPI현황서',
    evidenceRecord: '2024년 10월 KPI 보고서',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.8 로그 관리',
    detail: '2.8.1 로그 기록 및 분석',
    description: '정보시스템의 접근 및 운영 이력을 기록·분석해야 한다.',
    operationStatus: 'N',
    certType: 'ISMS-P',
    nonSelectReason: '로그 분석 도구 미도입, 수동 확인 중',
    relatedDocs: '로그관리정책서',
  },
  {
    field: '2.보호대책 요구사항',
    item: '2.9 취약점 관리',
    detail: '2.9.1 취약점 점검',
    description: '정보시스템의 취약점을 정기적으로 점검해야 한다.',
    operationStatus: 'Y',
    certType: 'ISMS-P',
    operationDetail: '분기별 취약점 스캔,高危 취약점 7일 내 조치',
    relatedDocs: '취약점관리정책서, 스캔결과서',
    evidenceRecord: '2024년 Q3 취약점 스캔 보고서',
  },
  {
    field: '3.개인정보 처리단계별 요구사항',
    item: '3.5 개인정보 영향평가',
    detail: '3.5.1 PIA 수행',
    description: '개인정보 처리 활동에 대한 영향평가를 수행해야 한다.',
    operationStatus: 'NA',
    certType: 'ISMS-P',
    nonSelectReason: '현재 PIA 대상 시스템 없음',
    relatedDocs: '개인정보영향평가서 (해당없음)',
  },
];

// 갭분석 모의 데이터
export const MOCK_GAP_ANALYSIS: MockGapItem[] = [
  {
    itemId: 'G-001',
    controlArea: '관리체계',
    controlItem: '1.3.1 내부심사 운영',
    controlPurpose: '계획된 내부심사를 통해 ISMS-P 운영 효과성 검증',
    mainCheckItems: '내부심사 계획 수립 여부, 심사원 자격, 시정조치 이행',
    assessment: 'Non-Compliant',
    score: 0,
    currentStatus: '내부심사 인력 부족으로 미실시',
    improvementPlan: '내부심사원 양성 교육 실시 또는 외부 전문가 위탁',
    relatedEvidence: '내부심사계획서 (미작성)',
  },
  {
    itemId: 'G-002',
    controlArea: '보호대책',
    controlItem: '2.2.1 암호 정책',
    controlPurpose: '중요 정보자산의 암호화를 통한 기밀성·무결성 보장',
    mainCheckItems: '암호화 정책 수립, 암호화 알고리즘 적합성, 키 관리',
    assessment: 'Non-Compliant',
    score: 0,
    currentStatus: '암호화 정책 미수립, 일부 시스템만 적용',
    improvementPlan: '전사 암호화 정책 수립 및 암호화 솔루션 도입',
    relatedEvidence: '암호화정책서 (미작성)',
  },
  {
    itemId: 'G-003',
    controlArea: '보호대책',
    controlItem: '2.4.1 보안 요구사항',
    controlPurpose: '시스템 개발 시 보안 요구사항 반영',
    mainCheckItems: '보안 요구사항 체크리스트, 코드 리뷰, 보안 테스트',
    assessment: 'Non-Compliant',
    score: 0,
    currentStatus: '보안 요구사항 체크리스트 미활용',
    improvementPlan: 'SDL(Security Development Lifecycle) 프로세스 도입',
    relatedEvidence: '보안요구사항체크리스트 (미사용)',
  },
  {
    itemId: 'G-004',
    controlArea: '개인정보',
    controlItem: '3.2.1 목적 외 이용 금지',
    controlPurpose: '개인정보 수집 목적 외 이용·제공 금지',
    mainCheckItems: '목적 외 이용 금지 절차, 별도 동의 절차, 제공 대장',
    assessment: 'Partial',
    score: 50,
    currentStatus: '마케팅 목적 제공 시 별도 동의 절차 미비',
    improvementPlan: '마케팅 이용 동의 절차 개선, 개인정보 제공 대장 정비',
    relatedEvidence: '개인정보제공대장 (미비)',
  },
  {
    itemId: 'G-005',
    controlArea: '개인정보',
    controlItem: '3.4.1 접근통제 기술',
    controlPurpose: '개인정보처리시스템 접근 통제',
    mainCheckItems: 'DB 접근 제어, 접근 로그 기록, 이상 접근 탐지',
    assessment: 'Non-Compliant',
    score: 0,
    currentStatus: '개인정보 DB 접근 로그 미저장',
    improvementPlan: 'DB 감사 솔루션 도입, 접근 로그 저장 시스템 구축',
    relatedEvidence: '개인정보접근통제설정서',
  },
  {
    itemId: 'G-006',
    controlArea: '보호대책',
    controlItem: '2.8.1 로그 관리',
    controlPurpose: '정보시스템 접근 및 운영 이력 기록·분석',
    mainCheckItems: '로그 기록 범위, 로그 보관 기간, 로그 분석 도구',
    assessment: 'Partial',
    score: 40,
    currentStatus: '로그 분석 도구 미도입, 수동 확인 중',
    improvementPlan: 'SIEM 솔루션 도입, 자동 로그 분석 및 알림 체계 구축',
    relatedEvidence: '로그관리정책서',
  },
];

// 위험 평가 모의 데이터
export const MOCK_RISK_ASSESSMENTS: MockRiskAssessment[] = [
  {
    gapId: 'R-001',
    controlItem: '1.3.1 내부심사 운영',
    requirement: '내부심사 미실시로 ISMS-P 운영 효과성 검증 불가',
    likelihood: '상',
    impact: '큰 영향',
    riskScore: 12,
    category: 'CRITICAL',
    notes: '인증 심사 시 주요 부적합 항목 예상',
  },
  {
    gapId: 'R-002',
    controlItem: '2.2.1 암호 정책',
    requirement: '암호화 미적용 데이터 유출 시 기밀성·무결성 훼손',
    likelihood: '상',
    impact: '큰 영향',
    riskScore: 12,
    category: 'CRITICAL',
    notes: '개인정보 포함 시 과태료 부과 가능',
  },
  {
    gapId: 'R-003',
    controlItem: '2.4.1 보안 요구사항',
    requirement: '개발 과정 보안 미반영 시 취약점 내재화',
    likelihood: '중',
    impact: '큰 영향',
    riskScore: 8,
    category: 'HIGH',
    notes: '제로데이 취약점 발생 가능성',
  },
  {
    gapId: 'R-004',
    controlItem: '3.2.1 목적 외 이용 금지',
    requirement: '개인정보 목적 외 이용 시 개인정보보호법 위반',
    likelihood: '중',
    impact: '중간 영향',
    riskScore: 6,
    category: 'MEDIUM',
    notes: '과징금 및 시정조치 가능',
  },
  {
    gapId: 'R-005',
    controlItem: '3.4.1 접근통제 기술',
    requirement: '개인정보 DB 접근 로그 미저장 시 내부 위협 탐지 불가',
    likelihood: '중',
    impact: '중간 영향',
    riskScore: 6,
    category: 'MEDIUM',
    notes: '개인정보 영향평가 시 지적 사항',
  },
  {
    gapId: 'R-006',
    controlItem: '2.8.1 로그 관리',
    requirement: '로그 분석 미실시 시 보안 사고 대응 지연',
    likelihood: '하',
    impact: '중간 영향',
    riskScore: 4,
    category: 'MEDIUM',
    notes: '사고 조사 시 증거 자료 부족',
  },
];

// 개선 조치 모의 데이터
export const MOCK_ACTION_ITEMS: MockActionItem[] = [
  {
    id: 'A-001',
    controlItem: '1.3.1 내부심사 운영',
    category: '프로세스개선',
    type: '절차문서작성',
    title: '내부심사 체계 구축',
    description: '내부심사 계획 수립, 심사원 양성, 시정조치 프로세스 정립',
    assignedTo: '보안관리자',
    dueDate: '2026-06-15',
    priority: 1,
    riskCategory: 'CRITICAL',
    evidenceRequired: ['내부심사계획서', '심사원 자격증명', '시정조치결과서'],
  },
  {
    id: 'A-002',
    controlItem: '2.2.1 암호 정책',
    category: '기술도입',
    type: '보안장치설치',
    title: '전사 암호화 정책 수립 및 솔루션 도입',
    description: '암호화 정책 수립, 암호화 알고리즘 표준화, 키 관리 체계 구축',
    assignedTo: '보안관리자',
    dueDate: '2026-06-30',
    priority: 1,
    riskCategory: 'CRITICAL',
    evidenceRequired: ['암호화정책서', '암호화솔루션 도입계약서', '키관리절차서'],
  },
  {
    id: 'A-003',
    controlItem: '2.4.1 보안 요구사항',
    category: '프로세스개선',
    type: '절차문서작성',
    title: 'SDL 프로세스 도입',
    description: '보안 요구사항 체크리스트 작성, 코드 리뷰 절차 정립, 보안 테스트 도입',
    assignedTo: '개발팀장',
    dueDate: '2026-07-15',
    priority: 2,
    riskCategory: 'HIGH',
    evidenceRequired: ['SDL절차서', '보안체크리스트', '코드리뷰결과서'],
  },
  {
    id: 'A-004',
    controlItem: '3.2.1 목적 외 이용 금지',
    category: '정책개정',
    type: '정책개정',
    title: '개인정보 이용·제공 절차 개선',
    description: '마케팅 이용 동의 절차 개선, 개인정보 제공 대장 정비',
    assignedTo: '개인정보보호책임자',
    dueDate: '2026-07-30',
    priority: 3,
    riskCategory: 'MEDIUM',
    evidenceRequired: ['개인정보이용동의서', '제공대장', '법무검토의견서'],
  },
  {
    id: 'A-005',
    controlItem: '3.4.1 접근통제 기술',
    category: '기술도입',
    type: '보안장치설치',
    title: 'DB 감사 솔루션 도입',
    description: '개인정보 DB 접근 로그 저장 시스템 구축, 이상 접근 탐지 설정',
    assignedTo: '보안관리자',
    dueDate: '2026-08-15',
    priority: 3,
    riskCategory: 'MEDIUM',
    evidenceRequired: ['DB감사솔루션도입계약서', '접근로그설정서', '테스트결과서'],
  },
  {
    id: 'A-006',
    controlItem: '2.8.1 로그 관리',
    category: '기술도입',
    type: '보안장치설치',
    title: 'SIEM 솔루션 도입',
    description: '자동 로그 분석 및 알림 체계 구축, 보안 사고 대응 프로세스 연계',
    assignedTo: '보안관제팀장',
    dueDate: '2026-09-30',
    priority: 4,
    riskCategory: 'MEDIUM',
    evidenceRequired: ['SIEM도입계약서', '로그분석매뉴얼', '알림설정서'],
  },
];

// 종합 보고서 요약
export const MOCK_REPORT_SUMMARY = {
  totalControls: 114,
  assessedControls: 20,
  compliantCount: 12,
  partialCount: 2,
  nonCompliantCount: 5,
  nACount: 1,
  implementationRate: 70,
  overallRiskScore: 7.2,
  overallRiskLevel: 'HIGH' as const,
  criticalGaps: 2,
  highGaps: 1,
  mediumGaps: 3,
  lowGaps: 0,
  totalActions: 6,
  pendingActions: 6,
  completedActions: 0,
};

// AI 분석 모의 텍스트
export const MOCK_AI_ANALYSIS = `## 종합 분석 결과

### 1. 현황 평가
本次 분석 대상 20개 통제항목 중 12개(60%)가 준수 상태로 평가되었습니다. 그러나 5개 항목(25%)이 미준수, 2개 항목(10%)이 부분 준수로 평가되어 전반적인 개선이 필요합니다.

### 2. 주요 위험 사항
- **CRITICAL (2건)**: 내부심사 미실시, 암호화 정책 미수립
  → 인증 심사 시 주요 부적합 항목 예상, 시급한 조치 필요
- **HIGH (1건)**: 개발 과정 보안 미반영
  → 제로데이 취약점 발생 가능성, SDL 프로세스 도입 권고

### 3. 개선 우선순위
1. 내부심사 체계 구축 (기한: 2026-06-15)
2. 전사 암호화 정책 수립 (기한: 2026-06-30)
3. SDL 프로세스 도입 (기한: 2026-07-15)

### 4. 권고사항
- 단기: CRITICAL/HIGH 항목에 대한 즉각적인 조치 계획 수립
- 중기: 기술 솔루션 도입을 통한 자동화 체계 구축
- 장기: 전사적 보안 문화 정착을 위한 교육 프로그램 운영`;
