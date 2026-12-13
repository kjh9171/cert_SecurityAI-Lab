// 워크스페이스 이관 실행: 기본은 모의 실행, --apply 를 붙여야 저장한다. 원본 JSON은 변경·삭제하지 않는다
// 사용법: npx tsx scripts/migrate-workspace.ts [--apply]  (실행 전 DB 백업 필수)
import 'dotenv/config'; // .env의 DATABASE_URL 사용
import { PrismaClient } from '@prisma/client'; // DB 클라이언트
import { planMigration } from '../server/src/lib/workspace-migration'; // 이관 계획

const prisma = new PrismaClient(); // 연결
const apply = process.argv.includes('--apply'); // 실제 저장 여부

async function main() { // 실행 본체
  const summary = { workspaces: 0, assetsNew: 0, assetsReused: 0, scans: 0, skippedDemo: 0, skippedUser: 0 }; // 검증용 건수
  for (const ws of await prisma.securityWorkspace.findMany()) { // 워크스페이스 순회
    summary.workspaces++; // 계수
    const userId = ws.tenantId.replace(/^tenant_/, ''); // 테넌트에서 사용자 ID 복원
    if (!(await prisma.user.findUnique({ where: { id: userId }, select: { id: true } }))) { summary.skippedUser++; continue; } // 탈퇴 사용자 제외
    const plan = planMigration(ws.payload); // 계획 계산
    summary.skippedDemo += plan.skippedDemo; // 데모 제외 수
    for (const item of plan.assets) { // 자산별 이관
      const found = await prisma.asset.findFirst({ where: { userId, name: item.name }, select: { id: true, organizationId: true } }); // 같은 이름 자산 재사용
      if (found) summary.assetsReused++; else summary.assetsNew++; // 계수
      const fileHash = `migrate:${ws.id}:${item.sourceId}`; // 재실행해도 중복 생성되지 않는 키
      const done = await prisma.scanUpload.findUnique({ where: { fileHash }, select: { id: true } }); // 이전 이관 여부
      if (item.score !== null && !done) summary.scans++; // 이관할 진단 수
      if (!apply) continue; // 모의 실행은 여기까지
      await prisma.$transaction(async (tx) => { // 자산 단위 원자적 저장
        const asset = found ?? (await tx.asset.create({ data: { userId, name: item.name, address: item.address, os: item.os || null, type: item.kind }, select: { id: true, organizationId: true } })); // 없으면 생성
        if (item.score === null || done) return; // 진단 이력이 없거나 이미 이관
        const scan = await tx.scanUpload.create({ data: { userId, organizationId: asset.organizationId, assetId: asset.id, fileName: 'workspace-migration.json', originalName: item.name, status: 'analyzed', score: item.score, critical: item.counts.CRITICAL, high: item.counts.HIGH, medium: item.counts.MEDIUM, low: item.counts.LOW, findings: JSON.stringify(item.findings), fileHash, createdAt: ws.updatedAt } }); // 원래 시점으로 기록
        if (item.findings.length) await tx.vulnerability.createMany({ data: item.findings.map((f) => ({ scanUploadId: scan.id, assetName: item.name, ...f })) }); // 취약점 이관
      }); // 트랜잭션 끝
    } // 자산 끝
  } // 워크스페이스 끝
  console.log(apply ? '[적용 완료]' : '[모의 실행: 저장하지 않음]', summary); // 결과 보고
} // 본체 끝

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect()); // 오류 코드와 연결 종료
