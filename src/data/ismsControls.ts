import type { IsmsDomain } from '@/types/security';

export interface IsmsControlDefinition {
  controlNo: string;
  domain: IsmsDomain;
  title: string;
  question: string;
  defaultRiskScore: number;
}

/**
 * ISMS-P 핵심 통제항목 카탈로그.
 * 전체 인증 기준을 모두 옮기지 않고, 실무 자가진단에 필요한 핵심 항목을
 * 관리체계·보호대책·개인정보 세 영역으로 나누어 제공한다.
 */
export const ISMS_CONTROL_CATALOG: IsmsControlDefinition[] = [
  // 1. 관리체계
  { controlNo: '1.1.1', domain: '1.관리체계', title: '경영진 참여와 책임', question: '최고경영진이 정보보호 방침을 승인하고 정기적으로 검토하는가?', defaultRiskScore: 4 },
  { controlNo: '1.1.2', domain: '1.관리체계', title: '정보보호 조직', question: '정보보호 책임자와 담당 조직이 지정되어 역할과 권한이 문서화되어 있는가?', defaultRiskScore: 4 },
  { controlNo: '1.1.3', domain: '1.관리체계', title: '정보보호 예산', question: '정보보호 활동에 필요한 인력과 예산이 편성되어 있는가?', defaultRiskScore: 3 },
  { controlNo: '1.2.1', domain: '1.관리체계', title: '정보자산 식별', question: '정보자산 목록이 최신 상태로 유지되고 소유자가 지정되어 있는가?', defaultRiskScore: 4 },
  { controlNo: '1.2.2', domain: '1.관리체계', title: '정보자산 분류', question: '자산의 기밀성·무결성·가용성 중요도에 따라 등급을 분류하는가?', defaultRiskScore: 3 },
  { controlNo: '1.2.3', domain: '1.관리체계', title: '정보자산 관리 책임', question: '자산별 관리 책임자와 사용 승인 절차가 정의되어 있는가?', defaultRiskScore: 3 },
  { controlNo: '1.3.1', domain: '1.관리체계', title: '위험관리 방법론', question: '위험 식별·평가·처리 기준과 수용 기준(DoA)이 수립되어 있는가?', defaultRiskScore: 5 },
  { controlNo: '1.3.2', domain: '1.관리체계', title: '위험평가 실시', question: '연 1회 이상 위험평가를 실시하고 결과를 기록하는가?', defaultRiskScore: 5 },
  { controlNo: '1.3.3', domain: '1.관리체계', title: '위험처리 계획', question: '수용 기준을 초과한 위험에 대해 처리 계획과 책임자가 지정되어 있는가?', defaultRiskScore: 5 },
  { controlNo: '1.4.1', domain: '1.관리체계', title: '법적 요구사항', question: '개인정보보호법·정보통신망법 등 관련 법규를 식별하고 준수 현황을 점검하는가?', defaultRiskScore: 4 },
  { controlNo: '1.4.2', domain: '1.관리체계', title: '인증 범위 관리', question: 'ISMS-P 인증 범위와 경계가 문서화되어 있고 변경 시 갱신되는가?', defaultRiskScore: 3 },
  { controlNo: '1.5.1', domain: '1.관리체계', title: '내부 점검', question: '정보보호 활동에 대한 내부 점검을 정기적으로 수행하는가?', defaultRiskScore: 3 },
  { controlNo: '1.5.2', domain: '1.관리체계', title: '경영진 검토', question: '내부 점검 결과를 경영진이 검토하고 개선 지시를 하는가?', defaultRiskScore: 3 },

  // 2. 보호대책
  { controlNo: '2.1.1', domain: '2.보호대책', title: '보안 정책 수립', question: '정보보호 정책과 세부 지침이 문서화되어 전 직원에게 공표되어 있는가?', defaultRiskScore: 4 },
  { controlNo: '2.2.1', domain: '2.보호대책', title: '접근권한 최소화', question: '업무상 필요한 최소 권한만 부여하고 정기적으로 검토하는가?', defaultRiskScore: 5 },
  { controlNo: '2.2.2', domain: '2.보호대책', title: '계정 관리', question: '계정 생성·변경·삭제 절차와 퇴직자 계정 회수 절차가 있는가?', defaultRiskScore: 5 },
  { controlNo: '2.2.3', domain: '2.보호대책', title: '원격접근 통제', question: '원격 접근은 승인된 사용자·단말·IP에 한하여 허용하고 다중인증을 적용하는가?', defaultRiskScore: 5 },
  { controlNo: '2.3.1', domain: '2.보호대책', title: '암호화 정책', question: '중요 정보의 저장·전송 구간 암호화 기준과 키 관리 절차가 있는가?', defaultRiskScore: 4 },
  { controlNo: '2.4.1', domain: '2.보호대책', title: '서버 운영 관리', question: '서버 기준 구성(Baseline)이 정의되어 있고 주기적으로 점검하는가?', defaultRiskScore: 4 },
  { controlNo: '2.4.2', domain: '2.보호대책', title: '취약점 점검', question: '서버·네트워크 취약점을 정기 점검하고 조치 결과를 추적하는가?', defaultRiskScore: 5 },
  { controlNo: '2.4.3', domain: '2.보호대책', title: '패치 관리', question: '보안 패치 적용 기준과 테스트·배포 절차가 수립되어 있는가?', defaultRiskScore: 4 },
  { controlNo: '2.5.1', domain: '2.보호대책', title: '로그 기록', question: '접근·변경·오류 이벤트를 기록하고 최소 1년 이상 보존하는가?', defaultRiskScore: 4 },
  { controlNo: '2.5.2', domain: '2.보호대책', title: '로그 점검', question: '로그를 정기적으로 검토하고 이상 징후에 대응하는 절차가 있는가?', defaultRiskScore: 4 },
  { controlNo: '2.6.1', domain: '2.보호대책', title: '백업', question: '중요 데이터의 백업 주기·보관·복구 테스트가 정의되어 있는가?', defaultRiskScore: 4 },
  { controlNo: '2.6.2', domain: '2.보호대책', title: '재해복구', question: '재해복구 계획과 복구 목표 시간(RTO/RPO)이 수립되어 있는가?', defaultRiskScore: 3 },
  { controlNo: '2.7.1', domain: '2.보호대책', title: '개발 보안', question: '개발·배포 단계에서 보안 요구사항과 코드 점검을 적용하는가?', defaultRiskScore: 3 },
  { controlNo: '2.8.1', domain: '2.보호대책', title: '공급망 보안', question: '외부 용역·SaaS 공급자의 보안 수준을 평가하고 계약에 반영하는가?', defaultRiskScore: 3 },
  { controlNo: '2.9.1', domain: '2.보호대책', title: '침해사고 대응', question: '침해사고 대응 절차와 신고 채널, 모의훈련이 마련되어 있는가?', defaultRiskScore: 4 },
  { controlNo: '2.10.1', domain: '2.보호대책', title: '보안 교육', question: '전 직원 대상 연 1회 이상 정보보호 교육을 실시하고 이수율을 관리하는가?', defaultRiskScore: 3 },

  // 3. 개인정보
  { controlNo: '3.1.1', domain: '3.개인정보', title: '수집·이용 동의', question: '개인정보 수집·이용 시 목적, 항목, 보유기간을 명확히 고지하고 동의를 받는가?', defaultRiskScore: 5 },
  { controlNo: '3.1.2', domain: '3.개인정보', title: '목적 제한', question: '수집 목적 외로 개인정보를 이용하지 않도록 통제하는가?', defaultRiskScore: 4 },
  { controlNo: '3.2.1', domain: '3.개인정보', title: '개인정보 암호화', question: '고유식별정보·비밀번호 등은 저장·전송 시 암호화되어 있는가?', defaultRiskScore: 5 },
  { controlNo: '3.2.2', domain: '3.개인정보', title: '국외 이전 관리', question: '개인정보 국외 이전 시 법적 근거와 보호조치를 확인하는가?', defaultRiskScore: 3 },
  { controlNo: '3.3.1', domain: '3.개인정보', title: '접근 통제', question: '개인정보처리시스템 접근 권한을 최소화하고 접속 기록을 남기는가?', defaultRiskScore: 5 },
  { controlNo: '3.3.2', domain: '3.개인정보', title: '처리 기록', question: '개인정보 처리 활동과 접속 기록을 보관하고 정기 점검하는가?', defaultRiskScore: 4 },
  { controlNo: '3.4.1', domain: '3.개인정보', title: '개인정보 파기', question: '보유기간 만료·목적 달성 시 지체 없이 파기하고 증적을 남기는가?', defaultRiskScore: 4 },
  { controlNo: '3.4.2', domain: '3.개인정보', title: '유출 대응', question: '개인정보 유출 사고 대응 절차와 통지·신고 체계가 마련되어 있는가?', defaultRiskScore: 5 },
];

export const ISMS_DOMAINS: IsmsDomain[] = ['1.관리체계', '2.보호대책', '3.개인정보'];
