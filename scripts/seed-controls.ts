/**
 * ISMS-P 통제항목 시드 스크립트
 * 실행: npx tsx scripts/seed-controls.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const categories = [
  {
    id: 'access_control',
    name: '접근 통제',
    description: '정보시스템 및 물리적 영역에 대한 접근 제어',
    order: 1,
    items: [
      { id: 'AC-1', name: '접근제어 정책 및 절차', standard: 'ISMS-P 2.1.1', description: '접근제어 정책 수립 및 이행 절차 마련' },
      { id: 'AC-2', name: '사용자 등록 및 해지', standard: 'ISMS-P 2.1.2', description: '사용자 계정 생성·변경·해지 절차' },
      { id: 'AC-3', name: '접근 권한 관리', standard: 'ISMS-P 2.1.3', description: '최소권한 원칙 기반 접근 권한 부여' },
      { id: 'AC-4', name: '特权접근 관리', standard: 'ISMS-P 2.1.4', description: '관리자 계정 및特权접근 통제' },
      { id: 'AC-5', name: '원격접근 보안', standard: 'ISMS-P 2.1.5', description: '원격접근 시 암호화 및 인증 강화' },
      { id: 'AC-6', name: '접근기록 관리', standard: 'ISMS-P 2.1.6', description: '접근 이력 기록 및 정기 검토' },
    ],
  },
  {
    id: 'account_management',
    name: '계정 관리',
    description: '사용자 계정의 전주기 관리',
    order: 2,
    items: [
      { id: 'AM-1', name: '계정 Lifecycle 관리', standard: 'ISMS-P 2.2.1', description: '계정 생성·유지·삭제 전주기 관리' },
      { id: 'AM-2', name: '계정 정기 점검', standard: 'ISMS-P 2.2.2', description: '분기별 계정 존재 여부 및 권한 검토' },
      { id: 'AM-3', name: '임시계정 관리', standard: 'ISMS-P 2.2.3', description: '임시계정 사용기간 제한 및 모니터링' },
      { id: 'AM-4', name: '공동계정 금지', standard: 'ISMS-P 2.2.4', description: '공동사용 계정 생성 금지 및 식별' },
      { id: 'AM-5', name: '비밀번호 정책', standard: 'ISMS-P 2.2.5', description: '복잡성·주기적 변경 정책 적용' },
      { id: 'AM-6', name: '로그온 보안', standard: 'ISMS-P 2.2.6', description: '실패시 잠금, 세션타임아웃 적용' },
    ],
  },
  {
    id: 'cryptography',
    name: '암호화',
    description: '정보의 기밀성·무결성 보장을 위한 암호화',
    order: 3,
    items: [
      { id: 'CR-1', name: '암호화 정책', standard: 'ISMS-P 2.3.1', description: '암호화 알고리즘 및 키 길이 정책' },
      { id: 'CR-2', name: '키 관리', standard: 'ISMS-P 2.3.2', description: '암호키 생성·배포·저장·폐기 관리' },
      { id: 'CR-3', name: '개인정보 암호화', standard: 'ISMS-P 2.3.3', description: '개인정보 저장·전송 시 암호화' },
      { id: 'CR-4', name: '인증서 관리', standard: 'ISMS-P 2.3.4', description: '전자인증서 유효성 확인 및 갱신' },
      { id: 'CR-5', name: '무결성 점검', standard: 'ISMS-P 2.3.5', description: '중요 파일·프로그램 무결성 검증' },
      { id: 'CR-6', name: '난수 생성', standard: 'ISMS-P 2.3.6', description: '암호학적 난수 생성기 사용' },
    ],
  },
  {
    id: 'physical_security',
    name: '물리적 보안',
    description: '전산실·보안구역 등 물리적 환경 보안',
    order: 4,
    items: [
      { id: 'PS-1', name: '보안구역 설정', standard: 'ISMS-P 2.4.1', description: '전산실·보안구역划定 및 접근통제' },
      { id: 'PS-2', name: '출입통제', standard: 'ISMS-P 2.4.2', description: '출입카드·생체인증 등 물리적 통제' },
      { id: 'PS-3', name: 'CCTV 모니터링', standard: 'ISMS-P 2.4.3', description: '보안구역 CCTV 설치 및 기록보관' },
      { id: 'PS-4', name: '환경보안', standard: 'ISMS-P 2.4.4', description: '온도·습도·소방·전원 관리' },
      { id: 'PS-5', name: '장비보안', standard: 'ISMS-P 2.4.5', description: '중요장비 반출입 통제 및 암호화' },
      { id: 'PS-6', name: '클린 데스크', standard: 'ISMS-P 2.4.6', description: '중요문서·저장매체 안전한 보관' },
    ],
  },
  {
    id: 'network_security',
    name: '네트워크 보안',
    description: '네트워크 장비 및 통신 보안',
    order: 5,
    items: [
      { id: 'NS-1', name: '네트워크 분리', standard: 'ISMS-P 2.5.1', description: '내부망·외부망 논리적·물리적 분리' },
      { id: 'NS-2', name: '방화벽 관리', standard: 'ISMS-P 2.5.2', description: '방화벽 정책 수립 및 정기 검토' },
      { id: 'NS-3', name: '침입탐지/방지', standard: 'ISMS-P 2.5.3', description: 'IDS/IPS 설치 및 이상징후 모니터링' },
      { id: 'NS-4', name: 'DDoS 대응', standard: 'ISMS-P 2.5.4', description: 'DDoS 방어장비 설치 및 대응절차' },
      { id: 'NS-5', name: '무선네트워크 보안', standard: 'ISMS-P 2.5.5', description: '무선AP 접근제어 및 암호화' },
      { id: 'NS-6', name: '네트워크 모니터링', standard: 'ISMS-P 2.5.6', description: '트래픽 모니터링 및 이상패턴 탐지' },
    ],
  },
  {
    id: 'system_security',
    name: '시스템 보안',
    description: '서버·워크스테이션·DB 등 시스템 보안',
    order: 6,
    items: [
      { id: 'SS-1', name: '보안패치 관리', standard: 'ISMS-P 2.6.1', description: '정기적 보안패치 적용 및 테스트' },
      { id: 'SS-2', name: '악성코드 대응', standard: 'ISMS-P 2.6.2', description: '백신 설치 및 실시간 감시' },
      { id: 'SS-3', name: '불필요 서비스 제거', standard: 'ISMS-P 2.6.3', description: '미사용 포트·서비스·계정 제거' },
      { id: 'SS-4', name: '로그 관리', standard: 'ISMS-P 2.6.4', description: '시스템 로그 수집·보관·분석' },
      { id: 'SS-5', name: 'DB 보안', standard: 'ISMS-P 2.6.5', description: 'DB 접근통제·암호화·감사' },
      { id: 'SS-6', name: '웹서버 보안', standard: 'ISMS-P 2.6.6', description: '웹서버 취약점 점검 및_hardening' },
    ],
  },
  {
    id: 'incident_management',
    name: '보안사고 관리',
    description: '보안사고 예방·대응·복구',
    order: 7,
    items: [
      { id: 'IM-1', name: '보안사고 대응절차', standard: 'ISMS-P 2.7.1', description: '사고발생 시 신고·대응·복구 절차' },
      { id: 'IM-2', name: '보안사고 보고', standard: 'ISMS-P 2.7.2', description: 'KISA·관계기관 신고 및 협력' },
      { id: 'IM-3', name: '포렌식 대응', standard: 'ISMS-P 2.7.3', description: '증거보존 및 디지털 포렌식 절차' },
      { id: 'IM-4', name: '재발방지대책', standard: 'ISMS-P 2.7.4', description: '사고원인 분석 및 재발방지 조치' },
      { id: 'IM-5', name: '보안교육', standard: 'ISMS-P 2.7.5', description: '연 1회 이상 보안의식 교육' },
      { id: 'IM-6', name: '모의훈련', standard: 'ISMS-P 2.7.6', description: '연 1회 이상 모의해킹·대응훈련' },
    ],
  },
  {
    id: 'business_continuity',
    name: '업무연속성',
    description: '재해·재난 시 업무 연속성 보장',
    order: 8,
    items: [
      { id: 'BC-1', name: '업무영향분석', standard: 'ISMS-P 2.8.1', description: '중요업무 식별 및 영향분석(BIA)' },
      { id: 'BC-2', name: '백업관리', standard: 'ISMS-P 2.8.2', description: '정기적 데이터 백업 및 복구테스트' },
      { id: 'BC-3', name: '재해복구계획', standard: 'ISMS-P 2.8.3', description: 'DRP 수립 및 정기적 훈련' },
      { id: 'BC-4', name: '이중화', standard: 'ISMS-P 2.8.4', description: '중요시스템·네트워크 이중화' },
      { id: 'BC-5', name: '대체인력', standard: 'ISMS-P 2.8.5', description: '핵심인력 부재 시 대체인력 확보' },
      { id: 'BC-6', name: '외부통신연락망', standard: 'ISMS-P 2.8.6', description: '비상시 외부기관 연락망 유지' },
    ],
  },
];

async function main() {
  console.log('🌱 ISMS-P 통제항목 시딩 시작...');

  // 기존 데이터 확인
  const existingCount = await prisma.controlCategory.count();
  if (existingCount > 0) {
    console.log(`⚠️ 이미 ${existingCount}개의 카테고리가 존재합니다.`);
    const proceed = process.argv.includes('--force');
    if (!proceed) {
      console.log('🔄 --force 플래그와 함께 실행하거나 기존 데이터를 삭제하세요.');
      await prisma.$disconnect();
      return;
    }
    console.log('🗑️ 기존 데이터 삭제 중...');
    await prisma.userControlStatus.deleteMany();
    await prisma.controlItem.deleteMany();
    await prisma.controlCategory.deleteMany();
  }

  for (const cat of categories) {
    console.log(`📁 카테고리 생성: ${cat.name}`);
    const created = await prisma.controlCategory.create({
      data: {
        id: cat.id,
        name: cat.name,
        description: cat.description,
        order: cat.order,
        items: {
          create: cat.items.map((item, idx) => ({
            id: item.id,
            name: item.name,
            standard: item.standard,
            description: item.description,
            order: idx + 1,
            isActive: true,
          })),
        },
      },
    });
  }

  const totalItems = await prisma.controlItem.count();
  const totalCats = await prisma.controlCategory.count();

  console.log(`✅ 시딩 완료!`);
  console.log(`   카테고리: ${totalCats}개`);
  console.log(`   통제항목: ${totalItems}개`);

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error('❌ 시딩 실패:', e);
  process.exit(1);
});
