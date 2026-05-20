import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const seedChecklistCategories = async () => {
  const categories = [
    {
      name: '접근통제',
      description: '사용자 및 접근 권한 관리',
      weight: 12.5,
      questions: [
        { text: '모든 사용자 계정이 고유한 로그인 자격 증명을 가지고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
        { text: '임의적으로 생성된 사용자는 정기적으로 계정을 비활성화하거나 삭제하나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
      ],
    },
    {
      name: '취약점 관리',
      description: '소프트웨어 취약점 점검 및 패치 관리',
      weight: 12.5,
      questions: [
        { text: '시스템/소프트웨어가 최신 버전으로 업데이트되어 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
        { text: '의도하지 않은 정보 노출 (정보 누설) 을 방지하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
      ],
    },
    {
      name: '로그 관리',
      description: '시스템 로그 및 보안 이벤트 모니터링',
      weight: 12.5,
      questions: [
        { text: '로그를 체계적으로 수집하고 보관하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
        { text: '비정상적인 접근이나 공격 시도를 탐지할 수 있는 로그 분석 시스템을 운영하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
      ],
    },
    {
      name: '네트워크 보안',
      description: '네트워크 경계 및 내부 네트워크 보호',
      weight: 12.5,
      questions: [
        { text: '외부 네트워크와 내부 네트워크를 분리하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
        { text: '불필요한 네트워크 포트가 열려 있지 않나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
      ],
    },
    {
      name: '물리적 보안',
      description: '사무실 및 서버방 물리적 접근 통제',
      weight: 12.5,
      questions: [
        { text: '서버방에 출입통제 장치가 설치되어 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
        { text: '중요 장비는 잠금장치로 보호하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
      ],
    },
    {
      name: '침해대응',
      description: '보안 사고 대응 계획 및 훈련',
      weight: 12.5,
      questions: [
        { text: '보안 사고 발생 시 대응 계획을 수립하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
        { text: '정기적인 보안 훈련을 실시하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
      ],
    },
    {
      name: '개인정보보호',
      description: '개인정보 수집·이용 및 보호',
      weight: 12.5,
      questions: [
        { text: '개인정보 수집 목적을 명시하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
        { text: '개인정보 유출 발생 시 대응 절차를 운영하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
      ],
    },
    {
      name: '공급망 보안',
      description: '제 3 자 공급업체 및 클라우드 서비스 관리',
      weight: 12.5,
      questions: [
        { text: '공급업체의 보안 수준을 정기적으로 점검하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
        { text: '클라우드 서비스 제공자의 보안 정책을 이해하고 준수하고 있나요?', kisaGuidelineUrl: 'https://www.kisa.or.kr/guide' },
      ],
    },
  ];

  const categorySql = categories.map((cat, idx) => `
    INSERT INTO checklist_categories (id, name, description, weight, order_index)
    VALUES ('${cat.name.toLowerCase().replace(/\s+/g, '_)}_${idx}', '${cat.name}', '${cat.description}', ${cat.weight}, ${idx})
  `).join('\n');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS checklist_categories (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      description TEXT,
      weight NUMERIC(5,2) NOT NULL,
      order_index INTEGER
    )
  `);

  await pool.query(categorySql);
};

const seedInitialData = async () => {
  console.log('Seeding initial data...');
  await seedChecklistCategories();
  console.log('Seed completed!');
};

seedInitialData().catch(console.error);
