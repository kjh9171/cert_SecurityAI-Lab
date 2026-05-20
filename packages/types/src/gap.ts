export interface Control {
  id: string;
  controlId: string;
  standard: 'ISMS-P' | 'ISO_27001';
  category: string;
  name: string;
  description: string;
  objective: string;
}

export const ISMS_P_CONTROLS: Control[] = [
  // 관리체계 수립 영역 (16 개)
  {
    id: 'ISMS-P-01',
    controlId: 'ISMS.P.5.1',
    standard: 'ISMS-P',
    category: '관리체계 수립',
    name: '정보보호 정책 수립',
    description: '조직의 정보보호 목표와 범위를 정의한 정책을 수립하고 문서화',
    objective: '정보보호 활동에 대한 명확한 지침과 목표 제공',
  },
  {
    id: 'ISMS-P-02',
    controlId: 'ISMS.P.5.2',
    standard: 'ISMS-P',
    category: '관리체계 수립',
    name: '정보보호 절차서 관리',
    description: '정책을 구현하기 위한 세부 절차를 문서화하고 유지',
    objective: '정책의 실행 가능성을 보장',
  },
];

export const ISO_27001_CONTROLS = [
  // Annex A 카테고리 예시 (실제 93 개 항목)
  {
    id: 'ISO-27001-A.5.1',
    controlId: 'A.5.1',
    standard: 'ISO_27001',
    category: '정보보안 정책',
    name: '정보보호 정책 수립',
    description: '최고 경영层的 주도 하에 정보보호 정책을 수립',
    objective: '정보보안 체계의 방향성 설정',
  },
];
