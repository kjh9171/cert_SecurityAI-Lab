// 워크스페이스 이관 실행: 기본은 모의 실행, --apply 를 붙여야 저장한다. 원본 JSON은 변경·삭제하지 않는다
// 사용법: npx tsx scripts/migrate-workspace.ts [--apply]  (실행 전 DB 백업 필수)
import 'dotenv/config'; // .env의 DATABASE_URL 사용
import { PrismaClient } from '@prisma/client'; // DB 클라이언트
import { planMigration, planRiskMigration, planChecklistMigration, planApprovalMigration } from '../server/src/lib/workspace-migration'; // 이관 계획

const prisma = new PrismaClient(); // 연결
const apply = process.argv.includes('--apply'); // 실제 저장 여부

async function main() { // 실행 본체
  const summary = { workspaces: 0, assetsNew: 0, assetsReused: 0, scans: 0, risks: 0, gaps: 0, approvals: 0, skippedDemo: 0, skippedUser: 0, skippedRisk: 0, skippedGap: 0, skippedGapUnmapped: 0, skippedApproval: 0 }; // 검증용 건수
  const controls = await prisma.iSMSControl.findMany({ select: { id: true, code: true } }); // 통제항목 코드→ID (클라이언트 controlNo와 동일 체계)
  const controlIdByNo: Record<string, string> = Object.fromEntries(controls.map((c) => [c.code, c.id]));
  for (const ws of await prisma.securityWorkspace.findMany()) { // 워크스페이스 순회
    summary.workspaces++; // 계수
    const userId = ws.tenantId.replace(/^tenant_/, ''); // 테넌트에서 사용자 ID 복원
    if (!(await prisma.user.findUnique({ where: { id: userId }, select: { id: true } }))) { summary.skippedUser++; continue; } // 탈퇴 사용자 제외
    const plan = planMigration(ws.payload); // 계획 계산
    summary.skippedDemo += plan.skippedDemo; // 데모 제외 수
    const assetServerIdBySource = new Map<string, string>(); // 클라이언트 자산 ID → 서버 자산 ID
    for (const item of plan.assets) { // 자산별 이관
      const found = await prisma.asset.findFirst({ where: { userId, name: item.name }, select: { id: true, organizationId: true } }); // 같은 이름 자산 재사용
      if (found) summary.assetsReused++; else summary.assetsNew++; // 계수
      const fileHash = `migrate:${ws.id}:${item.sourceId}`; // 재실행해도 중복 생성되지 않는 키
      const done = await prisma.scanUpload.findUnique({ where: { fileHash }, select: { id: true } }); // 이전 이관 여부
      if (item.score !== null && !done) summary.scans++; // 이관할 진단 수
      if (!apply) continue; // 모의 실행은 여기까지
      let serverAssetId = found?.id;
      await prisma.$transaction(async (tx) => { // 자산 단위 원자적 저장
        const asset = found ?? (await tx.asset.create({ data: { userId, name: item.name, address: item.address, os: item.os || null, type: item.kind }, select: { id: true, organizationId: true } })); // 없으면 생성
        serverAssetId = asset.id;
        if (item.score === null || done) return; // 진단 이력이 없거나 이미 이관
        const scan = await tx.scanUpload.create({ data: { userId, organizationId: asset.organizationId, assetId: asset.id, fileName: 'workspace-migration.json', originalName: item.name, status: 'analyzed', score: item.score, critical: item.counts.CRITICAL, high: item.counts.HIGH, medium: item.counts.MEDIUM, low: item.counts.LOW, findings: JSON.stringify(item.findings), fileHash, createdAt: ws.updatedAt } }); // 원래 시점으로 기록
        if (item.findings.length) await tx.vulnerability.createMany({ data: item.findings.map((f) => ({ scanUploadId: scan.id, assetName: item.name, ...f })) }); // 취약점 이관
      }); // 트랜잭션 끝
      if (serverAssetId) assetServerIdBySource.set(item.sourceId, serverAssetId);
    } // 자산 끝
    const riskPlan = planRiskMigration(ws.payload); // 위험 이관 계획
    const gapPlan = planChecklistMigration(ws.payload, controlIdByNo); // 체크리스트(Gap) 이관 계획
    const approvalPlan = planApprovalMigration(ws.payload); // 승인 이관 계획
    summary.risks += riskPlan.risks.length;
    summary.skippedRisk += riskPlan.skipped;
    summary.gaps += gapPlan.gaps.length;
    summary.skippedGap += gapPlan.skipped;
    summary.skippedGapUnmapped += gapPlan.skippedUnmapped;
    summary.approvals += approvalPlan.approvals.length;
    summary.skippedApproval += approvalPlan.skipped;
    if (!apply) continue;
    for (const risk of riskPlan.risks) { // 위험 이관 (동일 제목·자산 중복 방지)
      const assetId = risk.assetSourceId ? assetServerIdBySource.get(risk.assetSourceId) ?? null : null;
      const existed = await prisma.riskAssessmentItem.findFirst({ where: { userId, title: risk.title, ...(assetId ? { assetId } : {}) }, select: { id: true } });
      if (!existed) await prisma.riskAssessmentItem.create({ data: { userId, assetId, title: risk.title, confidentiality: risk.confidentiality, integrity: risk.integrity, availability: risk.availability, assetValue: risk.assetValue, threatLikelihood: risk.threatLikelihood, vulnerabilitySeverity: risk.vulnerabilitySeverity, dor: risk.dor, doa: risk.doa, status: risk.status, treatment: risk.treatment, note: risk.note } });
    }
    const gapYear = ws.updatedAt.getFullYear(); // 체크리스트는 워크스페이스 시점 연도로 기록
    for (const gap of gapPlan.gaps) { // 체크리스트 → GapAnalysis upsert
      await prisma.gapAnalysis.upsert({
        where: { userId_complianceItemId_year: { userId, complianceItemId: gap.complianceItemId, year: gapYear } },
        create: { userId, organizationId: null, year: gapYear, complianceItemId: gap.complianceItemId, status: gap.status, score: gap.score, evidenceRecords: gap.evidenceRecords, assessment: gap.assessment, remediation: gap.remediation, managerName: gap.managerName },
        update: { status: gap.status, score: gap.score, evidenceRecords: gap.evidenceRecords, assessment: gap.assessment, remediation: gap.remediation, managerName: gap.managerName },
      });
    }
    for (const approval of approvalPlan.approvals) { // 승인 이관 (종류·제목·요청시각 중복 방지, 가짜 org_* 별칭은 null로 정규화)
      const requestedAt = new Date(approval.requestedAt);
      const existed = await prisma.approvalRequest.findFirst({ where: { userId, kind: approval.kind, title: approval.title, requestedAt }, select: { id: true } });
      if (!existed) await prisma.approvalRequest.create({ data: { userId, organizationId: null, kind: approval.kind, title: approval.title, description: approval.description, assetId: approval.assetSourceId ? assetServerIdBySource.get(approval.assetSourceId) ?? approval.assetSourceId : null, scanId: approval.scanId, status: approval.status, requestedBy: approval.requestedBy, requestedAt, decidedBy: approval.decidedBy, decidedAt: approval.decidedAt ? new Date(approval.decidedAt) : null, decisionNote: approval.decisionNote } });
    }
  } // 워크스페이스 끝
  console.log(apply ? '[적용 완료]' : '[모의 실행: 저장하지 않음]', summary); // 결과 보고
} // 본체 끝

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect()); // 오류 코드와 연결 종료
