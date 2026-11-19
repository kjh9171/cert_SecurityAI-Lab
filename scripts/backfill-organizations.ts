/**
 * Phase 2 백필 — 조직 없는 사용자에게 PERSONAL 조직 생성 + 자산/스캔 업로드 연결.
 *
 * 특징:
 *  - 기본 DRY-RUN. 실제로 쓰려면 `--apply` 필요.
 *  - 비파괴: 삭제/갱신 없음. 누락된 조직/멤버십/organizationId만 채운다.
 *  - 멱등: 조직 보유 사용자는 건너뛴다. organizationId가 이미 있는 자산은 건너뛴다.
 *  - 개인정보를 출력하지 않는다 (이메일/이름 대신 id 앞부분만).
 *
 * 실행:
 *   npx tsx scripts/backfill-organizations.ts            # dry-run
 *   npx tsx scripts/backfill-organizations.ts --apply    # 실행
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');

async function main() {
  console.log(APPLY ? '🚨 APPLY 모드 — 실제로 쓰기를 수행합니다.' : '🔎 DRY-RUN 모드 — 쓰기 없이 변경 계획만 출력합니다.');

  const users = await prisma.user.findMany({
    select: {
      id: true,
      plan: true,
      ownedOrganizations: { select: { id: true } },
      organizationMembers: { select: { id: true, organizationId: true } },
      assets: { where: { organizationId: null }, select: { id: true } },
      scanUploads: { where: { organizationId: null }, select: { id: true } },
    },
  });

  let orgsToCreate = 0;
  let membersToCreate = 0;
  let assetsToLink = 0;
  let scansToLink = 0;
  let alreadyOk = 0;

  for (const user of users) {
    const hasWorkspace = user.ownedOrganizations.length > 0 || user.organizationMembers.length > 0;

    if (!hasWorkspace) {
      orgsToCreate += 1;
      membersToCreate += 1;
      if (APPLY) {
        const slug = `personal-${user.id.slice(0, 12).toLowerCase()}`.replace(/[^a-z0-9-]/g, '-');
        const org = await prisma.organization.create({
          data: {
            name: '개인 워크스페이스',
            slug,
            description: '자동 생성된 개인 워크스페이스 (Phase 2 백필)',
            ownerId: user.id,
            plan: user.plan,
          },
        });
        await prisma.organizationMember.create({
          data: { organizationId: org.id, userId: user.id, role: 'OWNER' },
        });
        await prisma.asset.updateMany({
          where: { userId: user.id, organizationId: null },
          data: { organizationId: org.id },
        });
        await prisma.scanUpload.updateMany({
          where: { userId: user.id, organizationId: null },
          data: { organizationId: org.id },
        });
      }
      assetsToLink += user.assets.length;
      scansToLink += user.scanUploads.length;
      console.log(`- user ${user.id.slice(0, 8)}… : 조직 생성 + 자산 ${user.assets.length}건 + 스캔 ${user.scanUploads.length}건 연결 ${APPLY ? '완료' : '(dry-run)'}`);
      continue;
    }

    // 조직은 있으나 본인 자산/스캔이 연결 안 된 경우 → 기본 조직(첫 멤버십/첫 소유 조직)에 연결
    const defaultOrgId = user.organizationMembers[0]?.organizationId ?? user.ownedOrganizations[0]?.id;
    if (defaultOrgId && (user.assets.length > 0 || user.scanUploads.length > 0)) {
      assetsToLink += user.assets.length;
      scansToLink += user.scanUploads.length;
      if (APPLY) {
        await prisma.asset.updateMany({
          where: { userId: user.id, organizationId: null },
          data: { organizationId: defaultOrgId },
        });
        await prisma.scanUpload.updateMany({
          where: { userId: user.id, organizationId: null },
          data: { organizationId: defaultOrgId },
        });
      }
      console.log(`- user ${user.id.slice(0, 8)}… : 기존 조직에 자산 ${user.assets.length}건 + 스캔 ${user.scanUploads.length}건 연결 ${APPLY ? '완료' : '(dry-run)'}`);
    } else {
      alreadyOk += 1;
    }
  }

  console.log('\n요약:');
  console.log(`  조직 생성 대상: ${orgsToCreate}`);
  console.log(`  멤버십 생성 대상: ${membersToCreate}`);
  console.log(`  자산 연결 대상: ${assetsToLink}`);
  console.log(`  스캔 연결 대상: ${scansToLink}`);
  console.log(`  변경 불필요(이미 OK): ${alreadyOk}`);
  if (!APPLY && (orgsToCreate > 0 || assetsToLink > 0 || scansToLink > 0)) {
    console.log('\n실제 실행하려면: npx tsx scripts/backfill-organizations.ts --apply');
  }
}

main()
  .catch((e) => {
    console.error('❌ 백필 실패:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
