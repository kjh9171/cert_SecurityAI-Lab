import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface MappingEntry {
  vulnType: string;
  checkId: string;
  controlId: string;
  impactLevel: string;
}

// Linux KISA 취약점 → ISMS-P 항목 매핑 (U-01 ~ U-72)
const mappings: MappingEntry[] = [
  // === 영역 1: 계정 관리 (U-01 ~ U-21) ===
  { vulnType: 'linux', checkId: 'U-01', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-01', controlId: '2.6.3', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-02', controlId: '2.5.3', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-02', controlId: '2.5.4', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-03', controlId: '2.5.3', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-04', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-05', controlId: '2.5.5', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-05', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-06', controlId: '2.5.5', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-07', controlId: '2.5.4', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-08', controlId: '2.5.4', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-09', controlId: '2.5.4', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-10', controlId: '2.5.1', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-11', controlId: '2.5.5', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-11', controlId: '2.2.2', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-12', controlId: '2.5.1', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-13', controlId: '2.5.1', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-14', controlId: '2.5.1', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-15', controlId: '2.5.5', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-16', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-17', controlId: '2.5.1', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-18', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-19', controlId: '2.5.4', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-20', controlId: '2.5.4', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-21', controlId: '2.9.3', impactLevel: 'MEDIUM' },

  // === 영역 2: 파일 및 디렉터리 관리 (U-22 ~ U-36) ===
  { vulnType: 'linux', checkId: 'U-22', controlId: '2.9.3', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-22', controlId: '2.9.4', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-23', controlId: '2.5.4', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-23', controlId: '2.9.3', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-24', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-25', controlId: '2.6.2', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-26', controlId: '2.10.3', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-27', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-28', controlId: '2.9.3', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-28', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-29', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-30', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-31', controlId: '2.9.3', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-32', controlId: '2.5.4', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-33', controlId: '2.6.1', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-34', controlId: '2.6.1', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-35', controlId: '2.6.1', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-36', controlId: '2.6.1', impactLevel: 'MEDIUM' },

  // === 영역 3: 서비스 관리 (U-37 ~ U-61) ===
  { vulnType: 'linux', checkId: 'U-37', controlId: '2.10.8', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-38', controlId: '2.10.8', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-39', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-40', controlId: '2.9.5', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-40', controlId: '2.6.2', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-41', controlId: '2.6.1', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-42', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-43', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-44', controlId: '2.6.1', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-45', controlId: '2.6.1', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-46', controlId: '2.6.1', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-47', controlId: '2.6.1', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-48', controlId: '2.10.7', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-49', controlId: '2.10.7', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-50', controlId: '2.10.7', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-51', controlId: '2.10.6', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-52', controlId: '2.10.6', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-53', controlId: '2.10.8', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-54', controlId: '2.10.8', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-55', controlId: '2.10.8', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-56', controlId: '2.10.8', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-57', controlId: '2.10.8', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-58', controlId: '2.10.8', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-59', controlId: '2.10.8', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-60', controlId: '2.6.6', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-61', controlId: '2.5.1', impactLevel: 'MEDIUM' },

  // === 영역 4: 패치 관리 (U-62 ~ U-63) ===
  { vulnType: 'linux', checkId: 'U-62', controlId: '2.10.1', impactLevel: 'HIGH' },
  { vulnType: 'linux', checkId: 'U-63', controlId: '2.10.1', impactLevel: 'MEDIUM' },

  // === 영역 5: 로그 관리 (U-64 ~ U-72) ===
  { vulnType: 'linux', checkId: 'U-64', controlId: '2.9.5', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-64', controlId: '2.11.4', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-65', controlId: '2.10.2', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-66', controlId: '2.10.2', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-67', controlId: '2.10.2', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-68', controlId: '2.10.2', impactLevel: 'MEDIUM' },
  { vulnType: 'linux', checkId: 'U-69', controlId: '2.10.2', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-70', controlId: '2.10.2', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-71', controlId: '2.10.2', impactLevel: 'LOW' },
  { vulnType: 'linux', checkId: 'U-72', controlId: '2.10.3', impactLevel: 'MEDIUM' },

  // === Windows 취약점 → ISMS-P 매핑 (W-01 ~ W-77) ===
  { vulnType: 'windows', checkId: 'W-01', controlId: '2.5.1', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-01', controlId: '2.5.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-02', controlId: '2.5.4', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-03', controlId: '2.5.3', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-04', controlId: '2.5.4', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-05', controlId: '2.5.3', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-06', controlId: '2.5.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-07', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-08', controlId: '2.5.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-09', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-10', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-11', controlId: '2.9.4', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-12', controlId: '2.9.5', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-13', controlId: '2.10.1', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-14', controlId: '2.6.1', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-15', controlId: '2.10.2', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-16', controlId: '2.10.3', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-17', controlId: '2.4.7', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-18', controlId: '2.10.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-19', controlId: '2.10.5', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-20', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-21', controlId: '2.9.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-22', controlId: '2.5.1', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-23', controlId: '2.5.5', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-24', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-25', controlId: '2.6.6', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-26', controlId: '2.4.3', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-27', controlId: '2.4.4', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-28', controlId: '2.6.1', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-29', controlId: '2.5.5', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-30', controlId: '2.5.4', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-31', controlId: '2.10.4', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-32', controlId: '2.10.1', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-33', controlId: '2.4.6', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-34', controlId: '2.5.1', impactLevel: 'LOW' },
  { vulnType: 'windows', checkId: 'W-35', controlId: '2.9.6', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-36', controlId: '2.5.6', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-37', controlId: '2.10.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-38', controlId: '2.5.1', impactLevel: 'LOW' },
  { vulnType: 'windows', checkId: 'W-39', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-40', controlId: '2.12.3', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-41', controlId: '2.5.3', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-42', controlId: '2.5.1', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-43', controlId: '2.5.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-44', controlId: '2.9.3', impactLevel: 'LOW' },
  { vulnType: 'windows', checkId: 'W-45', controlId: '2.10.2', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-46', controlId: '2.9.7', impactLevel: 'LOW' },
  { vulnType: 'windows', checkId: 'W-47', controlId: '2.9.2', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-48', controlId: '2.9.2', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-49', controlId: '2.9.6', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-50', controlId: '2.10.1', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-51', controlId: '2.10.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-52', controlId: '2.9.5', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-53', controlId: '2.10.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-54', controlId: '2.8.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-55', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-56', controlId: '2.10.4', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-57', controlId: '2.9.3', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-58', controlId: '2.10.1', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-59', controlId: '2.10.4', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-60', controlId: '2.10.8', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-61', controlId: '2.10.8', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-62', controlId: '2.10.8', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-63', controlId: '2.10.8', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-64', controlId: '2.10.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-65', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-66', controlId: '2.5.1', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-67', controlId: '2.5.1', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-68', controlId: '2.12.3', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-69', controlId: '2.12.1', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-70', controlId: '2.10.3', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-71', controlId: '2.5.4', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-72', controlId: '2.5.6', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-73', controlId: '2.10.1', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-74', controlId: '2.5.5', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-75', controlId: '2.5.5', impactLevel: 'MEDIUM' },
  { vulnType: 'windows', checkId: 'W-76', controlId: '2.6.2', impactLevel: 'HIGH' },
  { vulnType: 'windows', checkId: 'W-77', controlId: '2.6.1', impactLevel: 'HIGH' },
];

async function main() {
  console.log('🌱 VulnISMSMapping Seed 시작 (비파괴 upsert)...');

  // 마스터에 존재하는 controlId만 사용 (FK 오류 방지)
  const existing = await prisma.iSMSControl.findMany({ select: { code: true } });
  const known = new Set(existing.map((c) => c.code));

  let upserted = 0;
  let skipped = 0;
  for (const mapping of mappings) {
    if (!known.has(mapping.controlId)) {
      skipped += 1;
      console.warn(`  ⚠️ 알 수 없는 controlId 건너뜀: ${mapping.controlId} (${mapping.vulnType}/${mapping.checkId})`);
      continue;
    }
    await prisma.vulnISMSMapping.upsert({
      where: {
        vulnType_checkId_controlId: {
          vulnType: mapping.vulnType,
          checkId: mapping.checkId,
          controlId: mapping.controlId,
        },
      },
      create: mapping,
      update: { impactLevel: mapping.impactLevel },
    });
    upserted += 1;
  }

  console.log(`✅ ${upserted}개 취약점-ISMS 매핑 upsert 완료 (건너뜀 ${skipped}개)`);
  console.log('🎉 Seed 완료!');
}

main()
  .catch((e) => {
    console.error('❌ Seed 실패:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
