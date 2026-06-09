import { PrismaClient, Plan } from '@prisma/client';

const prisma = new PrismaClient();

const FEATURE_FLAGS: { key: string; name: string; description: string; enabled: boolean; plans: Plan[] }[] = [
  {
    key: 'ai_vulnerability_analysis',
    name: 'AI 취약점 분석',
    description: 'Google Gemini 기반 자동 취약점 분석 기능',
    enabled: true,
    plans: [Plan.PRO, Plan.ENTERPRISE],
  },
  {
    key: 'gap_analysis',
    name: '갭 분석',
    description: 'ISMS-P 통제항목별 갭 분석 및 평가',
    enabled: true,
    plans: [Plan.ENTERPRISE],
  },
  {
    key: 'manual_editor',
    name: '운영명세서 편집기',
    description: 'ISMS-P 운영명세서 작성 및 버전 관리',
    enabled: true,
    plans: [Plan.ENTERPRISE],
  },
  {
    key: 'unified_report',
    name: '통합 보고서',
    description: '진단 + 갭분석 + 운영명세서 통합 보고서 생성',
    enabled: true,
    plans: [Plan.ENTERPRISE],
  },
  {
    key: 'pdf_export',
    name: 'PDF 내보내기',
    description: '보고서 PDF 출력 및 다운로드',
    enabled: true,
    plans: [Plan.PRO, Plan.ENTERPRISE],
  },
  {
    key: 'network_diagram',
    name: '네트워크 구성도',
    description: 'AI 기반 네트워크 토폴로지 생성',
    enabled: true,
    plans: [Plan.PRO, Plan.ENTERPRISE],
  },
  {
    key: 'checksum_verification',
    name: 'SHA256 무결성 검증',
    description: '진단 스크립트 다운로드 시 SHA256 체크섬 제공',
    enabled: true,
    plans: [Plan.FREE, Plan.PRO, Plan.ENTERPRISE],
  },
  {
    key: 'share_report',
    name: '보고서 공유',
    description: '서명된 URL로 보고서 외부 공유',
    enabled: true,
    plans: [Plan.PRO, Plan.ENTERPRISE],
  },
  {
    key: 'organization_team',
    name: '조직/팀 협업',
    description: '조직 생성 및 팀원 초대 협업 기능',
    enabled: false,
    plans: [Plan.ENTERPRISE],
  },
  {
    key: 'evidence_upload',
    name: '증적 파일 업로드',
    description: '갭 분석 증적 자료 파일 업로드 및 매핑',
    enabled: true,
    plans: [Plan.PRO, Plan.ENTERPRISE],
  },
];

async function main() {
  console.log('Seeding feature flags...');

  for (const flag of FEATURE_FLAGS) {
    const existing = await prisma.featureFlag.findUnique({
      where: { key: flag.key },
    });

    if (existing) {
      await prisma.featureFlag.update({
        where: { key: flag.key },
        data: {
          name: flag.name,
          description: flag.description,
          enabled: flag.enabled,
          plans: flag.plans,
        },
      });
      console.log(`  Updated: ${flag.key}`);
    } else {
      await prisma.featureFlag.create({
        data: flag,
      });
      console.log(`  Created: ${flag.key}`);
    }
  }

  console.log(`\nDone. ${FEATURE_FLAGS.length} feature flags seeded.`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
