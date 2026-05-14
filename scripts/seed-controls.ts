import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DOMAIN_TEMPLATES = [
  {
    id: 'SECURITY_POLICY', name: '보안정책', order: 1,
    controls: [
      { id: 'SECURITY_POLICY_01', name: '정보보호 정책 수립', standard: 'ISMS-P 2.1.1' },
      { id: 'SECURITY_POLICY_02', name: '정보보호 정책 검토 및 승인', standard: 'ISMS-P 2.1.2' },
      { id: 'SECURITY_POLICY_03', name: '정보보호 정책 전달 및 인식', standard: 'ISMS-P 2.1.3' },
    ],
  },
  {
    id: 'ASSET_MANAGEMENT', name: '자산관리', order: 2,
    controls: [
      { id: 'ASSET_MANAGEMENT_01', name: '정보자산 식별 및 분류', standard: 'ISMS-P 2.2.1' },
      { id: 'ASSET_MANAGEMENT_02', name: '정보자산 중요도 평가', standard: 'ISMS-P 2.2.2' },
      { id: 'ASSET_MANAGEMENT_03', name: '정보자산 담당자 지정', standard: 'ISMS-P 2.2.3' },
      { id: 'ASSET_MANAGEMENT_04', name: '정보자산 관리대장 운영', standard: 'ISMS-P 2.2.4' },
    ],
  },
  {
    id: 'HUMAN_RESOURCE', name: '인적보안', order: 3,
    controls: [
      { id: 'HUMAN_RESOURCE_01', name: '보안 서약 및 비밀유지계약', standard: 'ISMS-P 2.3.1' },
      { id: 'HUMAN_RESOURCE_02', name: '보안 인식 교육', standard: 'ISMS-P 2.3.2' },
      { id: 'HUMAN_RESOURCE_03', name: '전문 보안 교육', standard: 'ISMS-P 2.3.3' },
      { id: 'HUMAN_RESOURCE_04', name: '업무 위임 및 인계', standard: 'ISMS-P 2.3.4' },
      { id: 'HUMAN_RESOURCE_05', name: '퇴직자 보안 관리', standard: 'ISMS-P 2.3.5' },
    ],
  },
  {
    id: 'PHYSICAL_SECURITY', name: '물리적 보안', order: 4,
    controls: [
      { id: 'PHYSICAL_SECURITY_01', name: '시설 출입 통제', standard: 'ISMS-P 2.4.1' },
      { id: 'PHYSICAL_SECURITY_02', name: '정보처리시설 보호', standard: 'ISMS-P 2.4.2' },
      { id: 'PHYSICAL_SECURITY_03', name: '보호구역 설정 및 관리', standard: 'ISMS-P 2.4.3' },
      { id: 'PHYSICAL_SECURITY_04', name: '설비 관리 및 재해 대비', standard: 'ISMS-P 2.4.4' },
    ],
  },
  {
    id: 'ACCESS_CONTROL', name: '접근통제', order: 5,
    controls: [
      { id: 'ACCESS_CONTROL_01', name: '사용자 식별 및 인증', standard: 'ISMS-P 2.5.1' },
      { id: 'ACCESS_CONTROL_02', name: '계정 관리', standard: 'ISMS-P 2.5.2' },
      { id: 'ACCESS_CONTROL_03', name: '권한 부여 및 검토', standard: 'ISMS-P 2.5.3' },
      { id: 'ACCESS_CONTROL_04', name: '원격 접속 통제', standard: 'ISMS-P 2.5.4' },
      { id: 'ACCESS_CONTROL_05', name: '데이터베이스 접근 통제', standard: 'ISMS-P 2.5.5' },
      { id: 'ACCESS_CONTROL_06', name: '관리자 계정 관리', standard: 'ISMS-P 2.5.6' },
    ],
  },
  {
    id: 'OPERATIONS_SECURITY', name: '운영보안', order: 6,
    controls: [
      { id: 'OPERATIONS_SECURITY_01', name: '운영 절차 수립', standard: 'ISMS-P 2.6.1' },
      { id: 'OPERATIONS_SECURITY_02', name: '변경 관리', standard: 'ISMS-P 2.6.2' },
      { id: 'OPERATIONS_SECURITY_03', name: '자원 운용 관리', standard: 'ISMS-P 2.6.3' },
      { id: 'OPERATIONS_SECURITY_04', name: '악성코드 탐지 및 대응', standard: 'ISMS-P 2.6.4' },
      { id: 'OPERATIONS_SECURITY_05', name: '취약점 점검', standard: 'ISMS-P 2.6.5' },
      { id: 'OPERATIONS_SECURITY_06', name: '백업 및 복구', standard: 'ISMS-P 2.6.6' },
      { id: 'OPERATIONS_SECURITY_07', name: '로그 관리', standard: 'ISMS-P 2.6.7' },
      { id: 'OPERATIONS_SECURITY_08', name: '시간 동기화', standard: 'ISMS-P 2.6.8' },
    ],
  },
  {
    id: 'COMMUNICATIONS_SECURITY', name: '통신보안', order: 7,
    controls: [
      { id: 'COMMUNICATIONS_SECURITY_01', name: '네트워크 분리 및 보호', standard: 'ISMS-P 2.7.1' },
      { id: 'COMMUNICATIONS_SECURITY_02', name: '전송 구간 암호화', standard: 'ISMS-P 2.7.2' },
      { id: 'COMMUNICATIONS_SECURITY_03', name: '무선 통신 보안', standard: 'ISMS-P 2.7.3' },
    ],
  },
  {
    id: 'CRYPTOGRAPHY', name: '암호화', order: 8,
    controls: [
      { id: 'CRYPTOGRAPHY_01', name: '암호 정책 수립 및 운용', standard: 'ISMS-P 2.8.1' },
      { id: 'CRYPTOGRAPHY_02', name: '암호 키 관리', standard: 'ISMS-P 2.8.2' },
    ],
  },
  {
    id: 'SUPPLIER_RELATIONSHIPS', name: '공급자 관계', order: 9,
    controls: [
      { id: 'SUPPLIER_RELATIONSHIPS_01', name: '외부 서비스 제공자 보안', standard: 'ISMS-P 2.9.1' },
      { id: 'SUPPLIER_RELATIONSHIPS_02', name: '공급자 보안 평가', standard: 'ISMS-P 2.9.2' },
    ],
  },
  {
    id: 'INCIDENT_MANAGEMENT', name: '보안사고 관리', order: 10,
    controls: [
      { id: 'INCIDENT_MANAGEMENT_01', name: '보안사고 대응 절차', standard: 'ISMS-P 2.10.1' },
      { id: 'INCIDENT_MANAGEMENT_02', name: '보안사고 모니터링', standard: 'ISMS-P 2.10.2' },
      { id: 'INCIDENT_MANAGEMENT_03', name: '보안사고 보고 및 학습', standard: 'ISMS-P 2.10.3' },
      { id: 'INCIDENT_MANAGEMENT_04', name: '법적 증거 수집 및 보존', standard: 'ISMS-P 2.10.4' },
    ],
  },
  {
    id: 'BUSINESS_CONTINUITY', name: '비즈니스 연속성', order: 11,
    controls: [
      { id: 'BUSINESS_CONTINUITY_01', name: 'BCP/DRP 수립', standard: 'ISMS-P 2.11.1' },
      { id: 'BUSINESS_CONTINUITY_02', name: 'BCP/DRP 훈련', standard: 'ISMS-P 2.11.2' },
      { id: 'BUSINESS_CONTINUITY_03', name: '재해 복구 절차', standard: 'ISMS-P 2.11.3' },
    ],
  },
  {
    id: 'COMPLIANCE', name: '준수', order: 12,
    controls: [
      { id: 'COMPLIANCE_01', name: '법적 요구사항 준수', standard: 'ISMS-P 2.12.1' },
      { id: 'COMPLIANCE_02', name: '보안 감사', standard: 'ISMS-P 2.12.2' },
      { id: 'COMPLIANCE_03', name: '개인정보 영향평가', standard: 'ISMS-P 2.12.3' },
      { id: 'COMPLIANCE_04', name: '규정 위반 시 조치', standard: 'ISMS-P 2.12.4' },
    ],
  },
];

async function main() {
  const existing = await prisma.controlCategory.count();
  if (existing > 0) {
    console.log(`이미 ${existing}개의 카테고리가 존재합니다. 시드를 건너뜁니다.`);
    return;
  }

  for (const domain of DOMAIN_TEMPLATES) {
    const category = await prisma.controlCategory.create({
      data: {
        id: domain.id,
        name: domain.name,
        order: domain.order,
      },
    });
    console.log(`카테고리 생성: ${category.name}`);

    for (const control of domain.controls) {
      await prisma.controlItem.create({
        data: {
          id: control.id,
          categoryId: category.id,
          name: control.name,
          standard: control.standard,
          order: domain.controls.indexOf(control) + 1,
        },
      });
    }
    console.log(`  → ${domain.controls.length}개 통제항목 생성 완료`);
  }

  console.log('\n✅ ISMS-P 통제항목 시드 데이터 생성 완료!');
}

main()
  .catch((e) => {
    console.error('시드 생성 실패:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
